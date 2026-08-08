import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  listOpenCodeSkills,
  syncOpenCodeSkills,
} from "@karyakarta/adapter-opencode-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

describe("opencode local skill sync", () => {
  const karyakartaKey = "karyakarta/karyakarta/karyakarta";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("reports configured Karyakarta skills and installs them into the shared Claude/OpenCode skills home", async () => {
    const home = await makeTempDir("karyakarta-opencode-skill-sync-");
    cleanupDirs.add(home);

    const ctx = {
      agentId: "agent-1",
      companyId: "company-1",
      adapterType: "opencode_local",
      config: {
        env: {
          HOME: home,
        },
        karyakartaSkillSync: {
          desiredSkills: [karyakartaKey],
        },
      },
    } as const;

    const before = await listOpenCodeSkills(ctx);
    expect(before.mode).toBe("persistent");
    expect(before.warnings).toContain("OpenCode currently uses the shared Claude skills home (~/.claude/skills).");
    expect(before.desiredSkills).toContain(karyakartaKey);
    expect(before.entries.find((entry) => entry.key === karyakartaKey)?.state).toBe("missing");

    const after = await syncOpenCodeSkills(ctx, [karyakartaKey]);
    expect(after.entries.find((entry) => entry.key === karyakartaKey)?.state).toBe("installed");
    expect((await fs.lstat(path.join(home, ".claude", "skills", "karyakarta"))).isSymbolicLink()).toBe(true);
  });
});
