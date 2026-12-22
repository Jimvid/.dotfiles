// Open a project as a space, or go to it if it is already open. Projects are
// the folders in ~/dev/work and ~/dev/personal, plus monorepo apps under
// <project>/apps/. A new space gets the tabs vim, term, git and ai.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, home, run, spaces, theme, props, closeOverlay, checking } from "herdr";

const ROOTS = ["dev/work", "dev/personal"];

// nvim and lazygit run inside an interactive shell so quitting them leaves
// the shell in the tab; claude runs directly so Herdr sees it as an agent.
const shellThen = (cmd) => ["zsh", "-ic", `${cmd}; exec zsh -i`];
const EXTRA_TABS = [
  { name: "term" },
  { name: "git", argv: shellThen("lazygit") },
  { name: "ai", argv: ["claude"] },
];

const spaceName = (folder) => folder.split("/").pop().replaceAll(".", "_");

export default class Sessions extends View {
  init(_props, cx) {
    this.projects = [];
    this.filter = "";
    this.at = 0;
    this.busy = false;
    this.error = null;
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Open a project…" });
    this.input.on("change", (_e, cx) => {
      this.filter = this.input.value();
      this.at = 0;
      cx.notify();
    });
    this.input.on("submit", (_e, cx) => this.open(this.rows()[this.at], cx));
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    if (checking()) return;
    cx.spawn(async (cx) => {
      const roots = ROOTS.map((r) => `${home()}/${r}`);
      const [top, apps] = await Promise.all([
        exec("find", [...roots, "-mindepth", "1", "-maxdepth", "1", "-type", "d"]),
        exec("find", [...roots, "-mindepth", "3", "-maxdepth", "3", "-type", "d", "-path", "*/apps/*"]),
      ]);
      this.projects = [...top.stdout.split("\n"), ...apps.stdout.split("\n")].filter(Boolean);
      cx.notify();
    });
  }

  close() {
    closeOverlay(props().overlay);
  }

  rows() {
    const words = this.filter.toLowerCase().split(/\s+/).filter(Boolean);
    const short = (p) => p.slice(home().length + 1);
    return this.projects.filter((p) => words.every((w) => short(p).toLowerCase().includes(w)));
  }

  open(folder, cx) {
    if (!folder || this.busy) return;
    const name = spaceName(folder);
    const existing = spaces().find((s) => s.name === name);
    if (existing) {
      this.close();
      run("space.select", { id: existing.id });
      return;
    }
    // The overlay stays open until every tab exists: closing it would cancel this task.
    this.busy = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("herdr-app", ["do", "space.new", JSON.stringify({ name, folder, tab: "vim", argv: shellThen("nvim") })]);
        const id = JSON.parse(r.stdout || "{}").space ?? spaces().find((s) => s.name === name)?.id;
        if (r.code !== 0 || !id) throw new Error(r.stdout.trim() || r.stderr.trim() || "space.new failed");
        for (const tab of EXTRA_TABS) run("tab.new", { ...tab, space: id, folder, focus: false });
        this.close();
      } catch (e) {
        this.busy = false;
        this.error = String(e.message ?? e);
        cx.notify();
      }
    });
  }

  render(cx) {
    const t = theme();
    const rows = this.rows();
    this.at = Math.min(this.at, Math.max(0, rows.length - 1));
    const open = new Set(spaces().map((s) => s.name));
    return v_flex()
      .id("sessions")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(18)
      .gap(10)
      .bg(t.popover)
      .text_size(13)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") return this.close();
        const next = k === "down" || (k === "n" && e.modifiers.control);
        const prev = k === "up" || (k === "p" && e.modifiers.control);
        if (next) this.at = (this.at + 1) % Math.max(1, rows.length);
        else if (prev) this.at = (this.at + rows.length - 1) % Math.max(1, rows.length);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .child(div().text_size(15).font_semibold().text_color(t.foreground).child(this.busy ? "Opening…" : "Open project"))
      .child(
        h_flex().h(36).flex_none().px(10).items_center().rounded(9).border_1().border_color(t.accent).bg(t.background)
          .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground)),
      )
      .when(!!this.error, (el) => el.child(div().text_color(t.blocked).child(this.error)))
      .child(
        v_flex().id("sessions-list").flex_1().min_h(0).overflow_y_scrollbar().children(
          rows.map((p, i) =>
            h_flex().id(`project-${i}`).h(30).flex_none().px(10).gap(8).items_center().rounded(6).cursor_pointer()
              .when(i === this.at, (el) => el.bg(t.hover))
              .hover((s) => s.bg(t.hover))
              .on_click((_e, cx) => this.open(p, cx))
              .child(div().flex_1().truncate().text_color(t.foreground).child(p.slice(home().length + 1)))
              .when(open.has(spaceName(p)), (el) => el.child(div().text_size(11).text_color(t.dim).child("open"))),
          ),
        ),
      );
  }
}
