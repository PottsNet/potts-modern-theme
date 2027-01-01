"""Verify the compiled Icelandic theme catalogue and its plural rule."""
from gettext import GNUTranslations
from pathlib import Path

lang = Path(__file__).resolve().parents[1] / "resources" / "lang"
po = (lang / "is.po").read_text(encoding="utf-8")
with (lang / "is.mo").open("rb") as file:
    translations = GNUTranslations(file)
rule = "nplurals=2; plural=(n%10!=1 || n%100==11);"
assert rule in po
assert translations.info()["plural-forms"] == rule
assert translations.gettext("Retry") == "Reyna aftur"
assert translations.gettext("Partner: %s.") == "Maki: %s."
for count in (0, 1, 2, 10, 11, 21, 101, 111, 121):
    expected = "%s barn" if count % 10 == 1 and count % 100 != 11 else "%s börn"
    assert translations.ngettext("%s child", "%s children", count) == expected, count
print("Icelandic translation and plural checks passed")
