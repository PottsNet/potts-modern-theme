<?php
declare(strict_types=1);

// Use the real webtrees 2.2.7 module, Tree, request, container and View
// classes. Keep preferences in independent in-memory tree fixtures: no
// database, live records or server session is needed.
require (getenv('WEBTREES_DIST') ?: '/tmp/webtrees') . '/vendor/autoload.php';

use Aura\Router\Map;
use Fisharebest\Webtrees\Container;
use Fisharebest\Webtrees\Contracts\RouteFactoryInterface;
use Fisharebest\Webtrees\Registry;
use Fisharebest\Webtrees\Tree;
use Fisharebest\Webtrees\View;
use Nyholm\Psr7\ServerRequest;
use Psr\Http\Message\ServerRequestInterface;

class PaletteTestTree extends Tree
{
    private array $stored = [];

    public function __construct(int $id, string $name)
    {
        parent::__construct($id, $name, $name, 'media/', $name . '.ged', true, false, null, null);
    }

    public function getPreference(string $setting_name, string|null $default = null): string
    {
        return $this->stored[$setting_name] ?? $default ?? '';
    }

    public function setPreference(string $setting_name, string $setting_value): self
    {
        $this->stored[$setting_name] = $setting_value;
        return $this;
    }
}
function check(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$theme = require __DIR__ . '/../module.php';
$theme->setName('_potts_modern_theme_');
$container = new Container();
Registry::container($container);
Registry::routeFactory(new class implements RouteFactoryInterface {
    public function route(string $route_name, array $parameters = []): string
    {
        return '/module/' . ($parameters['asset'] ?? '');
    }
    public function routeMap(): Map
    {
        throw new LogicException('Route map is not used by this test');
    }
});
$one = new PaletteTestTree(1, 'Tree One');
$two = new PaletteTestTree(2, 'Tree Two');
$other = new PaletteTestTree(3, 'Tree Three');
$trees = [$one, $two];
$save = new ReflectionMethod($theme, 'saveTreePalettes');
$rows = new ReflectionMethod($theme, 'treePaletteRows');
$palette = new ReflectionMethod($theme, 'paletteCss');
$global = '<style id="global">' . $palette->invoke($theme, 'heritage') . '</style>';
$save->invoke($theme, [1 => 'ocean', 2 => 'claret', 3 => 'teal'], $trees);
check($rows->invoke($theme, [$one, $two, $other]) === [
    1 => ['title'=>'Tree One', 'palette'=>'ocean'],
    2 => ['title'=>'Tree Two', 'palette'=>'claret'],
    3 => ['title'=>'Tree Three', 'palette'=>''],
], 'Overrides must be isolated and unknown IDs ignored');
$save->invoke($theme, [1 => 'invalid', 2 => ['teal']], $trees);
check($rows->invoke($theme, $trees)[1]['palette'] === 'ocean', 'Invalid value changed first tree');
check($rows->invoke($theme, $trees)[2]['palette'] === 'claret', 'Invalid array value changed second tree');

$render = static function (?Tree $tree) use ($theme, $container, $global): string {
    $request = new ServerRequest('GET', 'https://example.test/tree/example');
    if ($tree !== null) {
        $request = $request->withAttribute('tree', $tree);
    }
    $container->set(ServerRequestInterface::class, $request);
    View::pushunique('styles');
    echo $global;
    View::endpushunique();
    $urls = $theme->stylesheets(); // actual default-layout call, post-Router
    check(count($urls) === 4 && str_contains($urls[1], 'theme.css') && str_contains($urls[2], 'appearance-dark.generated.css') && str_contains($urls[3], 'appearance.css'), 'Theme asset URLs changed');
    $theme->stylesheets(); // repeated call must not duplicate style
    return View::stack('styles');
};
$first = $render($one);
$second = $render($two);
$fallback = $render($other);
$noTree = $render(null);
check(substr_count($first, 'potts-modern-tree-palette') === 1, 'Expected exactly one override');
check(strpos($first, 'id="global"') < strpos($first, 'id="potts-modern-tree-palette"'), 'Specific style must follow global style');
check(str_contains($first, '--potts-blue:#246f98;') && !str_contains($first, '--potts-blue:#743c4a;'), 'First tree got incorrect palette');
check(str_contains($second, '--potts-blue:#743c4a;') && !str_contains($second, '--potts-blue:#246f98;'), 'Second tree got incorrect palette');
check($fallback === $global && $noTree === $global, 'Unset/no-tree request must use global palette');
$save->invoke($theme, [1 => ''], $trees);
check($render($one) === $global, 'Clearing override must restore global palette');
check($render($two) === $second, 'Clearing first tree changed second tree');
$other->setPreference('POTTS_MODERN_THEME_PALETTE', 'invalid');
check($render($other) === $global, 'Invalid stored override must use global palette');
file_put_contents('/tmp/potts-tree-palette-fixtures.json', json_encode([
    ['style'=>$first, 'blue'=>'#246f98', 'header'=>'rgb(23, 69, 95)'],
    ['style'=>$second, 'blue'=>'#743c4a', 'header'=>'rgb(77, 39, 49)'],
    ['style'=>$fallback, 'blue'=>'#416b56', 'header'=>'rgb(32, 62, 52)'],
    ['style'=>$noTree, 'blue'=>'#416b56', 'header'=>'rgb(32, 62, 52)'],
], JSON_THROW_ON_ERROR));
echo "PASS per-tree palette isolation, validation, routed request and inheritance\n";
