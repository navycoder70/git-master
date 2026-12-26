export type Language = "tr" | "en";
export const tr = (l: Language, a: string, b: string) => (l === "tr" ? a : b);
export const gitCommands =
  "init status add commit log diff branch checkout switch merge rebase reset revert stash cherry-pick reflog tag clone fetch pull push remote show rev-parse cat-file".split(
    " ",
  );
export const shellCommands =
  "ls cd mkdir touch cat echo rm peer review help clear".split(" ");
export const commands = [
  ...gitCommands.map((x) => "git " + x),
  ...shellCommands,
];
export function parse(line: string) {
  if (line.length > 2048) throw Error("syntax");
  const args: string[] = [];
  let token = "",
    quote = "",
    active = false;
  for (const x of line.trim()) {
    if (quote) {
      if (x === quote) quote = "";
      else token += x;
    } else if (x === '"' || x === "'") {
      quote = x;
      active = true;
    } else if (/\s/.test(x)) {
      if (active) args.push(token);
      active = false;
      token = "";
    } else if (/[;&|`$<>]/.test(x) && x !== ">") throw Error("syntax");
    else {
      token += x;
      active = true;
    }
  }
  if (quote) throw Error("syntax");
  if (active) args.push(token);
  const git = args[0] === "git";
  if (git) args.shift();
  const cmd = args.shift() || "";
  if (!(git ? gitCommands : shellCommands).includes(cmd))
    throw Error("unknown");
  return { git, cmd, args };
}
export function complete(line: string, values: string[]) {
  const split = line.lastIndexOf(" ") + 1;
  const words = [...commands, ...values.map((x) => line.slice(0, split) + x)];
  return [...new Set(words)].filter((x) => x.startsWith(line) && x !== line);
}
export function check(ok: unknown, code = "syntax"): asserts ok {
  if (!ok) throw Error(code);
}
export function safeName(name: string) {
  check(
    name &&
      /^[\p{L}\d_.-]+(?:\/[\p{L}\d_.-]+)*$/u.test(name) &&
      !name.includes("..") &&
      !name.startsWith("-") &&
      !name.endsWith(".") &&
      !name.endsWith(".lock") &&
      name !== "HEAD" &&
      name
        .split("/")
        .every((p) => !(p in Object.prototype) && p !== ".git" && p !== "."),
    "name",
  );
  return name;
}
export function normalize(cwd: string, value: string) {
  check(value && !value.startsWith("/") && !value.includes("\\"), "name");
  const parts = cwd ? cwd.split("/") : [];
  for (const p of value.split("/")) {
    if (!p || p === ".") continue;
    if (p === "..") {
      check(parts.length, "name");
      parts.pop();
    } else parts.push(safeName(p));
  }
  return parts.join("/");
}
