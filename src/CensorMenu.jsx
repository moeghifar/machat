import { For, Show, onMount, onCleanup, createSignal, createEffect } from "solid-js";
import { api, on } from "./ipc.js";
import { Icon } from "./TopBar.jsx";

// Top-bar censor control: one button for everything (= Settings > Censor > Everything, Ctrl+Shift+X) and a caret
// that opens the detailed menu. Every switch applies at once: one part, one column's bundle, or all of it.
// Flags are blur.<column> (column censored at all) and blur.<column>_<part> (PARTS in electron/settings.js).
export const GROUPS = [
  { col: "list", label: "Chat list", icon: "list", parts: [["name", "Name"], ["photo", "Photo"], ["message", "Message"]] },
  { col: "chat", label: "Open chat", icon: "chat", parts: [["title", "Chat title"], ["name", "Sender name"], ["photo", "Sender photo"], ["message", "Message"], ["media", "Media"]] },
];
const ALL = GROUPS.flatMap((g) => g.parts.map(([p]) => `${g.col}_${p}`));

export const partOn = (b, col, part) => !!(b[col] && b[`${col}_${part}`]);
export const groupFull = (b, g) => !!b[g.col] && g.parts.every(([p]) => b[`${g.col}_${p}`]);
export const allFull = (b) => GROUPS.every((g) => groupFull(b, g));

// Edits on a copy of blur (App's update() runs them on its draft). Turning a part on turns its column on too.
export const setPart = (d, col, part, v) => { d[`${col}_${part}`] = v; if (v) d[col] = true; };
export const setGroup = (d, g, v) => { d[g.col] = v; if (v) for (const [p] of g.parts) d[`${g.col}_${p}`] = true; };
export const setAll = (d, v) => { for (const g of GROUPS) setGroup(d, g, v); if (v) for (const k of ALL) d[k] = true; };

export default function CensorMenu(p) {
  const b = () => p.blur;
  const off = () => !!p.disabled || p.locked;
  let root, caret;
  const outside = (e) => { if (p.open && root && !root.contains(e.target)) p.onOpen(false); };
  onMount(() => document.addEventListener("pointerdown", outside, true));
  onCleanup(() => document.removeEventListener("pointerdown", outside, true));
  // The menu itself floats in main's own view over the chat: send where it drops (right edge under the caret).
  createEffect(() => {
    const open = p.open && !off();
    if (!open) return void api.setSide(false).catch(() => {});
    const r = caret.getBoundingClientRect(), W = 340;
    api.setSide(true, { x: r.right + 8 - W, y: r.bottom + 2, width: W }).catch(() => {});
  });
  let shut = 0; // the menu closes itself when focus leaves it: a click on the caret must not reopen it at once
  const un = on("censor-menu", (v) => { if (!v) { shut = Date.now(); p.onOpen(false); } });
  onCleanup(() => un.then((f) => f()));

  return (
    <div ref={root} class="cg cmenu-wrap" role="group" aria-label="Censor" title={p.disabled || undefined}>
      <Show when={p.disabled}><span class="pill-tag" data-testid="tb-noblur">Censor doesn't work in this app</span></Show>
      <button type="button" class="cb" classList={{ on: !!b().enabled }} aria-pressed={b().enabled ? "true" : "false"} disabled={off()}
        aria-label="Censor everything" title={p.disabled || "Censor the chat list and the open chat (Ctrl+Shift+X)"} data-testid="rail-blur" onClick={p.onToggle}>
        <Icon name="all" /><span>Censor</span>
      </button>
      <button ref={caret} type="button" class="cb cmenu-caret" classList={{ on: p.open }} aria-haspopup="true" aria-expanded={p.open ? "true" : "false"} disabled={off()}
        aria-label="Censor options" title="Choose what to censor" data-testid="tb-censor-menu" onClick={() => { if (Date.now() - shut > 300) p.onOpen(!p.open); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 10 5 5 5-5" /></svg>
      </button>

    </div>
  );
}

export function CensorPanel(p) {
  const b = () => p.blur;
  return (
        <div class="cmenu" role="dialog" aria-label="Censor options" data-testid="censor-menu">
          <div class="cmenu-head">
            <b>Censor</b>
            <button type="button" class="btn sm" classList={{ primary: !allFull(b()) }} data-testid="censor-all"
              onClick={() => p.onEdit((d) => setAll(d, !allFull(b())))}>{allFull(b()) ? "Show all" : "Censor all"}</button>
          </div>
          <For each={GROUPS}>
            {(g) => (
              <section class="cmenu-sec" data-testid={`censor-${g.col}`}>
                <div class="cmenu-sec-head">
                  <span class="cmenu-ico"><Icon name={g.icon} /></span>
                  <span class="cmenu-title">{g.label}</span>
                  <button type="button" class="btn sm" classList={{ primary: !groupFull(b(), g) }} data-testid={`censor-${g.col}-all`}
                    onClick={() => p.onEdit((d) => setGroup(d, g, !groupFull(b(), g)))}>{groupFull(b(), g) ? "Show" : "Censor all"}</button>
                </div>
                <div class="cmenu-parts">
                  <For each={g.parts}>
                    {([part, label]) => (
                      <button type="button" class="chip" classList={{ on: partOn(b(), g.col, part) }} role="switch"
                        aria-checked={partOn(b(), g.col, part) ? "true" : "false"} data-testid={`censor-${g.col}-${part}`}
                        onClick={() => p.onEdit((d) => setPart(d, g.col, part, !partOn(b(), g.col, part)))}>
                        <span class="chip-box" aria-hidden="true" />{label}
                      </button>
                    )}
                  </For>
                </div>
              </section>
            )}
          </For>
          <p class="cmenu-foot">Style, hover reveal and typing: Settings › Censor.</p>
        </div>
  );
}

// The floating menu page (shell at #censor-menu, in its own view over the chat). Reads and saves settings itself.
export function CensorPopup() {
  const [s, setS] = createSignal(null);
  api.getSettings().then(setS);
  const un = on("settings", setS);
  onCleanup(() => un.then((f) => f()));
  const close = () => api.setSide(false);
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  onCleanup(() => document.removeEventListener("keydown", onKey));
  const edit = async (fn) => {
    const d = structuredClone(s());
    fn(d.blur);
    d.blur.enabled = d.blur.list && d.blur.chat;
    setS(await api.setSettings(d));
  };
  let box;
  // Tell main our height so the view hugs the panel (no dead transparent area catching clicks).
  createEffect(() => { if (s() && box) queueMicrotask(() => api.setSide(true, { height: Math.ceil(box.getBoundingClientRect().height) + 24 })); });
  return <Show when={s()}><div ref={box} class="cmenu-float"><CensorPanel blur={s().blur} onEdit={edit} /></div></Show>;
}
