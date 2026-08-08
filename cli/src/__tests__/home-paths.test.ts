import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  describeLocalInstancePaths,
  expandHomePrefix,
  resolveKaryakartaHomeDir,
  resolveKaryakartaInstanceId,
} from "../config/home.js";

const ORIGINAL_ENV = { ...process.env };

describe("home path resolution", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("defaults to ~/.karyakarta and default instance", () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "karyakarta-home-paths-"));
    process.env.KARYAKARTA_HOME = home;
    delete process.env.KARYAKARTA_INSTANCE_ID;

    const paths = describeLocalInstancePaths();
    expect(paths.homeDir).toBe(home);
    expect(paths.instanceId).toBe("default");
    expect(paths.configPath).toBe(path.resolve(home, "instances", "default", "config.json"));
  });

  it("supports KARYAKARTA_HOME and explicit instance ids", () => {
    process.env.KARYAKARTA_HOME = "~/karyakarta-home";

    const home = resolveKaryakartaHomeDir();
    expect(home).toBe(path.resolve(os.homedir(), "karyakarta-home"));
    expect(resolveKaryakartaInstanceId("dev_1")).toBe("dev_1");
  });

  it("rejects invalid instance ids", () => {
    expect(() => resolveKaryakartaInstanceId("bad/id")).toThrow(/Invalid KARYAKARTA_INSTANCE_ID/);
  });

  it("expands ~ prefixes", () => {
    expect(expandHomePrefix("~")).toBe(os.homedir());
    expect(expandHomePrefix("~/x/y")).toBe(path.resolve(os.homedir(), "x/y"));
  });
});
