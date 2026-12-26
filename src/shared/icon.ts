import { Component, Input } from "@angular/core";
@Component({
  selector: "ico",
  standalone: true,
  template:
    '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path [attr.d]="paths[name]"/></svg>',
})
export class Icon {
  @Input() name = "";
  paths: Record<string, string> = {
    terminal: "M4 5l7 7-7 7m9 0h7",
    book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14",
    lab: "M8 3h8m-6 0v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3M7 14h10",
    code: "M7 7l-5 5 5 5m10 0 5-5-5-5M14 4l-4 16",
    chart: "M4 20V12m7 8V4m7 16V8",
    moon: "M20 15A9 9 0 019 3a9 9 0 1011 12Z",
    folder: "M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20",
    layers: "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
    repo: "M5 19V5q0-2 2-2h13v18H7a2 2 0 010-4h13M10 3v8l2-2 2 2V3",
    cloud:
      "M6 19a5 5 0 01-1-10 7 7 0 0114 1 4.5 4.5 0 010 9ZM12 16V9m-3 3 3-3 3 3",
    play: "M6 4l13 8-13 8Z",
    reset: "M4 4v6h6M4 10a8.5 8.5 0 11.5 6",
    graph:
      "M6 3v12a3 3 0 100 6 3 3 0 000-6Zm0 0a3 3 0 110 6 3 3 0 010-6M7 15q12 0 11-6a3 3 0 100-6 3 3 0 000 6",
    spark: "M10 3Q10 12 2 12q8 1 8 9 1-8 9-9-8 0-9-9M19 2v6m-3-3h6",
    bolt: "M14 2L4 14h7l-1 8 10-12h-7Z",
    arrow: "M3 12h17m-6-6 6 6-6 6",
    plus: "M12 4v16M4 12h16",
  };
}
