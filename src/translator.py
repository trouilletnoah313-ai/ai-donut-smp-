import json
from pathlib import Path

_LANG_CACHE: dict[str, str] | None = None


def _load_minecraft_fr() -> dict[str, str]:
    global _LANG_CACHE
    if _LANG_CACHE is not None:
        return _LANG_CACHE

    lang_file = Path("data/fr_fr.json")
    mapping: dict[str, str] = {}
    if lang_file.exists():
        raw = json.loads(lang_file.read_text(encoding="utf-8"))
        for k, v in raw.items():
            if k.startswith(("item.minecraft.", "block.minecraft.")):
                item_id = k.split(".", 2)[2]
                mapping[item_id] = v
    _LANG_CACHE = mapping
    return mapping


def translate_item_fr(raw_name: str) -> str:
    key = raw_name.strip().lower().replace(" ", "_")
    mapping = _load_minecraft_fr()
    if key in mapping:
        return f"{mapping[key]} ({raw_name})"
    return raw_name
