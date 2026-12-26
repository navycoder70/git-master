export class Progress {
  ids: number[] = [];
  constructor(private storage: Pick<Storage, "getItem" | "setItem">) {
    try {
      this.restore(storage.getItem("gm:progress") || "[]");
    } catch {
      this.ids = [];
    }
  }
  get xp() {
    return this.ids.reduce((a, i) => a + (i >= 40 ? 50 : 20), 0);
  }
  restore(json: string) {
    const values: unknown = JSON.parse(json);
    if (
      !Array.isArray(values) ||
      !values.every((i) => Number.isInteger(i) && i >= 0 && i < 52)
    )
      throw Error("progress");
    this.ids = [...new Set<number>(values)];
    this.storage.setItem("gm:progress", JSON.stringify(this.ids));
  }
  earn(i: number) {
    this.restore(JSON.stringify([...this.ids, i]));
  }
  next(start: number) {
    return (
      Array.from({ length: 52 }, (_, i) => (i + start) % 52).find(
        (i) => !this.ids.includes(i),
      ) ?? 0
    );
  }
}
