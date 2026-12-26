import {
  init,
  writeBlob,
  writeTree,
  writeCommit,
  writeRef,
  readCommit,
  readTree,
  readBlob,
} from "isomorphic-git";
import FS from "@isomorphic-git/lightning-fs";
export type Files = Record<string, string>;
export type Revision = {
  id: string;
  tree: string;
  message: string;
  author: string;
  time: number;
  parents: string[];
  files: Files;
  blobs: Files;
};
export const changes = (a: Files, b: Files) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (k) => a[k] !== b[k],
  );
export function apply(f: Files, k: string, v?: string) {
  if (v == null) delete f[k];
  else f[k] = v;
}
export function combine(base: Files, ours: Files, theirs: Files) {
  const result = { ...ours },
    conflicts: string[] = [];
  for (const k of changes(base, theirs)) {
    if (ours[k] === base[k] || ours[k] === theirs[k])
      apply(result, k, theirs[k]);
    else conflicts.push(k);
  }
  return { result, conflicts };
}
export class ObjectStore {
  fs: FS;
  opts;
  ready: Promise<void>;
  constructor(name = "gitmaster-objects-v1") {
    this.fs = new FS(name);
    this.opts = { fs: this.fs, dir: "/" };
    this.ready = init({ ...this.opts, defaultBranch: "main" });
  }
  async save(
    files: Files,
    parents: string[],
    message: string,
    author: string,
    time: number,
  ): Promise<Revision> {
    await this.ready;
    const blobs: Files = {};
    const opts = this.opts;
    async function build(prefix: string): Promise<string> {
      const names = [
        ...new Set(
          Object.keys(files)
            .filter((k) => k.startsWith(prefix))
            .map((k) => k.slice(prefix.length).split("/")[0]),
        ),
      ].sort();
      const entries = [];
      for (const path of names) {
        const key = prefix + path;
        if (files[key] !== undefined) {
          const oid = await writeBlob({
            ...opts,
            blob: new TextEncoder().encode(files[key]),
          });
          blobs[key] = oid;
          entries.push({ path, oid, type: "blob" as const, mode: "100644" });
        } else
          entries.push({
            path,
            oid: await build(key + "/"),
            type: "tree" as const,
            mode: "040000",
          });
      }
      return writeTree({ ...opts, tree: entries });
    }
    const tree = await build("");
    const person = {
      name: author,
      email: "student@example.invalid",
      timestamp: time,
      timezoneOffset: 0,
    };
    const id = await writeCommit({
      ...opts,
      commit: {
        tree,
        parent: parents,
        message,
        author: person,
        committer: person,
      },
    });
    await writeRef({
      ...opts,
      ref: "refs/heads/sandbox",
      value: id,
      force: true,
    });
    return {
      id,
      tree,
      files: { ...files },
      message,
      author,
      time,
      parents,
      blobs,
    };
  }
  async inspect(oid: string, type: string) {
    await this.ready;
    if (type === "blob")
      return new TextDecoder().decode(
        (await readBlob({ ...this.opts, oid })).blob,
      );
    if (type === "tree")
      return (await readTree({ ...this.opts, oid })).tree
        .map((x) => x.mode + " " + x.oid + " " + x.path)
        .join("\n");
    return JSON.stringify(
      (await readCommit({ ...this.opts, oid })).commit,
      null,
      2,
    );
  }
}
