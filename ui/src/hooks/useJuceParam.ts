import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Juce from "@juce-framework/webview";

export const CONTROL_PARAM_INDEX_ATTR = "controlparameterindex";

export interface SliderFallback {
  name: string;
  label: string;
  start: number;
  end: number;
  defaultValue: number;
  interval: number;
}

function clampNormalised(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function snapNormalised(
  value: number,
  start: number,
  end: number,
  interval: number,
): number {
  const clamped = clampNormalised(value);
  const span = end - start;
  if (span === 0 || interval <= 0) {
    return clamped;
  }
  const scaled = start + clamped * span;
  const snapped = Math.round(scaled / interval) * interval;
  return clampNormalised((snapped - start) / span);
}

export function isJuceHost(): boolean {
  const sliders = window.__JUCE__?.initialisationData?.__juce__sliders ?? [];
  const toggles = window.__JUCE__?.initialisationData?.__juce__toggles ?? [];
  const fns = window.__JUCE__?.initialisationData?.__juce__functions ?? [];
  return sliders.length > 0 || toggles.length > 0 || fns.length > 0;
}

export function useJuceSlider(identifier: string, fallback: SliderFallback) {
  const sliderState = useMemo(
    () => Juce.getSliderState(identifier),
    [identifier],
  );

  const connected = useMemo(
    () =>
      (window.__JUCE__?.initialisationData?.__juce__sliders ?? []).includes(
        identifier,
      ),
    [identifier],
  );

  const [normalised, setNormalised] = useState<number>(() => {
    if (connected) {
      return sliderState.getNormalisedValue();
    }
    const span = fallback.end - fallback.start;
    return span === 0 ? 0 : (fallback.defaultValue - fallback.start) / span;
  });

  const [properties, setProperties] = useState(() => ({
    start: connected ? sliderState.properties.start : fallback.start,
    end: connected ? sliderState.properties.end : fallback.end,
    interval:
      connected && sliderState.properties.interval > 0
        ? sliderState.properties.interval
        : fallback.interval,
    label: connected ? sliderState.properties.label : fallback.label,
    name: connected ? sliderState.properties.name || fallback.name : fallback.name,
    parameterIndex: connected ? sliderState.properties.parameterIndex : -1,
  }));
  const pointerGestureActive = useRef(false);

  useEffect(() => {
    if (!connected) return;

    const valueId = sliderState.valueChangedEvent.addListener(() => {
      setNormalised(sliderState.getNormalisedValue());
    });
    const propsId = sliderState.propertiesChangedEvent.addListener(() => {
      setProperties({
        start: sliderState.properties.start,
        end: sliderState.properties.end,
        interval:
          sliderState.properties.interval > 0
            ? sliderState.properties.interval
            : fallback.interval,
        label: sliderState.properties.label,
        name: sliderState.properties.name || fallback.name,
        parameterIndex: sliderState.properties.parameterIndex,
      });
    });

    return () => {
      sliderState.valueChangedEvent.removeListener(valueId);
      sliderState.propertiesChangedEvent.removeListener(propsId);
    };
  }, [connected, sliderState, fallback.name, fallback.interval]);

  const scaledValue = connected
    ? sliderState.getScaledValue()
    : properties.start + normalised * (properties.end - properties.start);

  const setValue = useCallback(
    (nextNormalised: number) => {
      const snapped = snapNormalised(
        nextNormalised,
        properties.start,
        properties.end,
        properties.interval,
      );
      setNormalised(snapped);
      if (!connected) {
        return;
      }

      // Keyboard and other non-pointer edits still need a complete host gesture.
      const closeGesture = !pointerGestureActive.current;
      if (closeGesture) {
        sliderState.sliderDragStarted();
      }
      sliderState.setNormalisedValue(snapped);
      if (closeGesture) {
        sliderState.sliderDragEnded();
      }
    },
    [connected, sliderState, properties.start, properties.end, properties.interval],
  );

  const dragStarted = useCallback(() => {
    pointerGestureActive.current = true;
    if (connected) sliderState.sliderDragStarted();
  }, [connected, sliderState]);

  const dragEnded = useCallback(() => {
    if (!pointerGestureActive.current) {
      return;
    }
    pointerGestureActive.current = false;
    if (connected) sliderState.sliderDragEnded();
  }, [connected, sliderState]);

  const reset = useCallback(() => {
    const span = properties.end - properties.start;
    const defaultNorm = span === 0 ? 0 : (fallback.defaultValue - properties.start) / span;
    setValue(defaultNorm);
  }, [properties.start, properties.end, fallback.defaultValue, setValue]);

  return {
    connected,
    normalised,
    scaledValue,
    properties,
    setValue,
    dragStarted,
    dragEnded,
    reset,
  };
}

export function useJuceToggle(identifier: string, fallbackName: string) {
  const toggleState = useMemo(
    () => Juce.getToggleState(identifier),
    [identifier],
  );

  const connected = useMemo(
    () =>
      (window.__JUCE__?.initialisationData?.__juce__toggles ?? []).includes(
        identifier,
      ),
    [identifier],
  );

  const [value, setValueState] = useState<boolean>(() =>
    connected ? toggleState.getValue() : false,
  );
  const [parameterIndex, setParameterIndex] = useState<number>(() =>
    connected ? toggleState.properties.parameterIndex : -1,
  );
  const [name, setName] = useState<string>(() =>
    connected ? toggleState.properties.name || fallbackName : fallbackName,
  );

  useEffect(() => {
    if (!connected) return;

    const valueId = toggleState.valueChangedEvent.addListener(() => {
      setValueState(toggleState.getValue());
    });
    const propsId = toggleState.propertiesChangedEvent.addListener(() => {
      setParameterIndex(toggleState.properties.parameterIndex);
      setName(toggleState.properties.name || fallbackName);
    });

    return () => {
      toggleState.valueChangedEvent.removeListener(valueId);
      toggleState.propertiesChangedEvent.removeListener(propsId);
    };
  }, [connected, toggleState, fallbackName]);

  const setValue = useCallback(
    (next: boolean) => {
      setValueState(next);
      if (connected) {
        toggleState.setValue(next);
      }
    },
    [connected, toggleState],
  );

  return { connected, value, setValue, parameterIndex, name };
}
