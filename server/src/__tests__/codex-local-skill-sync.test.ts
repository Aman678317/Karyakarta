import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  listCodexSkills,
  syncCodexSkills,
} from "@karyakarta/adapter-codex-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

describe("codex local skill sync", () => {
  const karyakartaKey = "karyakarta/karyakarta/karyakarta";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("reports configured Karyakarta skills for workspace injection on the next run", async () => {
    const codexHome = await makeTempDir("karyakarta-codex-skill-sync-");
    cleanupDirs.add(codexHome);

    const ctx = {
      agentId: "agent-1",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        karyakartaSkillSync: {
          desiredSkills: [karyakartaKey],
        },
      },
    } as const;

    const before = await listCodexSkills(ctx);
    expect(before.mode).toBe("ephemeral");
    expect(before.desiredSkills).toContain(karyakartaKey);
    expect(before.entries.find((entry) => entry.key === karyakartaKey)?.state).toBe("configured");
    expect(before.entries.find((entry) => entry.key === karyakartaKey)?.detail).toContain("CODEX_HOME/skills/");
  });

  it("does not persist Karyakarta skills into CODEX_HOME during sync", async () => {
    const codexHome = await makeTempDir("karyakarta-codex-skill-prune-");
    cleanupDirs.add(codexHome);

    const configuredCtx = {
      agentId: "agent-2",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        karyakartaSkillSync: {
          desiredSkills: [karyakartaKey],
        },
      },
    } as const;

    const after = await syncCodexSkills(configuredCtx, [karyakartaKey]);
    expect(after.mode).toBe("ephemeral");
    expect(after.entries.find((entry) => entry.key === karyakartaKey)?.state).toBe("configured");
    await expect(fs.lstat(path.join(codexHome, "skills", "karyakarta"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("normalizes legacy flat Karyakarta skill refs before reporting configured state", async () => {
    const codexHome = await makeTempDir("karyakarta-codex-legacy-skill-sync-");
    cleanupDirs.add(codexHome);

    const snapshot = await listCodexSkills({
      agentId: "agent-3",
      companyId: "company-1",
      adapterType: "codex_local",
      config: {
        env: {
          CODEX_HOME: codexHome,
        },
        karyakartaSkillSync: {
          desiredSkills: ["karyakarta"],
        },
      },
    });

    expect(snapshot.warnings).toEqual([]);
    expect(snapshot.desiredSkills).toContain(karyakartaKey);
    expect(snapshot.desiredSkills).not.toContain("karyakarta");
    expect(snapshot.entries.find((entry) => entry.key === karyakartaKey)?.state).toBe("configured");
    expect(snapshot.entries.find((entry) => entry.key === "karyakarta")).toBeUndefined();
  });
});
