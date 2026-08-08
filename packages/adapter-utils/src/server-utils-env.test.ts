import { describe, expect, it } from "vitest";
import { sanitizeInheritedKaryakartaEnv } from "./server-utils.js";

describe("sanitizeInheritedKaryakartaEnv", () => {
  it("drops the host-only Karyakarta CLI command pointer", () => {
    expect(sanitizeInheritedKaryakartaEnv({
      KARYAKARTA_CMD: "node /missing/karyakarta/dist/index.js",
      KARYAKARTA_RUNTIME_API_URL: "http://127.0.0.1:3100",
      PATH: "/usr/bin",
    })).toEqual({
      KARYAKARTA_RUNTIME_API_URL: "http://127.0.0.1:3100",
      PATH: "/usr/bin",
    });
  });
});
