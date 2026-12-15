// apps/web/src/shared/config/constants.ts

// apps/web/src/shared/config/constants.ts
export const ROUTES = {
  HOME: "/dashboard", // <-- Actualizado
  LOGIN: "/login",
  USERS: "/users",
} as const;

export const LANGUAGES = {
  ES: "es",
  EN: "en",
} as const;

export const THEME_MODES = {
  LIGHT: "light",
  DARK: "dark",
} as const;

export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: "CredentialsSignin",
  UNEXPECTED: "UnexpectedError",
} as const;

export const I18N_NAMESPACES = {
  AUTH: "Auth",
  NAVIGATION: "Navigation",
} as const;

// (Opcional) Si quieres tipar fuertemente las llaves de los diccionarios
export const AUTH_KEYS = {
  EMAIL_LABEL: "emailLabel",
  EMAIL_PLACEHOLDER: "emailPlaceholder",
  EMAIL_REQUIRED: "emailRequired",
  PASSWORD_LABEL: "passwordLabel",
  PASSWORD_PLACEHOLDER: "passwordPlaceholder",
  PASSWORD_REQUIRED: "passwordRequired",
  REMEMBER_ME: "rememberMe",
  INVALID_CREDENTIALS: "invalidCredentials",
  UNEXPECTED_ERROR: "unexpectedError",
} as const;

export const WHATSAPP = {
  CHAT_URL: "https://wa.me/",
  NOTIFICATIONS_API: process.env.NEXT_PUBLIC_NOTIFICATIONS_API_URL ?? "",
  HISTORY_LIMIT: 20,
  MAX_AUTO_NOTIFY_TOTAL: 5000,
} as const;
