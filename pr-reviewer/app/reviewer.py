"""Orquesta: diff -> reglas + IA -> hallazgos. Publica en Bitbucket (GitHub: ver github_cli.py)."""
import os
from .bitbucket import Bitbucket
from .diff_parser import parse_diff
from .rules import run_rules, in_scope, JS
from .ai_review import run_ai_review
from .models import Finding, SEVERITY_ORDER

MARKER = "<!-- ai-pr-reviewer -->"


def dedupe(findings: list[Finding]) -> list[Finding]:
    seen, out = set(), []
    for f in sorted(findings, key=lambda x: SEVERITY_ORDER.get(x.severity, 9)):
        k = (f.path, f.line, f.title.lower())
        if k not in seen:
            seen.add(k)
            out.append(f)
    return out


def format_comment(f: Finding) -> str:
    cat = "Seguridad" if f.category == "security" else "Calidad"
    return (f"{MARKER}\n{f.icon} **{f.severity.upper()} · {cat}: {f.title}**\n\n{f.detail}\n\n"
            f"_Detectado por: {f.source}_")


def format_summary(findings: list[Finding], posted: int) -> str:
    counts = {s: sum(1 for f in findings if f.severity == s) for s in SEVERITY_ORDER}
    sec = sum(1 for f in findings if f.category == "security")
    verdict = ("❌ **Se requieren cambios**: hay hallazgos críticos." if counts["critical"]
               else "⚠️ **Revisar antes de aprobar**: hay hallazgos importantes." if counts["high"]
               else "✅ **Sin bloqueantes**: solo observaciones menores." if findings
               else "✅ **Sin hallazgos**: el PR luce limpio.")
    return (f"{MARKER}\n## 🤖 Revisión automática\n{verdict}\n\n"
            f"| 🔴 Crítico | 🟠 Alto | 🟡 Medio | 🔵 Bajo |\n|---|---|---|---|\n"
            f"| {counts['critical']} | {counts['high']} | {counts['medium']} | {counts['low']} |\n\n"
            f"Seguridad: {sec} · Calidad: {len(findings) - sec} · Comentarios inline publicados: {posted}")


def js_paths(files: dict) -> list[str]:
    """Archivos JS/TS del PR que se revisan (para traer su contenido completo)."""
    return [p for p in files if in_scope(p) and p.endswith(JS)]


def analyze(files: dict, sources: dict, pr_title: str) -> list[Finding]:
    """Reglas estáticas + IA, sin duplicados y ordenado por severidad."""
    return dedupe(run_rules(files, sources) + run_ai_review(files, pr_title))


def review_pull_request(ws: str, repo: str, pr_id: int, pr_title: str, commit: str) -> dict:
    bb = Bitbucket()
    bb.set_status(ws, repo, commit, "INPROGRESS", "Analizando el pull request…")
    files = parse_diff(bb.get_diff(ws, repo, pr_id))
    # Archivo completo de cada JS/JSX tocado: tamaño real y comentarios sobre funciones
    sources = {}
    for path in js_paths(files):
        text = bb.get_file(ws, repo, commit, path)
        if text is not None:
            sources[path] = text.splitlines()
    findings = analyze(files, sources, pr_title)

    # Limpia comentarios de una revisión anterior (el PR se actualizó)
    for c in bb.list_comments(ws, repo, pr_id):
        if MARKER in c.get("content", {}).get("raw", "") and not c.get("deleted"):
            bb.delete_comment(ws, repo, pr_id, c["id"])

    limit = int(os.getenv("MAX_COMMENTS", "25"))
    posted = 0
    for f in findings[:limit]:
        bb.comment(ws, repo, pr_id, format_comment(f), f.path, f.line)
        posted += 1
    bb.comment(ws, repo, pr_id, format_summary(findings, posted))

    critical = any(f.severity == "critical" for f in findings)
    if critical and os.getenv("REQUEST_CHANGES_ON_CRITICAL", "true").lower() == "true":
        bb.request_changes(ws, repo, pr_id)
    bb.set_status(ws, repo, commit, "FAILED" if critical else "SUCCESSFUL",
                  f"{len(findings)} hallazgos" + (" (hay críticos)" if critical else ""))
    return {"findings": len(findings), "posted": posted, "critical": critical}
