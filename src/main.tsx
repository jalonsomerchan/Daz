import { createRoot } from "react-dom/client";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/900-italic.css";
import "@fontsource/press-start-2p/400.css";
import "./index.css";
import App from "./App";
import { restore } from "./store";
restore().finally(() =>
  createRoot(document.getElementById("root")!).render(<App />),
);
