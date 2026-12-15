# Revisor automático de PRs

Revisa cada pull request y deja comentarios en las líneas con problemas de seguridad o calidad, más un resumen con veredicto. Si hay hallazgos críticos pide cambios y el check falla.

- GitHub: `.github/workflows/pr-review.yml` (usa el `GITHUB_TOKEN` automático).
- Bitbucket Pipelines: `python -m app.cli` con `BITBUCKET_TOKEN`.
- IA opcional: secret `ANTHROPIC_API_KEY`. Sin ella solo corren las reglas estáticas.

## Reglas del equipo
- Archivos de máximo 300 líneas.
- Sin constantes ni valores hardcodeados (URLs, endpoints, números) fuera de `config/`, `constants/` o archivos mock.
- Toda función con un comentario encima (JSDoc).
- Además: secretos, XSS, eval, open redirect, tokens en localStorage, hooks condicionales, `useEffect(async)`, `key={index}`, `console.log`, `catch` vacío, `==`, `.only` en tests, etc.

Las reglas están en `app/rules.py` (lista `RULES`). Pruebas: `pip install pytest && pytest tests/`.
