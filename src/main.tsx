// Imported first so the beforeinstallprompt listener is registered before the event can fire.
import { isStandalone } from "./lib/install";
import "@fontsource-variable/inter";
// Inter has no Georgian letters; the browser only downloads this font's Georgian subset when Georgian text is shown.
import "@fontsource-variable/noto-sans-georgian";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// Installed apps get storage protection silently in most browsers; ask once so data isn't evicted.
if (isStandalone()) {
  void navigator.storage?.persist?.().catch(() => false);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
