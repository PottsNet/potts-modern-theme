# Potts Modern Theme 1.4.0-alpha.11

**Test release for webtrees 2.2.x.** Tested against webtrees 2.2.7. The stable 1.3.0 release remains available for production users who prefer stable releases.

## Fixes and improvements

- **Responsive navigation (#48):** one drawer for phones and tablets below 1200px. Moves original webtrees search, account and genealogy navigation controls, retains translated labels and POST logout, and restores the desktop header on resize.
- **Tree title (#49):** links back to the currently selected tree home page, including installations using query-style URLs or subdirectories.
- **Existing media selector (#51):** fixes the editing form clipping Tom Select results. Keeps open dropdowns within the viewport and restores normal rounded-card clipping on close.
- **List and individual-page UX (#52):** places pagination below lists, retains search and page-size controls, improves pagination and initials alignment, reduces repeated fact layout work, and shows a loading indicator, a retry button and a safe HTTP-error state. Handles switching tabs while content is loading.
- **German translations (#56):** integrates the updated community translation catalogue and compiled messages.

Thank you to HerzScheisse and Paulsky for contributing translations and user-experience improvements, and to everyone who reported and tested these issues.

## Verification

- PHP lint and module-load verification against the official webtrees 2.2.7 distribution.
- Automated Chromium browser regression using representative webtrees header, selector, fact, tab and list markup plus the actual webtrees 2.2.7 vendor assets: 36 combinations of phone/tablet/desktop widths, guest/admin controls and URL types; three media-dropdown widths; AJAX tab loading, rapid switching, error/retry and fact edit controls; actual DataTables filtering and bottom pagination.
- The media clipping was reproduced on a live webtrees 2.2.7 site without changing records. This release does not claim full testing of every third-party module, language or browser, or a measured speed benchmark.

Keep a copy of your previous module folder before installing this prerelease, and report any remaining issues.
