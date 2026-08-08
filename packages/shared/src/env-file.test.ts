import { describe, expect, it } from "vitest";
import { encodeEnvValue, updateEnvFileContents } from "./env-file.js";

describe("env file editor", () => {
  it("pins minimal and JSON value encoding", () => {
    expect(encodeEnvValue("plain-value", "minimal")).toBe("plain-value");
    expect(encodeEnvValue("#439edb", "minimal")).toBe('"#439edb"');
    expect(encodeEnvValue("plain-value", "json")).toBe('"plain-value"');
  });

  it("preserves unrelated content and CRLF while updating every stale duplicate", () => {
    const original = [
      "# operator comment",
      "UNKNOWN='keep this encoding'",
      "",
      "export KARYAKARTA_HOME = '/old path'  # managed path",
      "KARYAKARTA_DUPLICATE=stale",
      'KARYAKARTA_DUPLICATE="current"',
      "TRAILING=untouched",
      "",
    ].join("\r\n");

    const updated = updateEnvFileContents(
      original,
      {
        KARYAKARTA_HOME: "/new path",
        KARYAKARTA_DUPLICATE: "current",
        KARYAKARTA_WORKTREE_COLOR: "#439edb",
      },
      { valueEncoding: "minimal" },
    );

    expect(updated).toBe([
      "# operator comment",
      "UNKNOWN='keep this encoding'",
      "",
      'export KARYAKARTA_HOME = "/new path"  # managed path',
      "KARYAKARTA_DUPLICATE=current",
      'KARYAKARTA_DUPLICATE="current"',
      "TRAILING=untouched",
      'KARYAKARTA_WORKTREE_COLOR="#439edb"',
      "",
    ].join("\r\n"));
    expect(updated.replaceAll("\r\n", "")).not.toContain("\n");
  });

  it("uses JSON encoding for changed values without re-encoding current assignments", () => {
    const original = [
      "KARYAKARTA_CURRENT=plain-value",
      "KARYAKARTA_CHANGED=old",
      "UNKNOWN=\"operator value\"",
      "",
    ].join("\n");

    expect(
      updateEnvFileContents(
        original,
        {
          KARYAKARTA_CURRENT: "plain-value",
          KARYAKARTA_CHANGED: "new",
          KARYAKARTA_ADDED: "added",
        },
        { valueEncoding: "json" },
      ),
    ).toBe([
      "KARYAKARTA_CURRENT=plain-value",
      'KARYAKARTA_CHANGED="new"',
      'UNKNOWN="operator value"',
      'KARYAKARTA_ADDED="added"',
      "",
    ].join("\n"));
  });

  it("does not treat an unquoted dotenv comment as the managed value", () => {
    expect(
      updateEnvFileContents(
        ["KARYAKARTA_COLOR=#439edb", "KARYAKARTA_HOME=old# keep this comment"].join("\n"),
        {
          KARYAKARTA_COLOR: "#439edb",
          KARYAKARTA_HOME: "new",
        },
        { valueEncoding: "minimal" },
      ),
    ).toBe(
      ['KARYAKARTA_COLOR="#439edb"#439edb', "KARYAKARTA_HOME=new# keep this comment"].join("\n"),
    );
  });

  it("is a no-op when every managed duplicate is already current", () => {
    const original = [
      "export KARYAKARTA_HOME = '/same path' # first",
      'KARYAKARTA_HOME="/same path"',
      "UNKNOWN=value",
    ].join("\n");

    expect(updateEnvFileContents(original, { KARYAKARTA_HOME: "/same path" })).toBe(original);
  });
});
