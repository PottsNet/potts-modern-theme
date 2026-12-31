#!/usr/bin/env bash
# Build an installable theme ZIP without publishing or changing the update feed.
set -euo pipefail
cd "$(dirname "$0")/.."
repo="$PWD"
version="${1:?Usage: bash scripts/build-installation-zip.sh VERSION}"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[A-Za-z0-9.-]+)?$ ]]
grep -Fq "private const CUSTOM_VERSION = '$version';" PottsModernTheme.php
archive="$repo/potts_modern_theme-$version.zip"
checksum="$repo/potts_modern_theme-$version-SHA256SUMS.txt"
if [[ -e "$archive" || -e "$checksum" ]]; then
  echo 'Refusing to overwrite an existing package or checksum.' >&2
  exit 1
fi
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
mkdir -p "$stage/potts_modern_theme"
cp -R module.php PottsModernTheme.php composer.json resources LICENSE README.md CHANGELOG.md UPLOAD_INSTRUCTIONS.txt "RELEASE_NOTES_$version.md" "$stage/potts_modern_theme/"
printf '%s\n' "$version" > "$stage/potts_modern_theme/latest-version.txt"
(cd "$stage" && zip -qr "$archive" potts_modern_theme)
unzip -tq "$archive"
python3 - "$archive" "$version" <<'PY'
import json, pathlib, sys, zipfile
archive, version = sys.argv[1:]
root = 'potts_modern_theme/'
with zipfile.ZipFile(archive) as z:
    assert all(n.startswith(root) and '..' not in pathlib.PurePosixPath(n).parts for n in z.namelist())
    assert z.read(root + 'composer.json') == pathlib.Path('composer.json').read_bytes()
    assert json.loads(z.read(root + 'composer.json'))['type'] == 'webtrees-module'
    assert z.read(root + 'latest-version.txt').decode().strip() == version
    assert root + 'resources/js/individual-tabs.js' in z.namelist()
PY
sha256sum "$(basename "$archive")" > "$checksum"
sha256sum -c "$checksum"
