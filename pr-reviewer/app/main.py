import hmac
import os
from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from .reviewer import review_pull_request

load_dotenv()
app = FastAPI(title="Revisor automático de PRs - Bitbucket")
EVENTS = {"pullrequest:created", "pullrequest:updated"}


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/webhook")
async def webhook(request: Request, tasks: BackgroundTasks, secret: str = ""):
    # Bitbucket Cloud no firma el body con HMAC en todos los planes: usamos un secreto en la URL
    # (https://tu-host/webhook?secret=XXXX) comparado en tiempo constante.
    if not hmac.compare_digest(secret, os.getenv("WEBHOOK_SECRET", "")):
        raise HTTPException(401, "secreto inválido")
    event = request.headers.get("X-Event-Key", "")
    if event not in EVENTS:
        return {"ignored": event}
    p = await request.json()
    pr = p["pullrequest"]
    ws, repo = p["repository"]["full_name"].split("/", 1)
    tasks.add_task(review_pull_request, ws, repo, pr["id"], pr["title"], pr["source"]["commit"]["hash"])
    return {"queued": pr["id"]}
