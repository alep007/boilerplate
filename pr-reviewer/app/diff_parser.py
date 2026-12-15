"""Convierte un diff unificado en líneas añadidas con su número de línea nuevo."""
import re
from collections import defaultdict

HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")


def parse_diff(diff: str) -> dict[str, list[tuple[int, str]]]:
    """Retorna {ruta: [(n_linea, contenido), ...]} solo de líneas añadidas."""
    files: dict[str, list[tuple[int, str]]] = defaultdict(list)
    current = None
    new_line = 0
    for raw in diff.splitlines():
        if raw.startswith("+++ "):
            p = raw[4:].strip()
            current = None if p == "/dev/null" else (p[2:] if p.startswith("b/") else p)
            continue
        if raw.startswith("--- ") or raw.startswith("diff --git"):
            continue
        m = HUNK.match(raw)
        if m:
            new_line = int(m.group(1))
            continue
        if current is None:
            continue
        if raw.startswith("+"):
            files[current].append((new_line, raw[1:]))
            new_line += 1
        elif raw.startswith("-"):
            continue
        else:
            new_line += 1
    return dict(files)
