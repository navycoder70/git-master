import "zone.js";
import "@angular/compiler";
import "./polyfills";
import "@xterm/xterm/css/xterm.css";
import "./style.css";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  Component,
  ViewChild,
  signal,
  inject,
  HostListener,
  ChangeDetectorRef,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { get, set } from "idb-keyval";
import { Engine, State, diff } from "./core/git-engine";
import { changes, ObjectStore } from "./core/virtual-file-system";
import { complete, Language, tr } from "./core/command-parser";
import {
  LocalMentor,
  ProxyMentor,
  tips,
  errors,
  destructive,
  Tip,
} from "./core/ai-mentor";
import { Progress } from "./core/progress";
import { lessons, prepare, synced } from "./core/learning-engine";
import { scenarios } from "./core/scenario-engine";
import { ConsoleView, Graph } from "./features/visualization";
import { guide, comparisons } from "./features/explorer";
import { tour, sample } from "./features/tour";
import template from "./view.html?raw";
import { Icon } from "./shared/icon";
@Component({
  selector: "git-app",
  standalone: true,
  imports: [FormsModule, Graph, ConsoleView, Icon],
  template,
  providers: [
    { provide: ObjectStore, useFactory: () => new ObjectStore() },
    { provide: LocalMentor, useFactory: () => new LocalMentor() },
  ],
})
class App {
  @ViewChild(ConsoleView) terminal!: ConsoleView;
  db = inject(ObjectStore);
  mentor = inject(LocalMentor);
  cd = inject(ChangeDetectorRef);
  e = new Engine(this.db);
  progress = new Progress(localStorage);
  tasks = [...lessons, ...scenarios];
  language = signal<Language>(
    localStorage.getItem("gm:lang") === "en" ? "en" : "tr",
  );
  dark = signal(localStorage.getItem("gm:dark") === "true");
  revision = signal(0);
  busy = true;
  attempt = 0;
  idx = -1;
  guided = -1;
  hint = 0;
  won = false;
  history: string[] = [];
  cursor = 0;
  cmd = "";
  error = "";
  info = "";
  modal = "";
  selected = "";
  draft = "";
  search = "";
  width = 48;
  tab = 0;
  focused = "";
  move = -1;
  fileMoved = "";
  flow = 0;
  detail = "";
  lessonStep = 0;
  values = Object.values;
  floor = Math.floor;
  date = (seconds: number) => new Date(seconds * 1000).toLocaleString();
  levelCount(i: number) {
    return this.progress.ids.filter((x) => Math.floor(x / 8) === i).length;
  }
  badge(i: number) {
    return this.levelCount(i) === 8;
  }
  get stagedDiff() {
    return diff(this.e.files, this.s.index);
  }
  keys = Object.keys;
  entries = Object.entries;
  guide = guide;
  comparisons = comparisons;
  tour = tour;
  danger = destructive;
  proxy = import.meta.env.VITE_MENTOR_URL;
  cloud: Tip | null = null;
  get s() {
    return this.e.s;
  }
  get lang() {
    return this.language() === "tr" ? 0 : 1;
  }
  t(a: string, b: string) {
    return tr(this.language(), a, b);
  }
  get task() {
    return this.tasks[this.idx];
  }
  get focus() {
    return this.s.commits[this.focused];
  }
  get lessonCount() {
    return this.progress.ids.filter((i) => i < 40).length;
  }
  get zones() {
    return [
      this.t("Dosyalar", "Working files"),
      this.t("Hazırlık", "Staging area"),
      this.t("Yerel depo", "Local repo"),
      this.t("Uzak depo", "Remote repo"),
    ];
  }
  get counts() {
    return [
      this.keys(this.s.work).length,
      changes(this.e.files, this.s.index).length,
      this.localIds.length,
      this.keys(this.s.upstream).length,
    ];
  }
  get localIds() {
    const ids = new Set([
      ...Object.values(this.s.branches),
      ...this.s.trail,
      ...Object.values(this.s.tracking),
      ...Object.values(this.s.tags),
    ]);
    for (const id of ids)
      for (const p of this.s.commits[id].parents) ids.add(p);
    return [...ids];
  }
  get tip() {
    return tips[this.cloud || this.mentor.recommend(this.e, this.error)];
  }
  get msg() {
    return (errors[this.error] || errors.storage)[this.lang];
  }
  get activeStep() {
    return this.tour[this.guided];
  }
  get suggestion() {
    return this.activeStep?.[0] || this.lessonCommand || this.tip[0];
  }
  get lessonCommand() {
    return this.task && !this.won && !this.s.conflicts.length
      ? this.task.steps[this.lessonStep]
      : "";
  }
  get instruction() {
    const line = this.lessonCommand;
    if (!line) return this.tip[this.lang + 1];
    const g = guide.find((x) => line === x[0] || line.startsWith(x[0] + " "));
    return g ? g[2 + this.lang] + " · " + g[6] : this.task.goal[this.lang];
  }
  get filtered() {
    const query = this.search.toLowerCase().trim();
    const exact = this.guide.find((x) => x[0] === query);
    return exact
      ? [exact]
      : this.guide.filter((x) =>
          x.slice(0, 6).join(" ").toLowerCase().includes(query),
        );
  }
  get patch() {
    return diff(
      this.s.commits[this.focus.parents[0]]?.files || {},
      this.focus.files,
    );
  }
  get incoming() {
    return this.s.commits[this.s.merging]?.files[this.selected] ?? "";
  }
  get current() {
    return this.s.original[this.selected] ?? "";
  }
  get conflict() {
    return this.s.conflicts.includes(this.selected);
  }
  get menu() {
    return [
      this.t("Atölye", "Playground"),
      this.t("Akademi", "Academy"),
      this.t("Senaryolar", "Scenarios"),
      this.t("Komutlar", "Commands"),
      this.t("İlerleme", "Progress"),
    ];
  }
  get levels() {
    return [
      this.t("Temel", "Beginner"),
      this.t("Orta", "Intermediate"),
      this.t("İleri", "Advanced"),
      this.t("Kurumsal Git", "Enterprise Git"),
      this.t("Git’in iç yapısı", "Git internals"),
    ];
  }
  get active() {
    return (
      this.modal ||
      (this.idx < 0 ? "home" : this.idx < 40 ? "lessons" : "scenarios")
    );
  }
  ngAfterViewInit() {
    this.apply();
    void this.load(-1);
  }
  apply() {
    document.documentElement.lang = this.language();
    document.documentElement.classList.toggle("dark", this.dark());
    localStorage.setItem("gm:lang", this.language());
    localStorage.setItem("gm:dark", String(this.dark()));
    this.e.language = this.language();
  }
  switchLang() {
    this.language.set(this.lang ? "tr" : "en");
    this.apply();
    this.info = "";
    this.welcome();
  }
  welcome() {
    this.terminal.clear();
    this.terminal.print(
      this.t(
        "GitMaster  •  Güvenli deneme alanı",
        "GitMaster  •  Safe sandbox",
      ),
      36,
    );
    this.terminal.print(
      this.t(
        "Komut yaz veya aşağıdaki öneriyi çalıştır.",
        "Type a command or run the suggestion below.",
      ),
    );
    if (this.e.id)
      this.terminal.print(this.t("Son kayıtlar", "Recent commits"), 32);
    if (this.e.id) {
      let id = this.e.id;
      for (let i = 0; i < 3 && id; i++) {
        this.terminal.print(id.slice(0, 7) + "  " + this.s.commits[id].message);
        id = this.s.commits[id].parents[0];
      }
    }
  }
  async persist() {
    if (this.idx === -1)
      await set("gm:work", { s: this.s, guided: this.guided });
  }
  async load(i: number, mode = "resume") {
    this.busy = true;
    this.close();
    this.error = "";
    this.info = "";
    this.won = false;
    this.hint = 0;
    this.lessonStep = 0;
    this.tab = 0;
    this.move = -1;
    this.attempt = 0;
    this.cmd = "";
    this.history = [];
    this.cursor = 0;
    this.cloud = null;
    try {
      const e = new Engine(this.db);
      e.language = this.language();
      const old =
        i === -1 && mode === "resume"
          ? await get<{ s: State; guided: number }>("gm:work")
          : null;
      if (old) e.s = old.s;
      else
        await prepare(
          e,
          this.tasks[i]?.setup ??
            (mode === "tour" || mode === "empty" ? "" : sample),
        );
      this.e = e;
      this.idx = i;
      this.guided = old?.guided ?? (mode === "tour" ? 0 : -1);
      this.welcome();
      await this.persist();
    } catch {
      this.error = "storage";
    } finally {
      this.busy = false;
      this.revision.update((x) => x + 1);
      this.cd.detectChanges();
    }
  }
  reset(mode: string) {
    if (this.busy) return;
    if (
      (this.idx < 0 || mode !== "reset") &&
      !confirm(
        this.t(
          "Serbest atölyedeki kayıtların değişecek. Devam edilsin mi?",
          "This replaces your free workspace. Continue?",
        ),
      )
    )
      return;
    void this.load(
      mode === "reset" ? this.idx : -1,
      mode === "reset" && this.guided >= 0 ? "tour" : mode,
    );
  }
  open(name: string) {
    if (this.busy) return;
    if (name === "home") {
      if (this.idx !== -1) void this.load(-1);
      else this.close();
      return;
    }
    this.search = "";
    this.modal = name;
    const dlg = document.querySelector("dialog")!;
    if (!dlg.open) dlg.showModal();
    setTimeout(() =>
      document.querySelector<HTMLInputElement>("#search")?.focus(),
    );
  }
  close() {
    this.modal = "";
    document.querySelector("dialog")?.close();
  }
  inspect(id: string) {
    this.focused = id;
    this.open("inspect");
  }
  edit(k: string) {
    this.selected = k;
    this.draft = this.s.work[k] ?? "";
    this.open("editor");
  }
  async save() {
    if (this.draft.length > 30000) return;
    const stage = this.conflict;
    this.s.work[this.selected] = this.draft;
    this.close();
    if (stage) {
      const dir = this.s.cwd;
      this.s.cwd = "";
      await this.run("git add " + this.selected);
      this.s.cwd = dir;
      await this.persist();
    } else {
      this.tab = 0;
      this.error = "";
      this.cloud = null;
      this.move = 0;
      await this.persist();
    }
  }
  fill(cmd: string) {
    this.close();
    this.tab = 0;
    this.cmd = cmd;
    setTimeout(() => document.getElementById("line")?.focus());
  }
  @HostListener("document:keydown", ["$event"])
  shortcut(ev: KeyboardEvent) {
    if (ev.ctrlKey || ev.metaKey) {
      if (ev.key === "k") {
        ev.preventDefault();
        this.open("commands");
      }
      if (ev.key === "l") {
        ev.preventDefault();
        this.terminal.clear();
      }
    }
  }
  key(ev: KeyboardEvent) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      void this.run(this.cmd);
      return;
    }
    if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      ev.preventDefault();
      this.cursor = Math.max(
        0,
        Math.min(
          this.history.length,
          this.cursor + (ev.key === "ArrowUp" ? -1 : 1),
        ),
      );
      this.cmd = this.history[this.cursor] || "";
    }
    if (ev.key === "Tab" && this.cmd && !ev.shiftKey) {
      const matches = complete(this.cmd, [
        ...this.keys(this.s.work),
        ...this.keys(this.s.branches),
      ]);
      if (matches.length) {
        ev.preventDefault();
        if (matches.length === 1) this.cmd = matches[0];
        else this.terminal.print(matches.join("  "), 36);
      }
    }
  }
  async run(raw: string) {
    const line = raw.trim();
    if (!line || this.busy) return;
    if (
      destructive(line) &&
      !confirm(
        this.t(
          "Bu komut dosya kaybına veya geçmişin değişmesine neden olabilir. Çalıştırılsın mı?",
          "This can discard files or rewrite history. Continue?",
        ),
      )
    )
      return;
    this.busy = true;
    this.cmd = "";
    this.tab = 0;
    this.error = "";
    this.cloud = null;
    this.info = "";
    this.history.push(line);
    this.cursor = this.history.length;
    const before = this.e.files,
      staged = changes(before, this.s.index),
      pending = changes(this.s.index, this.s.work);
    this.terminal.print("$ " + line, 32);
    try {
      const out = await this.e.execute(line);
      if (line === "clear") this.terminal.clear();
      else this.terminal.print(out, out.startsWith("!") ? 31 : 0);
      if (out.startsWith("!")) this.error = "conflict";
      if (this.task?.steps[this.lessonStep] === line) this.lessonStep++;
      if (
        this.task &&
        this.lessonStep > 0 &&
        this.s.merging &&
        !this.s.conflicts.length &&
        line.startsWith("git add")
      )
        this.lessonStep = this.task.steps.length - 1;
      if (this.activeStep?.[0] === line && this.guided !== 10) this.guided++;
      this.move = /^git push|^peer/.test(line)
        ? 3
        : /^git add/.test(line)
          ? 1
          : before !== this.e.files && this.e.id
            ? 2
            : /^(echo|touch|rm)/.test(line)
              ? 0
              : -1;
      this.fileMoved =
        (this.move === 1
          ? pending
          : this.move === 2
            ? staged
            : changes(this.s.index, this.s.work))[0] || this.e.id.slice(0, 7);
      this.flow++;
    } catch (ex) {
      this.error = ex instanceof Error ? ex.message : "syntax";
      this.attempt++;
      if (this.guided === 10 && this.error === "diverged") this.guided++;
      this.terminal.print("! " + this.msg, 31);
    }
    try {
      if (this.task && !this.won && this.task.done(this.e)) {
        this.won = true;
        this.progress.earn(this.idx);
      }
      if (
        this.guided === tour.length &&
        line === tour.at(-1)?.[0] &&
        !synced(this.e)
      )
        this.guided = 11;
      await this.persist();
    } catch {
      this.error = "storage";
    }
    this.busy = false;
    this.revision.update((x) => x + 1);
    this.cd.detectChanges();
    if (this.error === "conflict" && this.s.conflicts.length)
      this.edit(this.s.conflicts[0]);
  }
  export() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(this.progress.ids)], {
        type: "application/json",
      }),
    );
    a.download = "gitmaster.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  async importProgress(event: Event) {
    try {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      if (file.size > 3000) throw Error();
      this.progress.restore(await file.text());
      this.cd.detectChanges();
    } catch {
      alert(this.t("Geçersiz dosya", "Invalid file"));
    }
  }
  async ask() {
    try {
      this.cloud = await new ProxyMentor().choose(
        this.proxy,
        this.mentor.recommend(this.e, this.error),
        this.language(),
      );
    } catch {
      this.info = this.t("LLM bağlantısı kurulamadı.", "LLM unavailable.");
    }
    this.cd.detectChanges();
  }
}
bootstrapApplication(App);
