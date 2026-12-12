import { Show } from "solid-js";
import { Icon } from "./TopBar.jsx";

// Full-width ribbon under the top bar while a newer release is out. Update now downloads and installs in the app
// (upd.auto), or opens the release page where this build can't update itself.
export default function UpdateRibbon(p) {
  const ph = () => p.phase?.phase;
  const busy = () => ph() === "downloading" || ph() === "installing";
  const msg = () =>
    ph() === "downloading" ? `Downloading Machat ${p.upd.latest}… ${p.phase.percent ?? 0}%`
      : ph() === "installing" ? `Installing Machat ${p.upd.latest}. Machat restarts by itself.`
      : ph() === "error" ? `Update failed: ${p.phase.error}`
      : `Machat ${p.upd.latest} is available. You have ${p.upd.current}.`;
  return (
    <div class="ribbon" classList={{ bad: ph() === "error" }} role="status" aria-live="polite" data-testid="update-ribbon">
      <Icon name="up" />
      <span class="ribbon-msg">{msg()}</span>
      <Show when={ph() === "downloading"}>
        <span class="ribbon-bar" aria-hidden="true"><i style={{ width: `${p.phase.percent ?? 0}%` }} /></span>
      </Show>
      <div class="ribbon-actions">
        <Show when={!busy()}>
          <button type="button" class="btn primary sm" data-testid="update-get" onClick={p.onGet}>
            {ph() === "error" ? "Try again" : p.upd.auto ? "Update now" : "Download"}
          </button>
          <button type="button" class="btn sm" data-testid="update-later" onClick={p.onLater}>Later</button>
        </Show>
      </div>
    </div>
  );
}
