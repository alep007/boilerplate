from dataclasses import dataclass


@dataclass
class Finding:
    path: str
    line: int          # línea en el archivo NUEVO
    severity: str      # critical | high | medium | low
    category: str      # security | quality
    title: str
    detail: str
    source: str = "regla"   # regla | claude

    @property
    def icon(self) -> str:
        return {"critical": "🔴", "high": "🟠", "medium": "🟡", "low": "🔵"}.get(self.severity, "⚪")


SEVERITY_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3}
