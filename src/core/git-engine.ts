import {
  check,
  parse,
  normalize,
  safeName,
  tr,
  type Language,
} from "./command-parser";
import {
  apply,
  changes,
  combine,
  type Files,
  ObjectStore,
  type Revision,
} from "./virtual-file-system";
export const fresh = () => ({
  initialized: false,
  cwd: "",
  dirs: [""],
  work: {} as Files,
  index: {} as Files,
  branch: "main",
  detached: "",
  branches: {} as Files,
  tags: {} as Files,
  remote: "",
  upstream: {} as Files,
  tracking: {} as Files,
  commits: {} as Record<string, Revision>,
  trail: [] as string[],
  stash: [] as { work: Files; index: Files; base: string }[],
  merging: "",
  conflicts: [] as string[],
  original: {} as Files,
  base: {} as Files,
  reviewed: "",
  lastRead: "",
  observed: "" as string,
});
export type State = ReturnType<typeof fresh>;
export function head(s: State) {
  return s.detached || s.branches[s.branch] || "";
}
export function ancestry(s: State, id: string) {
  const seen = new Set<string>(),
    todo = [id];
  while (todo.length) {
    const next = todo.pop();
    if (next && !seen.has(next)) {
      seen.add(next);
      todo.push(...s.commits[next].parents);
    }
  }
  return [...seen];
}
export function diff(a: Files, b: Files) {
  return changes(a, b)
    .map(
      (k) =>
        k +
        "\n" +
        (k in a ? "- " + a[k] + "\n" : "") +
        (k in b ? "+ " + b[k] : ""),
    )
    .join("\n");
}
export class Engine {
  s = fresh();
  language: Language = "tr";
  constructor(public store: ObjectStore) {}
  get id() {
    return head(this.s);
  }
  get files() {
    return this.s.commits[this.id]?.files || {};
  }
  get clean() {
    return (
      !changes(this.s.work, this.s.index).length &&
      !changes(this.files, this.s.index).length
    );
  }
  t(a: string, b: string) {
    return tr(this.language, a, b);
  }
  resolve(ref = "HEAD"): string {
    const s = this.s;
    const rel = ref.match(/^(.+?)(?:~(\d*)|\^(\d*))$/);
    if (rel) {
      let id = this.resolve(rel[1]);
      const n = Number((rel[2] ?? rel[3]) || 1);
      check(n <= 500, "ref");
      for (let i = 0; i < (rel[2] != null ? n : Math.min(n, 1)); i++) {
        id = s.commits[id]?.parents[rel[2] != null ? 0 : n - 1];
        check(id, "ref");
      }
      return id;
    }
    const old = ref.match(/^HEAD@\{(\d+)\}$/);
    const ids = Object.keys(s.commits).filter((x) => x.startsWith(ref));
    const id = old
      ? s.trail[Number(old[1])]
      : ref === "HEAD"
        ? this.id
        : s.branches[ref] ||
          s.tags[ref] ||
          s.tracking[ref] ||
          (ids.length === 1 ? ids[0] : "");
    check(typeof id === "string" && id && s.commits[id], "ref");
    return id;
  }
  private move(id: string, mode = "hard") {
    const s = this.s;
    if (s.detached) s.detached = id;
    else s.branches[s.branch] = id;
    s.trail.unshift(id);
    if (mode === "hard") s.work = { ...s.commits[id].files };
    if (mode !== "soft") s.index = { ...s.commits[id].files };
  }
  async record(
    message: string,
    files = this.s.index,
    parents = [this.id, this.s.merging].filter(Boolean),
    author = "You",
    local = true,
  ) {
    const s = this.s;
    check(message.trim() && message.length <= 240);
    check(
      Object.keys(files).length <= 150 &&
        Object.values(files).every((v) => v.length <= 30000),
      "limit",
    );
    const prev = Object.values(s.commits).at(-1);
    const c = await this.store.save(
      files,
      parents,
      message,
      author,
      Math.max(Math.floor(Date.now() / 1000), (prev?.time || 0) + 1),
    );
    s.commits[c.id] = c;
    if (local) {
      this.move(c.id, "soft");
      s.merging = "";
      s.conflicts = [];
      s.original = {};
      s.base = {};
    }
    return c.id;
  }
  async execute(input: string) {
    const snapshot = structuredClone(this.s);
    try {
      return await this.perform(input);
    } catch (e) {
      this.s = snapshot;
      throw e;
    }
  }
  private async perform(input: string): Promise<string> {
    const { cmd, args } = parse(input),
      s = this.s,
      [a, b, c] = args;
    const say = (x: string, y: string) => this.t(x, y);
    const ok = (msg: string) => "✓ " + msg;
    const ready = () => check(this.clean && !s.merging, "dirty");
    const path = (v: string) => normalize(s.cwd, v);
    const named = (v: string) => {
      const k = path(v);
      check(k && !s.dirs.includes(k), "name");
      return k;
    };
    const exists = (v: string) => {
      const k = named(v);
      check(k in s.work, "file");
      return k;
    };
    const read = (result: string) => {
      s.lastRead = cmd;
      s.observed = result;
      return result;
    };
    const list = () =>
      Object.keys(s.branches)
        .map((x) => (x === s.branch ? "* " : "  ") + x)
        .join("\n");
    const short = (id: string) => id.slice(0, 7);
    const make = (v: string, content: string, append = false) => {
      const k = named(v);
      check(s.dirs.includes(k.split("/").slice(0, -1).join("/")), "file");
      s.work[k] = (append && k in s.work ? s.work[k] + "\n" : "") + content;
      return ok(k);
    };
    if (cmd === "ls")
      return read(
        [...s.dirs.filter(Boolean), ...Object.keys(s.work)]
          .filter((k) => k.startsWith(s.cwd ? s.cwd + "/" : ""))
          .join("  ") || "∅",
      );
    if (cmd === "cd") {
      const dir = a ? path(a) : "";
      check(s.dirs.includes(dir), "file");
      s.cwd = dir;
      return "/" + dir;
    }
    if (cmd === "mkdir") {
      const k = named(a);
      check(
        !(k in s.work) && s.dirs.includes(k.split("/").slice(0, -1).join("/")),
        "name",
      );
      s.dirs.push(k);
      return ok(k);
    }
    if (cmd === "touch") return named(a) in s.work ? ok(a) : make(a, "");
    if (cmd === "rm") {
      const k = exists(a);
      delete s.work[k];
      return ok(k);
    }
    if (cmd === "cat") return read(s.work[exists(a)]);
    if (cmd === "echo") {
      const at = args.findIndex((x) => x === ">" || x === ">>");
      if (at < 0) return args.join(" ");
      check(at === args.length - 2);
      return make(args.at(-1)!, args.slice(0, at).join(" "), args[at] === ">>");
    }
    if (cmd === "clear") return "";
    if (cmd === "help")
      return say(
        "Komutlar sekmesinde örnekleri seç. ↑ geçmiş · Tab tamamla",
        "Choose examples in Commands. ↑ history · Tab complete",
      );
    if (cmd === "init") {
      check(!a);
      s.initialized = true;
      return ok(
        say("Yerel depo hazır · main", "Local repository ready · main"),
      );
    }
    if (cmd === "clone") {
      check(
        !s.initialized && !Object.keys(s.work).length && a === "demo" && !b,
        "clone",
      );
      s.initialized = true;
      s.remote = "demo";
      const id = await this.record(
        "Start",
        { "README.md": "Hello" },
        [],
        "Ada",
        false,
      );
      s.upstream.main = id;
      s.tracking["origin/main"] = id;
      this.move(id);
      return ok("demo → main");
    }
    check(s.initialized, "init");
    if (cmd === "status") {
      const staged = changes(this.files, s.index),
        pending = changes(s.index, s.work);
      return read(
        [
          s.branch || "HEAD " + short(this.id),
          ...s.conflicts.map((k) => "! " + k),
          ...staged.map((k) => "+ " + k),
          ...pending.map((k) => (k in s.index ? "M " + k : "? " + k)),
          ...(!s.merging && this.clean
            ? [say("Değişiklik yok", "Working tree clean")]
            : []),
        ].join("\n"),
      );
    }
    if (cmd === "diff") {
      const pair =
        a === "--staged" || a === "--cached"
          ? [this.files, s.index]
          : a
            ? [
                s.commits[this.resolve(a)].files,
                b ? s.commits[this.resolve(b)].files : s.work,
              ]
            : [s.index, s.work];
      return read(diff(pair[0], pair[1]) || "∅");
    }
    if (cmd === "add") {
      check(a);
      const all = new Set([
        ...Object.keys(s.work),
        ...Object.keys(s.index),
        ...s.conflicts,
      ]);
      const selected = args.flatMap((arg) => {
        const prefix = arg === "-A" ? "" : path(arg);
        const hits = [...all].filter(
          (k) => !prefix || k === prefix || k.startsWith(prefix + "/"),
        );
        check(hits.length, "file");
        return hits;
      });
      for (const k of selected) {
        if (s.conflicts.includes(k))
          check(!s.work[k]?.includes("<<<<<<<"), "conflict");
        apply(s.index, k, s.work[k]);
        s.conflicts = s.conflicts.filter((x) => x !== k);
      }
      return ok(selected.join(", ") + " → index");
    }
    if (cmd === "commit") {
      check(!s.conflicts.length, "conflict");
      const amend = args.includes("--amend");
      const ix = args.indexOf("-m");
      const msg =
        ix >= 0
          ? args[ix + 1]
          : amend && args.includes("--no-edit")
            ? s.commits[this.id]?.message
            : "";
      check(
        msg &&
          args.every(
            (x, i) =>
              i === ix + 1 || ["-m", "--amend", "--no-edit"].includes(x),
          ),
      );
      check(!amend || (this.id && !s.merging), "ref");
      check(amend || changes(this.files, s.index).length || s.merging, "empty");
      const id = await this.record(
        msg,
        s.index,
        amend ? s.commits[this.id].parents : undefined,
      );
      return ok(short(id) + " " + msg);
    }
    if (cmd === "log" || cmd === "show") {
      const id = this.resolve(args.find((x) => !x.startsWith("-")) || "HEAD");
      const item = s.commits[id];
      return read(
        cmd === "log"
          ? ancestry(s, id)
              .map((k) => short(k) + " " + s.commits[k].message)
              .join("\n")
          : item.id +
              " " +
              item.message +
              "\n" +
              diff(s.commits[item.parents[0]]?.files || {}, item.files),
      );
    }
    if (cmd === "reflog")
      return read(
        s.trail
          .map((k, i) => short(k) + " HEAD@{" + i + "} " + s.commits[k].message)
          .join("\n"),
      );
    if (cmd === "rev-parse") return read(this.resolve(a));
    if (cmd === "cat-file") {
      check(a === "-p" && b);
      const [ref, file] = b.split(":");
      const item = s.commits[this.resolve(ref.replace(/\^\{tree\}$/, ""))];
      const type = file
        ? "blob"
        : ref.endsWith("^{tree}") || file === ""
          ? "tree"
          : "commit";
      const oid =
        type === "blob"
          ? item.blobs[file]
          : type === "tree"
            ? item.tree
            : item.id;
      check(oid, "file");
      return read(await this.store.inspect(oid, type));
    }
    if (cmd === "tag" || cmd === "branch") {
      const refs = cmd === "tag" ? s.tags : s.branches;
      if (!a)
        return read(
          cmd === "tag" ? Object.keys(refs).join(" ") || "∅" : list(),
        );
      if (cmd === "branch" && a === "-M") {
        check(s.branch && b);
        safeName(b);
        check(!s.branches[b], "exists");
        if (this.id) s.branches[b] = this.id;
        delete s.branches[s.branch];
        s.branch = b;
        return ok(b);
      }
      if (a === "-d" || a === "-D") {
        check(b && refs[b] && (cmd === "tag" || s.branch !== b), "ref");
        if (cmd === "branch" && a === "-d")
          check(ancestry(s, this.id).includes(refs[b]), "unmerged");
        delete refs[b];
        return ok("- " + b);
      }
      safeName(a);
      check(!refs[a], "exists");
      refs[a] = this.resolve(b);
      return ok(a + " → " + short(refs[a]));
    }
    if (cmd === "switch" || cmd === "checkout") {
      ready();
      const create = a === "-c" || a === "-b",
        target = create || a === "--detach" ? b : a;
      check(target);
      if (create) {
        safeName(target);
        check(!s.branches[target], "exists");
        s.branches[target] = this.resolve(c);
      }
      const id = this.resolve(target);
      const detached = a === "--detach" || !s.branches[target];
      check(!detached || cmd === "checkout" || a === "--detach", "ref");
      s.branch = detached ? "" : target;
      s.detached = detached ? id : "";
      this.move(id);
      return ok("HEAD → " + (s.branch || short(id)));
    }
    if (cmd === "reset") {
      const mode = a?.startsWith("--") ? a.slice(2) : "mixed";
      check(
        ["soft", "mixed", "hard"].includes(mode) &&
          args.length <= (a?.startsWith("--") ? 2 : 1),
      );
      check(!s.merging || mode === "hard", "conflict");
      const id = this.resolve(a?.startsWith("--") ? b : a);
      const untracked = Object.entries(s.work).filter(([k]) => !(k in s.index));
      this.move(id, mode);
      if (mode === "hard") {
        for (const [k, v] of untracked) if (!(k in s.index)) s.work[k] = v;
        s.merging = "";
        s.conflicts = [];
      }
      return ok(mode + " → " + short(id));
    }
    if (cmd === "stash") {
      if (a === "list")
        return read(
          s.stash
            .map((x, i) => "stash@{" + i + "} " + short(x.base))
            .join("\n") || "∅",
        );
      if (!a || a === "push") {
        check(this.id && !this.clean && !s.merging, "empty");
        s.stash.unshift({
          work: { ...s.work },
          index: { ...s.index },
          base: this.id,
        });
        s.index = { ...this.files };
        s.work = { ...this.files };
        return ok("stash@{0}");
      }
      ready();
      check(a === "pop" || a === "apply");
      const item = s.stash[0];
      check(item && !b, "ref");
      const patch = combine(s.commits[item.base].files, this.files, item.work);
      check(!patch.conflicts.length, "overlap");
      s.work = patch.result;
      if (a === "pop") s.stash.shift();
      return ok("stash → " + say("Dosyalar", "Files"));
    }
    if (cmd === "remote") {
      if (!a || a === "-v") return read(s.remote ? "origin  demo" : "∅");
      check(
        a === "add" && b === "origin" && c === "demo" && !s.remote,
        "clone",
      );
      s.remote = c;
      return ok("origin → demo");
    }
    if (cmd === "peer") {
      check(s.upstream.main, "remote");
      const id = s.upstream.main;
      const files = { ...s.commits[id].files };
      files["team.txt"] = (files["team.txt"] || "") + "+";
      s.upstream.main = await this.record(
        "Team update",
        files,
        [id],
        "Ada",
        false,
      );
      return ok(say("Ada uzak depoyu güncelledi", "Ada updated the remote"));
    }
    if (cmd === "review") {
      check(this.id && s.branch && s.branch !== "main", "ref");
      s.reviewed = this.id;
      return ok("PR ✓ " + short(this.id));
    }
    if (cmd === "push") {
      check(s.remote && s.branch && this.id, "remote");
      const [origin, branch] = args.filter((x) => x !== "-u");
      check(
        (!origin || origin === "origin") && (!branch || branch === s.branch),
      );
      const old = s.upstream[s.branch];
      check(!old || ancestry(s, this.id).includes(old), "diverged");
      s.upstream[s.branch] = s.tracking["origin/" + s.branch] = this.id;
      return ok(s.branch + " → origin/" + s.branch);
    }
    if (cmd === "pull" || cmd === "fetch") {
      check(s.remote && (!a || a === "origin"), "remote");
      for (const [name, id] of Object.entries(s.upstream))
        s.tracking["origin/" + name] = id;
      if (cmd === "fetch") return ok(Object.keys(s.tracking).join(" ") || "∅");
    }
    if (cmd === "merge" && a === "--abort") {
      check(s.merging, "ref");
      s.work = { ...this.files };
      s.index = { ...this.files };
      s.conflicts = [];
      s.merging = "";
      s.original = {};
      s.base = {};
      return ok("HEAD");
    }
    ready();
    const save = async (files: Files, message: string, parents?: string[]) => {
      s.index = { ...files };
      s.work = { ...files };
      return short(await this.record(message, files, parents));
    };
    if (cmd === "revert" || cmd === "cherry-pick") {
      const item = s.commits[this.resolve(a)];
      check(a && item.parents.length <= 1);
      const parent = s.commits[item.parents[0]]?.files || {},
        undo = cmd === "revert";
      const patch = combine(
        undo ? item.files : parent,
        this.files,
        undo ? parent : item.files,
      );
      check(!patch.conflicts.length, "overlap");
      check(changes(this.files, patch.result).length, "empty");
      return ok(
        await save(
          patch.result,
          undo ? "Revert " + item.message : item.message,
        ),
      );
    }
    if (cmd === "merge" || cmd === "pull" || cmd === "rebase") {
      const force = a === "--no-ff",
        ref = cmd === "pull" ? "origin/" + (b || s.branch) : force ? b : a;
      check(ref);
      const id = this.resolve(ref),
        ours = ancestry(s, this.id),
        theirs = ancestry(s, id);
      if (ours.includes(id))
        return ok(say("Zaten güncel", "Already up to date"));
      if (!this.id || (!force && theirs.includes(this.id))) {
        this.move(id);
        return ok("Fast-forward → " + short(id));
      }
      const base = ours.find((x) => theirs.includes(x));
      check(base, "ref");
      if (cmd === "rebase") {
        const series = ours
          .slice(0, ours.indexOf(base))
          .reverse()
          .map((k) => s.commits[k]);
        check(
          series.every((x) => x.parents.length === 1),
          "overlap",
        );
        this.move(id);
        for (const item of series) {
          const patch = combine(
            s.commits[item.parents[0]].files,
            this.files,
            item.files,
          );
          check(!patch.conflicts.length, "overlap");
          if (changes(this.files, patch.result).length)
            await save(patch.result, item.message);
        }
        return ok("rebase → " + short(this.id));
      }
      const incoming = s.commits[id].files;
      const patch = combine(s.commits[base].files, this.files, incoming);
      if (patch.conflicts.length) {
        s.original = { ...this.files };
        s.base = s.commits[base].files;
        s.merging = id;
        s.conflicts = patch.conflicts;
        s.index = { ...patch.result };
        s.work = { ...patch.result };
        for (const k of s.conflicts)
          s.work[k] = [
            "<<<<<<< HEAD",
            this.files[k] ?? "",
            "=======",
            incoming[k] ?? "",
            ">>>>>>> " + ref,
          ].join("\n");
        return (
          "! " + say("Çakışma", "Conflict") + " · " + s.conflicts.join(", ")
        );
      }
      return ok(
        "Merge → " + (await save(patch.result, "Merge " + ref, [this.id, id])),
      );
    }
    throw Error("syntax");
  }
}
