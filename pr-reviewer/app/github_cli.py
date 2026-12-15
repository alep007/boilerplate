"""Modo GitHub Actions: revisa el PR del evento pull_request y comenta en GitHub."""
import json
import os
import sys
from dotenv import load_dotenv
from .diff_parser import parse_diff
from .github import GitHub
from .reviewer import MARKER, analyze, format_comment, format_summary, js_paths


def main() -> int:
    """Corre la revisión; devuelve 1 si hay hallazgos críticos para que falle el check."""
    load_dotenv()
    with open(os.environ["GITHUB_EVENT_PATH"]) as fh:
        pr = json.load(fh)["pull_request"]
    n, sha, title = pr["number"], pr["head"]["sha"], pr["title"]
    gh = GitHub(os.environ["GITHUB_REPOSITORY"])

    files = parse_diff(gh.get_diff(n))
    sources = {}
    for path in js_paths(files):
        text = gh.get_file(sha, path)
        if text is not None:
            sources[path] = text.splitlines()
    findings = analyze(files, sources, title)
    critical = any(f.severity == "critical" for f in findings)

    # Limpia la revisión anterior (el PR se actualizó)
    for c in gh.list_review_comments(n):
        if MARKER in (c.get("body") or ""):
            gh.delete_review_comment(c["id"])
    for rv in gh.list_reviews(n):
        if MARKER in (rv.get("body") or "") and rv.get("state") == "CHANGES_REQUESTED":
            gh.dismiss_review(n, rv["id"], "Reemplazada por una revisión automática nueva.")

    limit = int(os.getenv("MAX_COMMENTS", "25"))
    comments = [{"path": f.path, "line": f.line, "side": "RIGHT", "body": format_comment(f)} for f in findings[:limit]]
    request_changes = critical and os.getenv("REQUEST_CHANGES_ON_CRITICAL", "true").lower() == "true"
    posted = 0
    if comments or request_changes:
        event = "REQUEST_CHANGES" if request_changes else "COMMENT"
        body = f"{MARKER}\n" + ("❌ Hay hallazgos críticos: revisa los comentarios." if critical
                                else "🤖 Revisión automática: revisa los comentarios en las líneas.")
        r = gh.create_review(n, sha, event, body, comments)
        if r.status_code == 422 and event == "REQUEST_CHANGES":   # GitHub no deja pedir cambios en ciertos casos
            event = "COMMENT"
            r = gh.create_review(n, sha, event, body, comments)
        if r.status_code == 422 and comments:                     # alguna línea no admite comentario
            comments = []
            r = gh.create_review(n, sha, event, body, comments)
        r.raise_for_status()
        posted = len(comments)

    gh.upsert_comment(n, MARKER, format_summary(findings, posted))
    print(json.dumps({"findings": len(findings), "posted": posted, "critical": critical}))
    return 1 if critical else 0


if __name__ == "__main__":
    sys.exit(main())
