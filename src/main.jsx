import { render } from "solid-js/web";
import "@fontsource-variable/geist";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "./style.css";
import App from "./App.jsx";
import { CensorPopup } from "./CensorMenu.jsx";
import { applyTheme } from "./theme.js";

applyTheme();
// #censor-menu: the floating censor menu, in its own transparent view over the chat (electron/main.js censorMenu).
if (location.hash === "#censor-menu") { document.documentElement.classList.add("popup"); render(() => <CensorPopup />, document.getElementById("root")); }
else render(() => <App />, document.getElementById("root"));
