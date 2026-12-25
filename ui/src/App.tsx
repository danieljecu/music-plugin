import type { CSSProperties } from "react";
import {
  CONTROL_PARAM_INDEX_ATTR,
  isJuceHost,
  useJuceSlider,
  useJuceToggle,
} from "./hooks/useJuceParam";

export default function App() {
  const connected = isJuceHost();

  const gain = useJuceSlider("gain", {
    name: "Gain",
    label: "dB",
    start: -24,
    end: 6,
    defaultValue: 0,
    interval: 0.1,
  });

  const bypass = useJuceToggle("bypass", "Bypass");

  const formattedGain = `${gain.scaledValue >= 0 ? "+" : ""}${gain.scaledValue.toFixed(1)}`;
  const fillPercent = `${(gain.normalised * 100).toFixed(2)}%`;

  return (
    <div className="plugin-shell">
      <header className="header">
        <div className="brand">
          <h1 className="brand-title">Empty Plugin</h1>
          <span className="brand-sub">JUCE 9 + React / TypeScript</span>
        </div>
        <div className={`badge ${connected ? "connected" : ""}`}>
          <span className="badge-dot" />
          <span>{connected ? "JUCE Connected" : "Browser Preview"}</span>
        </div>
      </header>

      <main className="main-panel">
        <section className={`control-card ${bypass.value ? "bypassed" : ""}`}>
          <div
            className="gain-section"
            {...{
              [CONTROL_PARAM_INDEX_ATTR]: gain.properties.parameterIndex,
            }}
          >
            <div className="gain-header">
              <span className="control-label">{gain.properties.name}</span>
              <span className="control-value">
                {formattedGain}
                <span className="control-unit">{gain.properties.label || "dB"}</span>
              </span>
            </div>

            <input
              type="range"
              className="slider"
              aria-label="Gain"
              min={0}
              max={1}
              step={
                gain.properties.end === gain.properties.start
                  ? 1
                  : gain.properties.interval /
                    (gain.properties.end - gain.properties.start)
              }
              value={gain.normalised}
              style={{ "--fill": fillPercent } as CSSProperties}
              onPointerDown={gain.dragStarted}
              onPointerUp={gain.dragEnded}
              onPointerCancel={gain.dragEnded}
              onChange={(event) => gain.setValue(Number(event.target.value))}
              onDoubleClick={gain.reset}
            />

            <div className="scale-marks">
              <span>{gain.properties.start} dB</span>
              <span>0 dB</span>
              <span>+{gain.properties.end} dB</span>
            </div>
          </div>

          <div className="actions-row">
            <button
              type="button"
              className={`btn ${bypass.value ? "bypass-active" : ""}`}
              {...{
                [CONTROL_PARAM_INDEX_ATTR]: bypass.parameterIndex,
              }}
              onClick={() => bypass.setValue(!bypass.value)}
            >
              {bypass.value ? "Bypassed" : "Active"}
            </button>

            <button type="button" className="btn" onClick={gain.reset}>
              Reset 0 dB
            </button>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>Double-click slider to reset</span>
        <span>v0.1.0</span>
      </footer>
    </div>
  );
}
