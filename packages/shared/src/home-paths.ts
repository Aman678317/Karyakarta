import os from "node:os";
import path from "node:path";

export const DEFAULT_KARYAKARTA_INSTANCE_ID = "default";
export const KARYAKARTA_CONFIG_BASENAME = "config.json";
export const KARYAKARTA_ENV_FILENAME = ".env";

const PATH_SEGMENT_RE = /^[a-zA-Z0-9_-]+$/;

export function expandHomePrefix(value: string): string {
  if (value === "~") return os.homedir();
  if (value.startsWith("~/")) return path.resolve(os.homedir(), value.slice(2));
  return value;
}

export function resolveKaryakartaHomeDir(homeOverride?: string): string {
  const raw = homeOverride?.trim() || process.env.KARYAKARTA_HOME?.trim();
  if (raw) return path.resolve(expandHomePrefix(raw));
  return path.resolve(os.homedir(), ".karyakarta");
}

export function resolveKaryakartaInstanceId(instanceIdOverride?: string): string {
  const raw = instanceIdOverride?.trim() || process.env.KARYAKARTA_INSTANCE_ID?.trim() || DEFAULT_KARYAKARTA_INSTANCE_ID;
  if (!PATH_SEGMENT_RE.test(raw)) {
    throw new Error(`Invalid KARYAKARTA_INSTANCE_ID '${raw}'.`);
  }
  return raw;
}

export function resolveKaryakartaInstanceRoot(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaHomeDir(input.homeDir), "instances", resolveKaryakartaInstanceId(input.instanceId));
}

export function resolveKaryakartaInstanceConfigPath(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), KARYAKARTA_CONFIG_BASENAME);
}

export function resolveKaryakartaConfigPathForInstance(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return resolveKaryakartaInstanceConfigPath(input);
}

export function resolveKaryakartaEnvPathForConfig(configPath: string): string {
  return path.resolve(path.dirname(configPath), KARYAKARTA_ENV_FILENAME);
}

export function resolveDefaultEmbeddedPostgresDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), "db");
}

export function resolveDefaultLogsDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), "logs");
}

export function resolveDefaultSecretsKeyFilePath(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), "secrets", "master.key");
}

export function resolveDefaultStorageDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), "data", "storage");
}

export function resolveDefaultBackupDir(input: {
  homeDir?: string;
  instanceId?: string;
} = {}): string {
  return path.resolve(resolveKaryakartaInstanceRoot(input), "data", "backups");
}

export function resolveHomeAwarePath(value: string): string {
  return path.resolve(expandHomePrefix(value));
}
