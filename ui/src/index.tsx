import React from "react";
import ReactDOM from "react-dom/client";
import * as Juce from "@juce-framework/webview";
import App from "./App";
import { CONTROL_PARAM_INDEX_ATTR } from "./hooks/useJuceParam";
import "./index.css";

const controlParameterIndexUpdater = new Juce.ControlParameterIndexUpdater(
  CONTROL_PARAM_INDEX_ATTR,
);

document.addEventListener("mousemove", (event) => {
  controlParameterIndexUpdater.handleMouseMove(event);
});

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
