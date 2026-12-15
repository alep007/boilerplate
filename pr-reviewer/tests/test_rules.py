from app.diff_parser import parse_diff
from app.rules import run_rules


def make_diff(path: str, code: str, start: int = 1) -> str:
    lines = code.strip("\n").splitlines()
    body = "\n".join("+" + l for l in lines)
    return f"diff --git a/{path} b/{path}\n--- /dev/null\n+++ b/{path}\n@@ -0,0 +{start},{len(lines)} @@\n{body}\n"


BAD = '''
import React, { useState, useEffect } from "react";
const API_KEY = "sk_live_abcdef1234567890";
const BASE_URL = "https://api.miempresa.com";

export default function UserList({ query, show }) {
  const [users, setUsers] = useState([]);
  if (show) { useState(0); }
  useEffect(async () => {
    const res = await fetch(BASE_URL + "/api/users?limit=50");
    localStorage.setItem("authToken", res.headers.get("x-token"));
    console.log(res);
  }, []);
  const handleClick = (id) => {
    if (id == 3) { window.location.href = query.redirect; }
  };
  return (
    <ul>
      {users.map((u, index) => (
        <li key={index} dangerouslySetInnerHTML={{ __html: u.bio }} />
      ))}
      <a href="https://otro.com" target="_blank">ver</a>
    </ul>
  );
}
'''

GOOD = '''
import React, { useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { API_URL, PAGE_SIZE } from "../constants/api";

/**
 * Lista de usuarios.
 * @param {{ query: object }} props
 */
export default function UserList({ query }) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    // Carga los usuarios y cancela la petición si el componente se desmonta
    const load = async () => {
      const res = await fetch(`${API_URL}?limit=${PAGE_SIZE}`, { signal: controller.signal });
      if (res.ok) setUsers(await res.json());
    };
    load().catch((err) => reportError(err));
    return () => controller.abort();
  }, []);

  return (
    <ul>
      {users.map((u) => (
        <li key={u.id} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(u.bio) }} />
      ))}
    </ul>
  );
}
'''


def titles(findings):
    return {f.title for f in findings}


def test_bad_component_is_flagged():
    files = parse_diff(make_diff("src/components/UserList.jsx", BAD))
    found = {(f.line, f.title) for f in run_rules(files)}
    t = {title for _, title in found}
    assert (2, "Token de API de un servicio (Stripe/GitHub/Slack)") in found
    assert (2, "Constante definida fuera del archivo de constantes") in found
    assert (3, "URL hardcodeada") in found
    assert (5, "Función sin comentario") in found
    assert (7, "Hook llamado de forma condicional") in found
    assert (8, "useEffect con función async") in found
    assert (9, "Endpoint hardcodeado") in found
    assert (9, "Valor numérico hardcodeado (número mágico)") in found
    assert (10, "Token/credencial guardado en localStorage") in found
    assert (11, "console.log olvidado") in found
    assert (14, "Comparación con == / !=") in found
    assert (14, "Posible open redirect") in found
    assert (19, "key con el índice del array") in found
    assert (19, "dangerouslySetInnerHTML sin sanitizar") in found
    assert (13, "Función sin comentario") in found
    assert "target=\"_blank\" sin rel=\"noopener noreferrer\"" in t


def test_good_component_is_clean():
    files = parse_diff(make_diff("src/components/UserList.jsx", GOOD))
    assert run_rules(files) == []


def test_constants_file_allows_constants_and_urls():
    code = 'export const API_URL = "https://api.miempresa.com/api/users";\nexport const PAGE_SIZE = 50;\n'
    files = parse_diff(make_diff("src/constants/api.js", code))
    assert run_rules(files) == []


def test_file_over_300_lines():
    code = "\n".join(f"// línea {i}" for i in range(1, 311))
    files = parse_diff(make_diff("src/Big.jsx", code))
    assert "Archivo de más de 300 líneas" in titles(run_rules(files))
    # con el archivo completo se usa el tamaño real
    small = parse_diff(make_diff("src/Small.jsx", "// hola"))
    assert "Archivo de más de 300 líneas" in titles(run_rules(small, {"src/Small.jsx": ["x"] * 301}))
    assert "Archivo de más de 300 líneas" not in titles(run_rules(small, {"src/Small.jsx": ["x"] * 300}))


def test_function_comment_seen_in_full_file():
    # La función se añade en la línea 5; el comentario (línea 4) ya existía y no está en el diff
    files = parse_diff(make_diff("src/utils/format.js", "function formatDate(d) {", start=5))
    source = ["", "", "", "/** Formatea una fecha. */", "function formatDate(d) {"]
    assert "Función sin comentario" not in titles(run_rules(files, {"src/utils/format.js": source}))
    source[3] = "const x = y;"
    assert "Función sin comentario" in titles(run_rules(files, {"src/utils/format.js": source}))


def test_env_file_and_node_modules():
    assert "Archivo .env en el repositorio" in titles(run_rules(parse_diff(make_diff(".env", "A=1"))))
    assert run_rules(parse_diff(make_diff(".env.example", "A=changeme"))) == []
    assert run_rules(parse_diff(make_diff("node_modules/x/index.js", "eval(a)"))) == []


TS_BAD = '''
const MAX_ITEMS: number = 20;
export const fetchOrders = async (page: number): Promise<Order[]> => {
  return fetch("https://api.inu.com/orders?page=" + page);
};
'''

TS_GOOD = '''
import { MAX_ITEMS } from "@/shared/config/constants";

/** Devuelve las órdenes de una página. */
export const fetchOrders = async (page: number): Promise<Order[]> => {
  return getOrders({ page, size: MAX_ITEMS });
};
'''


def test_typescript_bad():
    found = {(f.line, f.title) for f in run_rules(parse_diff(make_diff("apps/web/src/entities/order/api.ts", TS_BAD)))}
    assert (1, "Constante definida fuera del archivo de constantes") in found
    assert (2, "Función sin comentario") in found
    assert (3, "URL hardcodeada") in found


def test_typescript_good_and_mock_data():
    assert run_rules(parse_diff(make_diff("apps/web/src/entities/order/api.ts", TS_GOOD))) == []
    mock = 'export const orders = [{ id: 1001, total: 250.5, url: "https://x.com" }];'
    assert run_rules(parse_diff(make_diff("apps/web/src/entities/order/model/mockData.ts", mock))) == []
