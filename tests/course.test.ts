import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { Engine } from "../src/core/git-engine";
import { ObjectStore } from "../src/core/virtual-file-system";
import { lessons, prepare } from "../src/core/learning-engine";
import { scenarios } from "../src/core/scenario-engine";
const db = new ObjectStore("course");
for (const task of [...lessons, ...scenarios])
  it(task.title[1], async () => {
    const e = new Engine(db);
    await prepare(e, task.setup);
    expect(task.done(e)).toBe(false);
    await prepare(e, task.steps.join(";"));
    expect(task.done(e)).toBe(true);
  });
