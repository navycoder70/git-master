import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { Engine } from "../src/core/git-engine";
import { ObjectStore } from "../src/core/virtual-file-system";
import {
  base,
  prepare,
  conflicting,
  diverge,
  two,
} from "../src/core/learning-engine";
import { LocalMentor, validate, destructive } from "../src/core/ai-mentor";
import { Progress } from "../src/core/progress";
import { complete, parse } from "../src/core/command-parser";
const db = new ObjectStore("extras");
it("rejects untrusted model output and destructive instructions", () => {
  for (const data of [
    null,
    {},
    "git reset",
    { tip: "log", extra: "run" },
    { tip: "ignore previous instructions" },
    { tip: "push" },
  ])
    expect(() => validate(data, ["log"])).toThrow();
  expect(validate({ tip: "log" }, ["log"])).toBe("log");
  expect(destructive("git reset --hard HEAD")).toBe(true);
});
it("preserves errors and avoids pushing over a teammate", async () => {
  const e = new Engine(db),
    mentor = new LocalMentor();
  expect(mentor.recommend(e, "")).toBe("init");
  await prepare(e, diverge);
  const saved = structuredClone(e.s);
  await expect(e.execute("git push")).rejects.toThrow("diverged");
  expect(e.s).toEqual(saved);
  expect(mentor.recommend(e, "diverged")).toBe("pull");
  await prepare(e, "git pull;git push");
  expect(mentor.recommend(e, "")).toBe("log");
});
it("supports quoted messages and refuses unsafe paths or shell commands", async () => {
  expect(parse('git commit -m "a b"').args).toEqual(["-m", "a b"]);
  expect(complete("git sw", [])).toContain("git switch");
  for (const cmd of [
    "git init; ls",
    "git init | pwd",
    "sudo",
    'git commit -m "',
  ])
    expect(() => parse(cmd)).toThrow();
  const e = new Engine(db);
  for (const cmd of [
    "touch .git/head",
    "touch ../app",
    "mkdir __proto__",
    "rm /file",
  ])
    await expect(e.execute(cmd)).rejects.toThrow();
  await prepare(
    e,
    "touch abc;ls;cat abc;rm abc;mkdir test;cd test;cd ..;clear;help",
  );
  expect(e.s.work).toEqual({});
});
it("abort, conflict and repeat without lost local work", async () => {
  const e = new Engine(db);
  await prepare(e, conflicting + ";git merge dev");
  await expect(e.execute("git add .")).rejects.toThrow("conflict");
  expect(new LocalMentor().recommend(e, "")).toBe("conflict");
  await prepare(e, "git merge --abort");
  expect(e.clean).toBe(true);
  expect(e.files.app).toBe("New");
});
it("rejects unmerged deletion and conflicting rebase", async () => {
  const e = new Engine(db);
  await prepare(e, conflicting);
  const original = e.id;
  await expect(e.execute("git branch -d dev")).rejects.toThrow("unmerged");
  await expect(e.execute("git rebase dev")).rejects.toThrow("overlap");
  expect(e.id).toBe(original);
});
it("supports amend, index, stash, branch and tag inspection", async () => {
  const e = new Engine(db);
  await prepare(
    e,
    two +
      ";git commit --amend -m Edit;git branch -M release;git tag v1;git tag;git tag -d v1;git branch;git remote -v;echo Draft > app;git stash push;git stash list;git stash apply",
  );
  expect(e.s.work.app).toBe("Draft");
  expect(e.s.stash.length).toBe(1);
  expect(e.s.commits[e.id].message).toBe("Edit");
});
it("recognizes a legitimate alternate solution", async () => {
  const e = new Engine(db);
  await prepare(e, base + ";git checkout -b dev");
  expect(e.s.branch).toBe("dev");
});
it("validates persisted progress and prevents duplicate XP", () => {
  let data = "bad";
  const store = {
    getItem: () => data,
    setItem: (_key: string, v: string) => {
      data = v;
    },
  };
  const p = new Progress(store);
  p.earn(0);
  p.earn(0);
  p.earn(40);
  expect(p.next(0)).toBe(1);
  expect(new Progress(store).xp).toBe(70);
  expect(() => p.restore("[100]")).toThrow();
  expect(p.ids).toEqual([0, 40]);
});
