<?php
declare(strict_types=1);
namespace Fisharebest\Webtrees {
    final class I18N {
        public static function translate(string $s, mixed ...$args): string {
            return $args === [] ? $s : sprintf($s, ...$args);
        }
        public static function number(int $v): string { return (string) $v; }
    }
}
namespace {
    function e(string $v): string { return htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
    function view(string $name): string {
        if ($name !== '::lists/datatables-attributes') throw new RuntimeException('Core view requested without explicit namespace');
        ob_start();
        require (getenv('WEBTREES_DIST') ?: '/tmp/webtrees') . '/resources/views/lists/datatables-attributes.phtml';
        return ob_get_clean();
    }
    ob_start();
    require __DIR__ . '/../resources/views/lists/datatables-attributes.phtml';
    $result = ob_get_clean();
    if (!preg_match('/data-layout="([^"]+)"/', $result, $matches)) throw new RuntimeException('Missing DataTables layout');
    $layout = json_decode(html_entity_decode($matches[1], ENT_QUOTES), true, 512, JSON_THROW_ON_ERROR);
    if ($layout !== ['topStart' => null, 'topEnd' => 'search', 'bottomStart' => 'info', 'bottomEnd' => 'pageLength', 'bottom2' => 'paging']) {
        throw new RuntimeException('Unexpected layout ' . json_encode($layout));
    }
    if (!str_contains($result, 'data-language=') || !str_contains($result, 'data-state-save="true"') || !str_contains($result, "data-length-menu=")) {
        throw new RuntimeException('Lost original webtrees table attributes');
    }
    file_put_contents('/tmp/potts-datatables-attributes.html', $result);
    echo "PASS webtrees list view attributes\n";
}
