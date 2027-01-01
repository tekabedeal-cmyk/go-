/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOFOODIE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
