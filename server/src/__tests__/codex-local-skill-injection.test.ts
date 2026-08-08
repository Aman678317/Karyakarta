import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ensureCodexSkillsInjected } from "@karyakarta/adapter-codex-local/server";

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function createKaryakartaRepoSkill(root: string, skillName: string) {
  await fs.mkdir(path.join(root, "server"), { recursive: true });
  await fs.mkdir(path.join(root, "packages", "adapter-utils"), { recursive: true });
  await fs.mkdir(path.join(root, "skills", skillName), { recursive: true });
  await fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n", "utf8");
  await fs.writeFile(path.join(root, "package.json"), '{"name":"karyakarta"}\n', "utf8");
  await fs.writeFile(
    path.join(root, "skills", skillName, "SKILL.md"),
    `---\nname: ${skillName}\n---\n`,
    "utf8",
  );
}

async function createCustomSkill(root: string, skillName: string) {
  await fs.mkdir(path.join(root, "custom", skillName), { recursive: true });
  await fs.writeFile(
    path.join(root, "custom", skillName, "SKILL.md"),
    `---\nname: ${skillName}\n---\n`,
    "utf8",
  );
}

describe("codex local adapter skill injection", () => {
  const karyakartaKey = "karyakarta/karyakarta/karyakarta";
  const createAgentKey = "karyakarta/karyakarta/karyakarta-create-agent";
  const cleanupDirs = new Set<string>();

  afterEach(async () => {
    await Promise.all(Array.from(cleanupDirs).map((dir) => fs.rm(dir, { recursive: true, force: true })));
    cleanupDirs.clear();
  });

  it("repairs a Codex Karyakarta skill symlink that still points at another live checkout", async () => {
    const currentRepo = await makeTempDir("karyakarta-codex-current-");
    const oldRepo = await makeTempDir("karyakarta-codex-old-");
    const skillsHome = await makeTempDir("karyakarta-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(oldRepo);
    cleanupDirs.add(skillsHome);

    await createKaryakartaRepoSkill(currentRepo, "karyakarta");
    await createKaryakartaRepoSkill(currentRepo, "karyakarta-create-agent");
    await createKaryakartaRepoSkill(oldRepo, "karyakarta");
    await fs.symlink(path.join(oldRepo, "skills", "karyakarta"), path.join(skillsHome, "karyakarta"));

    const logs: Array<{ stream: "stdout" | "stderr"; chunk: string }> = [];
    await ensureCodexSkillsInjected(
      async (stream, chunk) => {
        logs.push({ stream, chunk });
      },
      {
        skillsHome,
        skillsEntries: [
          {
            key: karyakartaKey,
            runtimeName: "karyakarta",
            source: path.join(currentRepo, "skills", "karyakarta"),
          },
          {
            key: createAgentKey,
            runtimeName: "karyakarta-create-agent",
            source: path.join(currentRepo, "skills", "karyakarta-create-agent"),
          },
        ],
      },
    );

    expect(await fs.realpath(path.join(skillsHome, "karyakarta"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "karyakarta")),
    );
    expect(await fs.realpath(path.join(skillsHome, "karyakarta-create-agent"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "karyakarta-create-agent")),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Repaired Codex skill "karyakarta"'),
      }),
    );
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Injected Codex skill "karyakarta-create-agent"'),
      }),
    );
  });

  it("preserves a custom Codex skill symlink outside Karyakarta repo checkouts", async () => {
    const currentRepo = await makeTempDir("karyakarta-codex-current-");
    const customRoot = await makeTempDir("karyakarta-codex-custom-");
    const skillsHome = await makeTempDir("karyakarta-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(customRoot);
    cleanupDirs.add(skillsHome);

    await createKaryakartaRepoSkill(currentRepo, "karyakarta");
    await createCustomSkill(customRoot, "karyakarta");
    await fs.symlink(path.join(customRoot, "custom", "karyakarta"), path.join(skillsHome, "karyakarta"));

    await ensureCodexSkillsInjected(async () => {}, {
      skillsHome,
      skillsEntries: [{
        key: karyakartaKey,
        runtimeName: "karyakarta",
        source: path.join(currentRepo, "skills", "karyakarta"),
      }],
    });

    expect(await fs.realpath(path.join(skillsHome, "karyakarta"))).toBe(
      await fs.realpath(path.join(customRoot, "custom", "karyakarta")),
    );
  });

  it("prunes broken symlinks for unavailable Karyakarta repo skills before Codex starts", async () => {
    const currentRepo = await makeTempDir("karyakarta-codex-current-");
    const oldRepo = await makeTempDir("karyakarta-codex-old-");
    const skillsHome = await makeTempDir("karyakarta-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(oldRepo);
    cleanupDirs.add(skillsHome);

    await createKaryakartaRepoSkill(currentRepo, "karyakarta");
    await createKaryakartaRepoSkill(oldRepo, "agent-browser");
    const staleTarget = path.join(oldRepo, "skills", "agent-browser");
    await fs.symlink(staleTarget, path.join(skillsHome, "agent-browser"));
    await fs.rm(staleTarget, { recursive: true, force: true });

    const logs: Array<{ stream: "stdout" | "stderr"; chunk: string }> = [];
    await ensureCodexSkillsInjected(
      async (stream, chunk) => {
        logs.push({ stream, chunk });
      },
      {
        skillsHome,
        skillsEntries: [{
          key: karyakartaKey,
          runtimeName: "karyakarta",
          source: path.join(currentRepo, "skills", "karyakarta"),
        }],
      },
    );

    await expect(fs.lstat(path.join(skillsHome, "agent-browser"))).rejects.toMatchObject({
      code: "ENOENT",
    });
    expect(logs).toContainEqual(
      expect.objectContaining({
        stream: "stdout",
        chunk: expect.stringContaining('Removed stale Codex skill "agent-browser"'),
      }),
    );
  });

  it("preserves other live Karyakarta skill symlinks in the shared workspace skill directory", async () => {
    const currentRepo = await makeTempDir("karyakarta-codex-current-");
    const skillsHome = await makeTempDir("karyakarta-codex-home-");
    cleanupDirs.add(currentRepo);
    cleanupDirs.add(skillsHome);

    await createKaryakartaRepoSkill(currentRepo, "karyakarta");
    await createKaryakartaRepoSkill(currentRepo, "agent-browser");
    await fs.symlink(
      path.join(currentRepo, "skills", "agent-browser"),
      path.join(skillsHome, "agent-browser"),
    );

    await ensureCodexSkillsInjected(async () => {}, {
      skillsHome,
      skillsEntries: [{
        key: karyakartaKey,
        runtimeName: "karyakarta",
        source: path.join(currentRepo, "skills", "karyakarta"),
      }],
    });

    expect((await fs.lstat(path.join(skillsHome, "karyakarta"))).isSymbolicLink()).toBe(true);
    expect((await fs.lstat(path.join(skillsHome, "agent-browser"))).isSymbolicLink()).toBe(true);
    expect(await fs.realpath(path.join(skillsHome, "agent-browser"))).toBe(
      await fs.realpath(path.join(currentRepo, "skills", "agent-browser")),
    );
  });
});
