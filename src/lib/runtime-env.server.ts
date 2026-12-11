import { AsyncLocalStorage } from "node:async_hooks";

type EnvRecord = Record<string, unknown>;

const runtimeEnvStorage = new AsyncLocalStorage<EnvRecord>();

/**
 * Binds Cloudflare Workers / Nitro request `env` bindings for the duration of a request
 * so server modules can read Lovable Cloud secrets seamlessly in both Workers and Node.js.
 */
export function runWithRuntimeEnv<T>(env: unknown, fn: () => T): T {
  const record: EnvRecord = env !== null && typeof env === "object" ? (env as EnvRecord) : {};
  return runtimeEnvStorage.run(record, fn);
}

/**
 * Reads an environment variable across:
 * 1. Cloudflare Workers / Lovable Cloud runtime `env` binding
 * 2. Node.js `process.env`
 * 3. Vite build-time `import.meta.env` (for `VITE_*` variables)
 */
export function getRuntimeEnv(key: string): string {
  const store = runtimeEnvStorage.getStore();
  const fromWorker = store?.[key];
  if (typeof fromWorker === "string" && fromWorker.trim()) {
    return fromWorker.trim();
  }

  if (typeof process !== "undefined" && process.env) {
    const fromProcess = process.env[key];
    if (typeof fromProcess === "string" && fromProcess.trim()) {
      return fromProcess.trim();
    }
  }

  if (typeof import.meta !== "undefined" && import.meta.env) {
    const fromVite = (import.meta.env as Record<string, unknown>)[key];
    if (typeof fromVite === "string" && fromVite.trim()) {
      return fromVite.trim();
    }
  }

  return "";
}
