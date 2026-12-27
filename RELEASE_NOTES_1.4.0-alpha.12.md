# Potts Modern Theme 1.4.0-alpha.12

A prerelease for webtrees 2.2.7, building on alpha.11.

## New
- Optional colour presets per family tree (#39). Administrators can choose any existing colour preset in **Colour presets by family tree** on the Potts Modern settings page. Overrides are saved separately; trees without an override continue using the global palette.

## Fixed
- Chart link menus now distinguish spouse-family links from ordinary chart, spouse and child links (#47). The original translated labels and link destinations remain intact.

## Compatibility and testing
- PHP module loading and view linting against the official webtrees 2.2.7 distribution.
- Browser regressions for responsive navigation, existing-media dropdowns, chart link emphasis, DataTables pagination and asynchronous individual tabs.
- Independent tree-preference validation, global fallback, post-routing stylesheet selection and browser-rendered palette CSS. The tree-preference test uses synthetic in-memory trees, not a live website database.

## Installation
Download `potts_modern_theme-1.4.0-alpha.12.zip` from the release assets (not GitHub's source ZIP). Back up the existing `modules_v4/potts_modern_theme` folder before replacing it. Use the published SHA256 checksum to verify the package. This is an opt-in prerelease; the existing stable release remains unchanged.
