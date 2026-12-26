import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { Engine } from "../src/core/git-engine";
import { ObjectStore } from "../src/core/virtual-file-system";
it("writes Git objects", async () => {
  const e = new Engine(new ObjectStore());
  for (const line of [
    "git init",
    "mkdir src",
    "cd src",
    "echo hi > app",
    "git add .",
    "git commit -m First",
  ])
    await e.execute(line);
  expect(await e.execute("git cat-file -p HEAD:src/app")).toBe("hi");
  expect(await e.execute("git cat-file -p HEAD^{tree}")).toContain("src");
  expect(await e.execute("git cat-file -p HEAD")).toContain("First");
});
