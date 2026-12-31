# Potts Modern Theme 1.4.0-alpha.13 (test candidate)

- Visitor-facing Light, Dark and System appearance preference (#46).
- Light remains the default. The selected preference is stored in the current browser, not the webtrees database.
- System follows the device preference, including changes while the page is open.
- Dark mode adapts the existing theme component styles and retains the administrator-selected tree accent.
- Dark mode also adapts the theme-following Potts Hero Slideshow palette and improves contrast of the navigation icons. Explicit slideshow palettes remain unchanged.
- Printing temporarily uses light mode.
- Added regression tests for preference persistence, guest/member and mobile control access, representative colours and existing light-mode behaviour.

This is an experimental prerelease for webtrees 2.2.x. Third-party modules with their own fixed colours or editors may require further adaptation. Please report specific unreadable components. Back up before testing an installation ZIP.
