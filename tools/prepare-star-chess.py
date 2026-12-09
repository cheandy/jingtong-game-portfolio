"""Prepare the public browser edition from the supplied local game archive."""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import io
import json
import re
import tarfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


OUTPUT = Path(__file__).resolve().parents[1] / "public/demos/star-chess"
PYODIDE_SHA256 = "ff3e5f9d9bc8e98ff30b99515535fc24d375994f47a978c61975d653e162ca37"
RUNTIME = ("pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm",
           "pyodide-lock.json", "python_stdlib.zip")


def write(path, data):
    destination = OUTPUT / path
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data.encode("utf-8") if isinstance(data, str) else data)


def strip_display_prose(value):
    """Drop unused narration from simulator data while keeping effects and hooks."""
    if isinstance(value, dict):
        return {key: strip_display_prose(item) for key, item in value.items()
                if key not in {"description", "_description", "_mechanism"}}
    if isinstance(value, list):
        return [strip_display_prose(item) for item in value]
    return value


def prepare_game(path):
    with ZipFile(path) as archive:
        names = archive.namelist()
        entry = next(name for name in names if name.endswith("/dist/index.html"))
        prefix = entry.removesuffix("dist/index.html")
        html = archive.read(entry).decode("utf-8")
        js = re.search(r'src="/assets/([^"]+)"', html)[1]
        css = re.search(r'href="/assets/([^"]+\.css)"', html)[1]
        app = archive.read(f"{prefix}dist/assets/{js}").decode("utf-8")
        style = archive.read(f"{prefix}dist/assets/{css}").decode("utf-8")
        endpoint = 'fetch("/api/chess/battle",'
        if app.count(endpoint) != 1:
            raise ValueError("The input game must have exactly one battle endpoint")
        app = app.replace(endpoint, "window.runStarBattle(")
        bundled = set(re.findall(r"/(assets/[\w-]+\.[\w]+)", html + app + style))
        portraits = set(re.findall(r"(member-media/[A-Za-z0-9_-]+\.(?:png|webp|gif))", app))
        for name in sorted((bundled - {f"assets/{js}", f"assets/{css}"}) | portraits):
            write(name, archive.read(f"{prefix}dist/{name}"))
        app = app.replace('"/assets/', '"./assets/')
        app, portrait_resolvers = re.subn(
            r'src:([A-Za-z_$][\w$]*)\?"/"\+\1:',
            lambda match: f'src:{match[1]}?"./"+{match[1]}:', app,
        )
        if portrait_resolvers != 1:
            raise ValueError("The input game must have exactly one portrait path resolver")
        style = style.replace("url(/assets/", "url(./")
        write("assets/game.mjs", app)
        write("assets/game.css", style)
        write("IBM-Plex-Mono-OFL.txt", archive.read(f"{prefix}dist/IBM-Plex-Mono-OFL.txt"))
        root = f"{prefix}simulator/"
        write("SIMULATOR-LICENSE.txt", archive.read(f"{root}LICENSE").replace(b"\r\n", b"\n"))
        top_level = {"battle.py", "board_effects.py", "board_traces.py",
                     "promotion_effects.py", "synergies.py", "trial_effects.py"}
        payload = io.BytesIO()
        with ZipFile(payload, "w", compression=ZIP_DEFLATED, compresslevel=9) as battle:
            for name in sorted(names):
                if not name.startswith(root):
                    continue
                part = name.removeprefix(root)
                if (part in top_level or part.startswith("engine/") and part.endswith(".py")
                        or part.startswith("data/") and part.endswith(".json")):
                    item = ZipInfo(part, date_time=(2026, 1, 1, 0, 0, 0))
                    data = archive.read(name).replace(b"\r\n", b"\n")
                    if part.endswith(".json"):
                        data = json.dumps(strip_display_prose(json.loads(data)), ensure_ascii=False,
                                          separators=(",", ":")).encode("utf-8")
                    battle.writestr(item, data, compress_type=ZIP_DEFLATED)
        write("battle-engine.zip", payload.getvalue())


def prepare_runtime(path):
    if sha256(path.read_bytes()).hexdigest() != PYODIDE_SHA256:
        raise ValueError("Unexpected Pyodide core release")
    with tarfile.open(path, "r:bz2") as archive:
        for name in RUNTIME:
            write(f"python/{name}", archive.extractfile(f"pyodide/{name}").read())


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("game", type=Path)
    parser.add_argument("pyodide", type=Path)
    args = parser.parse_args()
    prepare_game(args.game)
    prepare_runtime(args.pyodide)
