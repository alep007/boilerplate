"""Cliente mínimo de Bitbucket Cloud API 2.0."""
import os
from urllib.parse import quote
import httpx

BASE = "https://api.bitbucket.org/2.0"


class Bitbucket:
    def __init__(self):
        self.client = httpx.Client(
            base_url=BASE, timeout=30, follow_redirects=True,
            headers={"Authorization": f"Bearer {os.environ['BITBUCKET_TOKEN']}"},
        )

    def get_diff(self, ws: str, repo: str, pr_id: int) -> str:
        r = self.client.get(f"/repositories/{ws}/{repo}/pullrequests/{pr_id}/diff")
        r.raise_for_status()
        return r.text

    def get_file(self, ws: str, repo: str, commit: str, path: str) -> str | None:
        """Contenido completo de un archivo en un commit (None si no existe o falla)."""
        r = self.client.get(f"/repositories/{ws}/{repo}/src/{commit}/{quote(path)}")
        return r.text if r.status_code == 200 else None

    def comment(self, ws: str, repo: str, pr_id: int, text: str, path: str | None = None, line: int | None = None):
        body: dict = {"content": {"raw": text}}
        if path and line:
            body["inline"] = {"path": path, "to": line}
        r = self.client.post(f"/repositories/{ws}/{repo}/pullrequests/{pr_id}/comments", json=body)
        r.raise_for_status()
        return r.json()

    def delete_comment(self, ws: str, repo: str, pr_id: int, comment_id: int):
        self.client.delete(f"/repositories/{ws}/{repo}/pullrequests/{pr_id}/comments/{comment_id}")

    def list_comments(self, ws: str, repo: str, pr_id: int) -> list[dict]:
        out, url = [], f"/repositories/{ws}/{repo}/pullrequests/{pr_id}/comments?pagelen=100"
        while url:
            r = self.client.get(url)
            r.raise_for_status()
            data = r.json()
            out += data.get("values", [])
            url = data.get("next")
        return out

    def request_changes(self, ws: str, repo: str, pr_id: int):
        self.client.post(f"/repositories/{ws}/{repo}/pullrequests/{pr_id}/request-changes")

    def set_status(self, ws: str, repo: str, commit: str, state: str, desc: str, url: str = ""):
        """state: SUCCESSFUL | FAILED | INPROGRESS. Úsalo con una merge check para bloquear el merge."""
        self.client.post(f"/repositories/{ws}/{repo}/commit/{commit}/statuses/build", json={
            "key": "ai-pr-reviewer", "name": "Revisor automático (seguridad y calidad)",
            "state": state, "description": desc[:255], "url": url or "https://bitbucket.org",
        })
