"""Modo Pipelines: usa variables de entorno que Bitbucket inyecta en los pipelines de PR."""
import os
import sys
from dotenv import load_dotenv
from .reviewer import review_pull_request

load_dotenv()
ws, repo = os.environ["BITBUCKET_WORKSPACE"], os.environ["BITBUCKET_REPO_SLUG"]
pr = int(os.environ["BITBUCKET_PR_ID"])
result = review_pull_request(ws, repo, pr, os.getenv("BITBUCKET_PR_TITLE", ""), os.environ["BITBUCKET_COMMIT"])
print(result)
# El paso falla si hay críticos: así la merge check "builds exitosos" bloquea el merge
sys.exit(1 if result["critical"] else 0)
