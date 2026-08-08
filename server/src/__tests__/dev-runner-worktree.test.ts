import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  bootstrapDevRunnerWorktreeEnv,
  isWorktreeSeedPending,
  isLinkedGitWorktreeCheckout,
  resolveWorktreeEnvFilePath,
} from "../dev-runner-worktree.ts";

const tempRoots = new Set<string>();

afterEach(() => {
  for (const root of tempRoots) {
    fs.rmSync(root, { recursive: true, force: true });
  }
  tempRoots.clear();
});

function createTempRoot(prefix: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempRoots.add(root);
  return root;
}

describe("dev-runner worktree env bootstrap", () => {
  it("guards seed-pending worktrees until a seed-complete marker exists", () => {
    const root = createTempRoot("karyakarta-dev-runner-seed-pending-");
    fs.mkdirSync(path.join(root, ".karyakarta"), { recursive: true });
    fs.writeFileSync(path.join(root, ".karyakarta", "seed-pending"), "{}\n", "utf8");

    expect(isWorktreeSeedPending(root)).toBe(true);

    fs.writeFileSync(path.join(root, ".karyakarta", "seed-complete"), "{}\n", "utf8");
    expect(isWorktreeSeedPending(root)).toBe(false);
  });

  it("detects linked git worktrees from .git files", () => {
    const root = createTempRoot("karyakarta-dev-runner-worktree-");
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/karyakarta/.git/worktrees/feature\n", "utf8");

    expect(isLinkedGitWorktreeCheckout(root)).toBe(true);
  });

  it("loads repo-local Karyakarta env for initialized worktrees without overriding explicit env", () => {
    const root = createTempRoot("karyakarta-dev-runner-worktree-env-");
    fs.mkdirSync(path.join(root, ".karyakarta"), { recursive: true });
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/karyakarta/.git/worktrees/feature\n", "utf8");
    fs.writeFileSync(
      resolveWorktreeEnvFilePath(root),
      [
        "KARYAKARTA_HOME=/tmp/karyakarta-worktrees",
        "KARYAKARTA_INSTANCE_ID=feature-worktree",
        "KARYAKARTA_IN_WORKTREE=true",
        "KARYAKARTA_WORKTREE_NAME=feature-worktree",
        "KARYAKARTA_OPTIONAL= # comment-only value",
        "",
      ].join("\n"),
      "utf8",
    );

    const env: NodeJS.ProcessEnv = {
      KARYAKARTA_INSTANCE_ID: "already-set",
    };
    const result = bootstrapDevRunnerWorktreeEnv(root, env);

    expect(result).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: false,
    });
    expect(env.KARYAKARTA_HOME).toBe("/tmp/karyakarta-worktrees");
    expect(env.KARYAKARTA_INSTANCE_ID).toBe("already-set");
    expect(env.KARYAKARTA_IN_WORKTREE).toBe("true");
    expect(env.KARYAKARTA_OPTIONAL).toBe("");
  });

  it("repairs stale migrated config paths before loading worktree env", () => {
    const root = createTempRoot("karyakarta-dev-runner-worktree-migrated-env-");
    const localConfigPath = path.join(root, ".karyakarta", "config.json");
    const worktreesDir = path.join(root, ".karyakarta-worktrees");
    fs.mkdirSync(path.dirname(localConfigPath), { recursive: true });
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/karyakarta/.git/worktrees/feature\n", "utf8");
    fs.writeFileSync(localConfigPath, "{}\n", "utf8");
    fs.writeFileSync(
      resolveWorktreeEnvFilePath(root),
      [
        "KARYAKARTA_HOME=/old/home/.karyakarta-worktrees",
        "KARYAKARTA_INSTANCE_ID=feature-worktree",
        "KARYAKARTA_CONFIG=/old/home/karyakarta/.karyakarta/worktrees/feature/.karyakarta/config.json",
        "KARYAKARTA_CONTEXT=/old/home/.karyakarta-worktrees/context.json",
        "KARYAKARTA_IN_WORKTREE=true",
        "KARYAKARTA_WORKTREE_NAME=feature-worktree",
        "",
      ].join("\n"),
      "utf8",
    );

    const env: NodeJS.ProcessEnv = {
      KARYAKARTA_WORKTREES_DIR: worktreesDir,
    };
    const result = bootstrapDevRunnerWorktreeEnv(root, env);

    expect(result).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: false,
    });
    expect(env.KARYAKARTA_HOME).toBe(worktreesDir);
    expect(env.KARYAKARTA_CONFIG).toBe(localConfigPath);
    expect(env.KARYAKARTA_CONTEXT).toBe(path.join(worktreesDir, "context.json"));
    expect(env.KARYAKARTA_INSTANCE_ID).toBe("feature-worktree");
  });

  it("reports uninitialized linked worktrees so dev runner can fail fast", () => {
    const root = createTempRoot("karyakarta-dev-runner-worktree-missing-");
    fs.writeFileSync(path.join(root, ".git"), "gitdir: /tmp/karyakarta/.git/worktrees/feature\n", "utf8");

    expect(bootstrapDevRunnerWorktreeEnv(root, {})).toEqual({
      envPath: resolveWorktreeEnvFilePath(root),
      missingEnv: true,
    });
  });
});
