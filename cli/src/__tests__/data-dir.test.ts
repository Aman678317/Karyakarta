import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyDataDirOverride } from "../config/data-dir.js";

const ORIGINAL_ENV = { ...process.env };

describe("applyDataDirOverride", () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.KARYAKARTA_HOME;
    delete process.env.KARYAKARTA_CONFIG;
    delete process.env.KARYAKARTA_CONTEXT;
    delete process.env.KARYAKARTA_INSTANCE_ID;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("sets KARYAKARTA_HOME and isolated default config/context paths", () => {
    const home = applyDataDirOverride({
      dataDir: "~/karyakarta-data",
      config: undefined,
      context: undefined,
    }, { hasConfigOption: true, hasContextOption: true });

    const expectedHome = path.resolve(os.homedir(), "karyakarta-data");
    expect(home).toBe(expectedHome);
    expect(process.env.KARYAKARTA_HOME).toBe(expectedHome);
    expect(process.env.KARYAKARTA_CONFIG).toBe(
      path.resolve(expectedHome, "instances", "default", "config.json"),
    );
    expect(process.env.KARYAKARTA_CONTEXT).toBe(path.resolve(expectedHome, "context.json"));
    expect(process.env.KARYAKARTA_INSTANCE_ID).toBe("default");
  });

  it("uses the provided instance id when deriving default config path", () => {
    const home = applyDataDirOverride({
      dataDir: "/tmp/karyakarta-alt",
      instance: "dev_1",
      config: undefined,
      context: undefined,
    }, { hasConfigOption: true, hasContextOption: true });

    expect(home).toBe(path.resolve("/tmp/karyakarta-alt"));
    expect(process.env.KARYAKARTA_INSTANCE_ID).toBe("dev_1");
    expect(process.env.KARYAKARTA_CONFIG).toBe(
      path.resolve("/tmp/karyakarta-alt", "instances", "dev_1", "config.json"),
    );
  });

  it("does not override explicit config/context settings", () => {
    process.env.KARYAKARTA_CONFIG = "/env/config.json";
    process.env.KARYAKARTA_CONTEXT = "/env/context.json";

    applyDataDirOverride({
      dataDir: "/tmp/karyakarta-alt",
      config: "/flag/config.json",
      context: "/flag/context.json",
    }, { hasConfigOption: true, hasContextOption: true });

    expect(process.env.KARYAKARTA_CONFIG).toBe("/env/config.json");
    expect(process.env.KARYAKARTA_CONTEXT).toBe("/env/context.json");
  });

  it("only applies defaults for options supported by the command", () => {
    applyDataDirOverride(
      {
        dataDir: "/tmp/karyakarta-alt",
      },
      { hasConfigOption: false, hasContextOption: false },
    );

    expect(process.env.KARYAKARTA_HOME).toBe(path.resolve("/tmp/karyakarta-alt"));
    expect(process.env.KARYAKARTA_CONFIG).toBeUndefined();
    expect(process.env.KARYAKARTA_CONTEXT).toBeUndefined();
  });
});
