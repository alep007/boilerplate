"""Reglas estáticas para un proyecto React + JavaScript.

Son rápidas y deterministas (no dependen de la IA). Cada regla define:
- en qué archivos aplica (extensiones o nombres de archivo; vacío = todos),
- el patrón que dispara el hallazgo,
- un patrón opcional que lo anula si aparece en la misma línea o hasta 3 líneas
  añadidas alrededor (p. ej. dangerouslySetInnerHTML junto a DOMPurify.sanitize),
- si se evalúa dentro de comentarios y dentro de archivos de test.
"""
import re
from dataclasses import dataclass
from typing import Optional
from .models import Finding

JS = (".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx")
ALL: tuple = ()


@dataclass(frozen=True)
class Rule:
    id: str
    pattern: str
    severity: str             # critical | high | medium | low
    category: str             # security | quality
    title: str
    detail: str
    files: tuple = JS
    unless: Optional[str] = None
    in_comments: bool = False
    in_tests: bool = True
    in_constants: bool = True  # evaluar también en archivos de constantes/config


RULES: list[Rule] = [
    # ───────────────────────── SEGURIDAD: secretos ─────────────────────────
    Rule("secret-aws", r"\bAKIA[0-9A-Z]{16}\b", "critical", "security",
         "Access key de AWS en el código",
         "Revoca la clave de inmediato. En un frontend nunca debe haber credenciales de AWS: usa un backend o Cognito.",
         files=ALL),
    Rule("secret-private-key", r"-----BEGIN (RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----", "critical", "security",
         "Llave privada en el repositorio",
         "Elimínala del historial (git filter-repo) y rota la llave.", files=ALL),
    Rule("secret-service-token",
         r"\b(sk_live_[0-9A-Za-z]{10,}|gh[pousr]_[A-Za-z0-9]{36}|xox[baprs]-[A-Za-z0-9-]{10,})",
         "critical", "security", "Token de API de un servicio (Stripe/GitHub/Slack)",
         "Revoca el token ahora. Todo lo que está en el código de React termina en el bundle público del navegador.",
         files=ALL),
    Rule("secret-google-key", r"\bAIza[0-9A-Za-z_\-]{35}\b", "high", "security",
         "API key de Google en el código",
         "Si debe ir en el cliente, restríngela por dominio (HTTP referrer) y por API en Google Cloud; si no, muévela al backend.",
         files=ALL),
    Rule("secret-jwt", r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}", "high", "security",
         "JWT hardcodeado",
         "Un token de sesión en el código permite suplantar a ese usuario. Obtenlo en tiempo de ejecución tras el login.",
         files=ALL),
    Rule("secret-generic",
         r"(?i)\b[\w-]*(secret|api[_-]?key|apikey|passw(or)?d|token|private[_-]?key)[\w-]*[\"']?\s*[:=]\s*[\"'`][^\"'`\s]{8,}[\"'`]",
         "critical", "security", "Posible secreto hardcodeado",
         "Muévelo a variables de entorno del backend y rota la credencial. Recuerda que en React no hay secretos: todo va al navegador.",
         files=ALL, unless=r"(?i)process\.env|import\.meta\.env|placeholder|\*{4,}|your[_-]|example|changeme|<[a-z_-]+>"),
    Rule("secret-client-env", r"\b(REACT_APP|VITE|NEXT_PUBLIC)_\w*(SECRET|PRIVATE|PASSWORD|PASSWD)\w*",
         "high", "security", "Secreto expuesto en el bundle del cliente",
         "Las variables REACT_APP_/VITE_ se incrustan en el JavaScript público. Un secreto ahí es visible para cualquiera: usa un backend o proxy.",
         files=ALL),

    # ───────────────────────── SEGURIDAD: XSS / inyección ─────────────────────────
    Rule("xss-dangerously", r"dangerouslySetInnerHTML", "high", "security",
         "dangerouslySetInnerHTML sin sanitizar",
         "Renderizar HTML sin sanitizar permite XSS. Pasa el contenido por DOMPurify.sanitize() o renderízalo como texto/JSX.",
         unless=r"DOMPurify|sanitize"),
    Rule("xss-dom-html", r"\.(innerHTML|outerHTML)\s*\+?=(?!=)|insertAdjacentHTML\s*\(|document\.write(ln)?\s*\(",
         "high", "security", "Inserción de HTML directo en el DOM",
         "Evita manipular HTML a mano en React: usa JSX o textContent, o sanitiza con DOMPurify.",
         unless=r"DOMPurify|sanitize"),
    Rule("xss-javascript-url", r"(?i)\b(href|src|action)\s*=\s*\{?\s*[\"'`]\s*javascript:", "high", "security",
         "URL javascript: en un atributo",
         "Las URLs javascript: ejecutan código. Usa un onClick con un <button> en su lugar."),
    Rule("eval", r"\beval\s*\(|\bnew\s+Function\s*\(|\bset(Timeout|Interval)\s*\(\s*[\"'`]", "high", "security",
         "Ejecución de código dinámico (eval)",
         "eval/new Function/setTimeout con string ejecutan código arbitrario. Usa funciones normales o JSON.parse."),
    Rule("open-redirect",
         r"(?i)\b(location(\.href)?\s*=(?!=)|location\.(assign|replace)\s*\(|window\.open\s*\().*\b(search|searchparams|query|params|redirect|returnurl|next|url)\b",
         "medium", "security", "Posible open redirect",
         "Redirigir a una URL que viene de la query permite phishing. Valida contra una lista de rutas/dominios permitidos."),

    # ───────────────────────── SEGURIDAD: navegador ─────────────────────────
    Rule("storage-token",
         r"(?i)(localStorage|sessionStorage)\.setItem\s*\(\s*[\"'`][^\"'`]*(token|jwt|auth|session|password|secret)",
         "medium", "security", "Token/credencial guardado en localStorage",
         "localStorage es legible por cualquier script (XSS). Prefiere cookies httpOnly + SameSite gestionadas por el backend."),
    Rule("postmessage-wildcard", r"postMessage\s*\(.*,\s*[\"']\*[\"']", "medium", "security",
         "postMessage con origen '*'",
         "Indica el origen exacto del destinatario para no filtrar datos a otras ventanas."),
    Rule("target-blank", r"target\s*=\s*\{?\s*[\"']_blank[\"']", "low", "security",
         "target=\"_blank\" sin rel=\"noopener noreferrer\"",
         "Añade rel=\"noopener noreferrer\" para evitar tabnabbing (regla react/jsx-no-target-blank).",
         unless=r"noopener|noreferrer"),
    Rule("insecure-random",
         r"(?i)(token|password|secret|otp|nonce|salt|csrf)\w*\s*[:=].*Math\.random\s*\(",
         "medium", "security", "Math.random para un valor sensible",
         "Math.random no es criptográficamente seguro. Usa crypto.getRandomValues() o crypto.randomUUID()."),
    Rule("weak-hash", r"(?i)\b(md5|sha1)\s*\(|createHash\s*\(\s*[\"'](md5|sha1)[\"']|CryptoJS\.(MD5|SHA1)\b",
         "medium", "security", "Hash criptográficamente débil",
         "MD5/SHA-1 están rotos. Para integridad usa SHA-256 (crypto.subtle.digest); las contraseñas se hashean en el backend."),
    Rule("tls-disabled", r"rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*[\"']?0",
         "high", "security", "Validación TLS deshabilitada",
         "No desactives la verificación de certificados; configura la CA correcta.", files=ALL),
    Rule("http-url", r"(?i)[\"'`]http://(?!localhost|127\.0\.0\.1|0\.0\.0\.0)", "low", "security",
         "URL sin cifrar (HTTP)",
         "Usa HTTPS: desde una app servida en HTTPS el navegador bloqueará el contenido mixto.",
         unless=r"w3\.org|xmlns|schemas\."),

    # ───────────────────────── CALIDAD: React ─────────────────────────
    Rule("hook-conditional", r"^\s*(\}\s*else\s+)?(if|for|while)\b.*\buse[A-Z]\w*\s*\(", "high", "quality",
         "Hook llamado de forma condicional",
         "Los hooks deben llamarse siempre en el mismo orden, en el nivel superior del componente (Rules of Hooks)."),
    Rule("useeffect-async", r"useEffect\s*\(\s*async\b", "medium", "quality",
         "useEffect con función async",
         "useEffect no puede devolver una Promise. Define una función async dentro del efecto y llámala."),
    Rule("state-mutation",
         r"\bthis\.state\.[\w.\[\]]+\s*(=(?!=)|\+\+|--|\+=|-=)|\bthis\.state\.[\w.]+\.(push|pop|splice|shift|unshift|sort|reverse)\s*\(",
         "medium", "quality", "Mutación directa del estado",
         "Mutar this.state no vuelve a renderizar. Usa setState con una copia nueva del objeto/array."),
    Rule("key-index", r"\bkey\s*=\s*\{\s*(index|idx|i)\s*\}", "low", "quality",
         "key con el índice del array",
         "Usar el índice como key provoca bugs al reordenar o borrar elementos. Usa un id estable del dato."),
    Rule("deprecated-react",
         r"\b(UNSAFE_)?component(WillMount|WillReceiveProps|WillUpdate)\b|\bfindDOMNode\s*\(|ReactDOM\.render\s*\(",
         "medium", "quality", "API de React obsoleta",
         "Estas APIs están deprecadas. Migra a hooks/useEffect, refs y createRoot()."),
    Rule("string-ref", r"\bref\s*=\s*[\"']\w+[\"']", "low", "quality",
         "String ref (obsoleto)",
         "Usa useRef() o createRef() en lugar de refs como string."),
    Rule("direct-dom", r"\bdocument\.(getElementById|querySelector(All)?|getElementsBy\w+)\s*\(", "low", "quality",
         "Acceso directo al DOM desde React",
         "Manipular el DOM a mano se desincroniza con React. Usa useRef o estado.",
         unless=r"createRoot|hydrateRoot|ReactDOM", in_tests=False),
    Rule("eslint-hooks-disabled", r"eslint-disable.*react-hooks/(exhaustive-deps|rules-of-hooks)", "medium", "quality",
         "Regla de hooks desactivada",
         "Desactivar exhaustive-deps suele esconder bugs de closures obsoletos. Corrige las dependencias o usa useCallback.",
         in_comments=True),
    Rule("eslint-disabled", r"eslint-disable(?!.*react-hooks)", "low", "quality",
         "ESLint desactivado",
         "Justifica la excepción en el comentario o corrige el código en lugar de desactivar el linter.",
         in_comments=True),

    # ───────────────────────── CALIDAD: JavaScript ─────────────────────────
    Rule("console-log", r"\bconsole\.(log|debug|info|trace|table|dir)\s*\(", "low", "quality",
         "console.log olvidado",
         "Elimina las trazas de debug antes de fusionar (o usa el logger del proyecto).", in_tests=False),
    Rule("debugger", r"^\s*debugger\s*;?\s*$", "medium", "quality",
         "Sentencia debugger",
         "Detiene la ejecución con las DevTools abiertas. Elimínala."),
    Rule("alert", r"(?<![\w.$])alert\s*\(|\bwindow\.alert\s*\(", "low", "quality",
         "Uso de alert()",
         "Bloquea la UI y no es accesible. Usa un componente de notificación/toast.", in_tests=False),
    Rule("empty-catch",
         r"catch\s*(\([^)]*\))?\s*\{\s*\}|\.catch\s*\(\s*\(?\s*\w*\s*\)?\s*=>\s*(\{\s*\}|null|undefined)\s*\)",
         "medium", "quality", "Error silenciado (catch vacío)",
         "Un catch vacío oculta fallos. Registra el error y muestra un estado de error al usuario."),
    Rule("loose-equality", r"(?<![=!<>])[=!]=(?!=)", "low", "quality",
         "Comparación con == / !=",
         "Usa === / !== para evitar conversiones de tipo inesperadas.",
         unless=r"[=!]=\s*null\b|\bnull\s*[=!]="),
    Rule("var", r"^\s*var\s+\w", "low", "quality",
         "Uso de var",
         "Usa const (o let si se reasigna): var tiene scope de función y produce bugs sutiles."),
    Rule("todo", r"\b(TODO|FIXME|HACK|XXX)\b", "low", "quality",
         "Marcador pendiente en el código",
         "Convierte el TODO en un ticket o resuélvelo antes de fusionar.", in_comments=True),
    Rule("localhost-url", r"(?i)[\"'`]https?://(localhost|127\.0\.0\.1)(:\d+)?", "low", "quality",
         "URL de localhost hardcodeada",
         "Lee la URL del API desde una variable de entorno (REACT_APP_API_URL / VITE_API_URL).",
         unless=r"process\.env|import\.meta\.env|\?\?|\|\|", in_tests=False),
    Rule("lodash-full", r"import\s+(\*\s+as\s+)?_\s+from\s+[\"']lodash[\"']|require\s*\(\s*[\"']lodash[\"']\s*\)",
         "low", "quality", "Importación completa de lodash",
         "Importa solo lo que usas (import debounce from 'lodash/debounce') para no inflar el bundle."),
    Rule("test-only", r"\b(it|test|describe)\.only\s*\(|\bf(it|describe)\s*\(", "medium", "quality",
         "Test enfocado (.only)",
         "Con .only solo corre ese test y el resto de la suite se ignora en CI. Elimínalo."),
    Rule("test-skip", r"\b(it|test|describe)\.skip\s*\(|\bx(it|describe)\s*\(", "low", "quality",
         "Test desactivado (.skip)",
         "Un test saltado deja de proteger el código. Arréglalo o crea un ticket."),

    # ───────────────────────── CALIDAD: constantes y valores hardcodeados ─────────────────────────
    Rule("local-constant",
         r"^(export\s+)?const\s+([A-Z][A-Z0-9_]*(\s*:\s*[^=]+)?\s*=(?!=)|[\w$]+(\s*:\s*[^=]+)?\s*=\s*([\"'`]|-?\d|true\b|false\b))",
         "medium", "quality", "Constante definida fuera del archivo de constantes",
         "Mueve la constante a src/constants/ (o src/config/) e impórtala, para tener un único lugar donde cambiar valores.",
         in_tests=False, in_constants=False),
    Rule("hardcoded-url", r"(?i)[\"'`]https?://(?!localhost|127\.0\.0\.1|0\.0\.0\.0)[^\"'`\s]+", "medium", "quality",
         "URL hardcodeada",
         "Define la URL en el archivo de constantes o en una variable de entorno (REACT_APP_API_URL / VITE_API_URL).",
         unless=r"w3\.org|xmlns|schemas\.|process\.env|import\.meta\.env", in_tests=False, in_constants=False),
    Rule("hardcoded-endpoint", r"[\"'`]/api/[\w/-]*", "low", "quality",
         "Endpoint hardcodeado",
         "Centraliza las rutas del API en un archivo de constantes o en el módulo de servicios.",
         in_tests=False, in_constants=False),
    Rule("magic-number", r"(?<![\w.$#'\"`/-])(\d{2,}|\d+\.\d+)(?![\w%.])", "low", "quality",
         "Valor numérico hardcodeado (número mágico)",
         "Extrae el número a una constante con nombre en el archivo de constantes (p. ej. TIMEOUT_MS) para que se entienda y se cambie en un solo lugar.",
         unless=r"^\s*(import|export\s+\*)\b|^(export\s+)?const\s+[A-Z][A-Z0-9_]*(\s*:\s*[^=]+)?\s*=|\bkey\s*=",
         in_tests=False, in_constants=False),

    # ───────────────────────── CALIDAD: dependencias ─────────────────────────
    Rule("dep-unpinned", r"\"[^\"]+\"\s*:\s*\"(\*|latest|x)\"", "medium", "quality",
         "Dependencia sin versión fija",
         "\"*\" o \"latest\" instala versiones distintas en cada build. Fija un rango semver (^1.2.3).",
         files=("package.json",)),
]

COMPILED = [(r, re.compile(r.pattern), re.compile(r.unless) if r.unless else None) for r in RULES]

SKIP_DIRS = re.compile(r"(^|/)(node_modules|build|dist|coverage|\.next|out|storybook-static|pr-reviewer)/")
SKIP_EXT = (".lock", "package-lock.json", "yarn.lock", "pnpm-lock.yaml", ".min.js", ".map", ".snap",
            ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp", ".pdf", ".woff", ".woff2", ".ttf")
TEST_FILE = re.compile(r"\.(test|spec)\.[jt]sx?$|(^|/)(__tests__|__mocks__|cypress|e2e)/")
ENV_FILE = re.compile(r"^\.env(\.(?!example$|sample$|template$|dist$)[\w.-]+)?$")
COMMENT = re.compile(r"^\s*(//|/\*|\*|\{\s*/\*)")
CONSTANTS_FILE = re.compile(r"(^|/)(constants?|config|configs|settings)(/|\.[jt]sx?$)|(^|/)[^/]*mock[^/]*$", re.I)
CONTEXT = 3        # líneas añadidas alrededor donde se busca el patrón "unless"
MAX_LINES = 300    # tamaño máximo de un archivo JS/JSX

# Declaraciones de función con nombre: function x(), const x = () =>, const x = async x =>, const x = function
FUNC_DECL = re.compile(
    r"^\s*(export\s+(default\s+)?)?((async\s+)?function\s*\*?\s*[A-Za-z_$][\w$]*\s*\("
    r"|(const|let|var)\s+[A-Za-z_$][\w$]*(\s*:\s*[^=]+)?\s*=\s*(async\s+)?(<[^>]*>\s*)?(\([^)]*\)|[A-Za-z_$][\w$]*)(\s*:\s*[^=]+)?\s*=>"
    r"|(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(async\s+)?function\b)")
COMMENT_END = re.compile(r"^\s*(//|/\*|\*)|\*/\s*$")


def in_scope(path: str) -> bool:
    """True si el archivo debe revisarse (excluye dependencias, builds, lockfiles y binarios)."""
    return not SKIP_DIRS.search(path) and not path.endswith(SKIP_EXT)


def _applies(rule: Rule, path: str, name: str, is_test: bool, is_constants: bool) -> bool:
    if is_test and not rule.in_tests:
        return False
    if is_constants and not rule.in_constants:
        return False
    return not rule.files or path.endswith(rule.files) or name in rule.files


def _has_comment_above(n: int, text: str, source: Optional[list[str]], added: dict[int, str]) -> Optional[bool]:
    """¿La función de la línea n tiene un comentario justo encima (o al final de la misma línea)?

    Usa el archivo completo si está disponible; si no, solo las líneas añadidas del diff.
    Devuelve None cuando no hay información suficiente para decidir.
    """
    if "//" in text or "/*" in text:
        return True
    k = n - 1
    while k >= 1:
        prev = source[k - 1] if source and k <= len(source) else added.get(k)
        if prev is None:
            return None
        if prev.strip() == "":
            k -= 1
            continue
        return bool(COMMENT_END.search(prev))
    return False


def run_rules(files: dict[str, list[tuple[int, str]]],
              sources: Optional[dict[str, list[str]]] = None) -> list[Finding]:
    """Aplica las reglas a las líneas añadidas.

    files:   {ruta: [(n_linea, texto), ...]} solo líneas añadidas (salida de parse_diff).
    sources: {ruta: [líneas del archivo completo]} opcional; permite medir el tamaño real del
             archivo y ver comentarios sobre funciones aunque no estén en el diff.
    """
    sources = sources or {}
    out: list[Finding] = []
    for path, lines in files.items():
        if not in_scope(path) or not lines:
            continue
        name = path.rsplit("/", 1)[-1]
        is_test = bool(TEST_FILE.search(path))
        is_constants = bool(CONSTANTS_FILE.search(path))
        source = sources.get(path)
        is_js = path.endswith(JS)

        if ENV_FILE.match(name):
            out.append(Finding(path, lines[0][0], "critical", "security", "Archivo .env en el repositorio",
                               "Saca el archivo del repo, agrégalo a .gitignore y rota los valores. "
                               "Versiona solo un .env.example sin secretos."))

        rules = [c for c in COMPILED if _applies(c[0], path, name, is_test, is_constants)]
        texts = [t for _, t in lines]
        added = dict(lines)
        for i, (n, text) in enumerate(lines):
            is_comment = bool(COMMENT.match(text))
            for rule, rx, unless in rules:
                if is_comment and not rule.in_comments:
                    continue
                if not rx.search(text):
                    continue
                if unless and any(unless.search(t) for t in texts[max(0, i - CONTEXT): i + CONTEXT + 1]):
                    continue
                out.append(Finding(path, n, rule.severity, rule.category, rule.title, rule.detail))

            # Toda función nueva debe llevar un comentario que explique qué hace
            if is_js and not is_test and not is_comment and FUNC_DECL.match(text):
                if _has_comment_above(n, text, source, added) is False:
                    out.append(Finding(path, n, "low", "quality", "Función sin comentario",
                                       "Agrega un comentario (idealmente JSDoc /** ... */) sobre la función que explique "
                                       "qué hace, sus parámetros y lo que devuelve."))

        # Tamaño máximo del archivo: real si tenemos el archivo, si no, la línea más alta vista en el diff
        if is_js:
            total = len(source) if source is not None else max(n for n, _ in lines)
            if total > MAX_LINES:
                out.append(Finding(path, lines[0][0], "medium", "quality",
                                   f"Archivo de más de {MAX_LINES} líneas",
                                   f"El archivo tiene {'al menos ' if source is None else ''}{total} líneas "
                                   f"(máximo {MAX_LINES}). Divídelo en componentes, hooks o utilidades más pequeños."))
    return out
