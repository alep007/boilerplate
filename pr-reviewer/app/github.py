"""Cliente mínimo de la API REST de GitHub (para GitHub Actions)."""
import os
from urllib.parse import quote
import httpx

API = "https://api.github.com"


class GitHub:
    def __init__(self, repo: str):
        self.repo = repo  # "owner/nombre"
        self.client = httpx.Client(base_url=API, timeout=30, follow_redirects=True, headers={
            "Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        })

    def _paged(self, url: str) -> list[dict]:
        """Recorre todas las páginas de un listado."""
        out = []
        while url:
            r = self.client.get(url)
            r.raise_for_status()
            out += r.json()
            url = r.links.get("next", {}).get("url")
        return out

    def get_diff(self, pr: int) -> str:
        """Diff unificado del pull request."""
        r = self.client.get(f"/repos/{self.repo}/pulls/{pr}", headers={"Accept": "application/vnd.github.diff"})
        r.raise_for_status()
        return r.text

    def get_file(self, sha: str, path: str) -> str | None:
        """Contenido completo de un archivo en un commit (None si no existe o falla)."""
        r = self.client.get(f"/repos/{self.repo}/contents/{quote(path)}", params={"ref": sha},
                            headers={"Accept": "application/vnd.github.raw+json"})
        return r.text if r.status_code == 200 else None

    def list_review_comments(self, pr: int) -> list[dict]:
        """Comentarios en líneas del PR."""
        return self._paged(f"/repos/{self.repo}/pulls/{pr}/comments?per_page=100")

    def delete_review_comment(self, comment_id: int):
        """Borra un comentario en línea."""
        self.client.delete(f"/repos/{self.repo}/pulls/comments/{comment_id}")

    def list_reviews(self, pr: int) -> list[dict]:
        """Reviews del PR."""
        return self._paged(f"/repos/{self.repo}/pulls/{pr}/reviews?per_page=100")

    def dismiss_review(self, pr: int, review_id: int, message: str):
        """Descarta un review anterior (p. ej. un 'Request changes' ya corregido)."""
        self.client.put(f"/repos/{self.repo}/pulls/{pr}/reviews/{review_id}/dismissals",
                        json={"message": message, "event": "DISMISS"})

    def create_review(self, pr: int, sha: str, event: str, body: str, comments: list[dict]) -> httpx.Response:
        """Publica un review con comentarios en línea. event: COMMENT | REQUEST_CHANGES."""
        return self.client.post(f"/repos/{self.repo}/pulls/{pr}/reviews",
                                json={"commit_id": sha, "event": event, "body": body, "comments": comments})

    def upsert_comment(self, pr: int, marker: str, body: str):
        """Crea el comentario de resumen o actualiza el de la revisión anterior."""
        for c in self._paged(f"/repos/{self.repo}/issues/{pr}/comments?per_page=100"):
            if marker in (c.get("body") or ""):
                self.client.patch(f"/repos/{self.repo}/issues/comments/{c['id']}", json={"body": body}).raise_for_status()
                return
        self.client.post(f"/repos/{self.repo}/issues/{pr}/comments", json={"body": body}).raise_for_status()
