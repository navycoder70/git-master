import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  ViewChild,
  Output,
  EventEmitter,
  OnChanges,
} from "@angular/core";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { select, linkHorizontal } from "d3";
import { Engine } from "../core/git-engine";
import { Revision } from "../core/virtual-file-system";
@Component({
  selector: "gm-console",
  standalone: true,
  template: '<div #box class="console"></div>',
})
export class ConsoleView implements AfterViewInit, OnDestroy {
  @ViewChild("box") box!: ElementRef<HTMLElement>;
  term = new Terminal({
    convertEol: true,
    disableStdin: true,
    cursorInactiveStyle: "none",
    fontSize: 14,
    lineHeight: 1.35,
    fontFamily: "Consolas, monospace",
    theme: {
      background: "#111929",
      foreground: "#e4ebf5",
      green: "#60eac1",
      red: "#ff9a96",
      cyan: "#8cbcff",
    },
  });
  fit = new FitAddon();
  observer = new ResizeObserver(() => {
    if (this.box.nativeElement.clientWidth) this.fit.fit();
  });
  ngAfterViewInit() {
    this.term.loadAddon(this.fit);
    this.term.open(this.box.nativeElement);
    this.observer.observe(this.box.nativeElement);
  }
  print(line: string, color = 0) {
    this.term.writeln(
      "\x1b[" +
        color +
        "m" +
        line.replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, "") +
        "\x1b[0m",
    );
    this.term.scrollToBottom();
  }
  clear() {
    this.term.reset();
  }
  ngOnDestroy() {
    this.observer.disconnect();
    this.term.dispose();
  }
}
@Component({
  selector: "gm-graph",
  standalone: true,
  template: '<div class="graph" #box><svg #svg></svg></div>',
})
export class Graph implements OnChanges {
  @ViewChild("svg", { static: true }) svg!: ElementRef<SVGSVGElement>;
  @ViewChild("box", { static: true }) box!: ElementRef<HTMLElement>;
  @Input() engine!: Engine;
  @Input() revision = 0;
  @Output() inspect = new EventEmitter<string>();
  ngOnChanges() {
    if (this.svg) this.draw();
  }
  ngAfterViewInit() {
    this.draw();
  }
  draw() {
    const e = this.engine,
      s = e.s;
    const nodes = Object.values(s.commits);
    const lane = new Map<string, number>();
    function follow(id: string, row: number) {
      while (id && !lane.has(id)) {
        lane.set(id, row);
        id = s.commits[id].parents[0];
      }
    }
    follow(s.branches.main || e.id, 0);
    for (const id of [
      ...Object.values(s.branches),
      e.id,
      ...Object.values(s.upstream),
      ...nodes.map((x) => x.id).reverse(),
    ])
      if (id && !lane.has(id)) follow(id, Math.max(0, ...lane.values()) + 1);
    const palette = ["#3474f4", "#8956ef", "#099977", "#ea8534"];
    const color = (id: string) => palette[(lane.get(id) || 0) % 4];
    const pos = new Map<string, [number, number]>();
    const col: number[] = [];
    nodes.forEach((n) => {
      const row = lane.get(n.id) || 0;
      const i = Math.max(
        (col[row] ?? -1) + 1,
        ...n.parents.map((x) => ((pos.get(x)?.[0] || 44) - 44) / 88 + 1),
      );
      col[row] = i;
      pos.set(n.id, [44 + 88 * i, 78 + row * 108]);
    });
    const w = Math.max(300, Math.max(...col) * 88 + 132),
      h = 144 + Math.max(0, ...lane.values()) * 108;
    const svg = select(this.svg.nativeElement)
      .attr("width", w)
      .attr("height", h);
    const links = nodes.flatMap((n) =>
      n.parents.map((id, i) => ({
        id: id + n.id,
        source: pos.get(id)!,
        target: pos.get(n.id)!,
        stroke: color(i ? id : n.id),
      })),
    );
    svg
      .selectAll<SVGPathElement, (typeof links)[number]>("path")
      .data(links, (x) => x.id)
      .join("path")
      .attr("fill", "none")
      .attr("stroke", (x) => x.stroke)
      .attr("stroke-width", 3)
      .attr("d", linkHorizontal())
      .lower();
    const groups = svg
      .selectAll<SVGGElement, Revision>("g")
      .data(nodes, (n) => n.id)
      .join((enter) => {
        const group = enter
          .append("g")
          .attr("role", "button")
          .attr("tabindex", 0)
          .on("click", (_, n) => this.inspect.emit(n.id))
          .on("keydown", (event, n) => {
            if (["Enter", " "].includes(event.key)) this.inspect.emit(n.id);
          });
        group.append("circle").attr("r", 17).attr("class", "halo");
        group
          .append("circle")
          .attr("r", 10)
          .attr("class", "node")
          .attr("stroke-width", 3);
        group.append("circle").attr("r", 5).attr("class", "dot");
        group.append("text").attr("y", 31).attr("class", "subject");
        group.append("text").attr("y", 47).attr("class", "hash");
        group.append("rect").attr("rx", 6).attr("y", -48).attr("height", 23);
        group.append("text").attr("class", "label").attr("y", -32);
        group.append("title");
        group.attr("class", "appears");
        return group;
      });
    const labels = (n: Revision) =>
      [
        n.id === e.id ? "HEAD" : "",
        ...Object.entries(s.branches)
          .filter(([, v]) => v === n.id)
          .map(([k]) => k),
        ...Object.entries(s.tags)
          .filter(([, v]) => v === n.id)
          .map(([k]) => "◆" + k),
      ]
        .filter(Boolean)
        .join(" · ");
    groups
      .attr("transform", (n) => "translate(" + pos.get(n.id) + ")")
      .attr("aria-label", (n) => n.message + " " + labels(n));
    groups
      .select(".halo")
      .attr("fill", (n) =>
        n.id === e.id ? color(n.id) + "30" : "transparent",
      );
    groups.select(".node").attr("stroke", (n) => color(n.id));
    groups
      .select(".dot")
      .attr("fill", (n) =>
        n.parents.length > 1 || n.id === e.id ? color(n.id) : "transparent",
      );
    groups
      .select(".subject")
      .text((n) =>
        n.message.length > 10 ? n.message.slice(0, 9) + "…" : n.message,
      );
    groups.select(".hash").text((n) => n.id.slice(0, 7));
    groups
      .select("rect")
      .attr("width", (n) => (labels(n) ? 84 : 0))
      .attr("x", -42)
      .attr("fill", (n) => color(n.id));
    groups.select(".label").text((n) => labels(n).slice(0, 12));
    groups.select("title").text((n) => n.message + " " + labels(n));
    const box = this.box.nativeElement;
    if (pos.has(e.id))
      box.scrollLeft = pos.get(e.id)![0] - box.clientWidth + 105;
  }
}
