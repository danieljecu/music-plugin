import { useCallback, useEffect, useMemo, useState } from "react";
import * as Juce from "@juce-framework/webview";

export const CONTROL_PARAM_INDEX_ATTR = "controlparameterindex";

export interface SliderFallback {
  name: string;
  label: string;
  start: number;
  end: number;
  defaultValue: number;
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
    label: connected ? sliderState.properties.label : fallback.label,
    name: connected ? sliderState.properties.name || fallback.name : fallback.name,
    parameterIndex: connected ? sliderState.properties.parameterIndex : -1,
  }));

  useEffect(() => {
    if (!connected) return;

    const valueId = sliderState.valueChangedEvent.addListener(() => {
      setNormalised(sliderState.getNormalisedValue());
    });
    const propsId = sliderState.propertiesChangedEvent.addListener(() => {
      setProperties({
        start: sliderState.properties.start,
        end: sliderState.properties.end,
        label: sliderState.properties.label,
        name: sliderState.properties.name || fallback.name,
        parameterIndex: sliderState.properties.parameterIndex,
      });
    });

    return () => {
      sliderState.valueChangedEvent.removeListener(valueId);
      sliderState.propertiesChangedEvent.removeListener(propsId);
    };
  }, [connected, sliderState, fallback.name]);

  const scaledValue = connected
    ? sliderState.getScaledValue()
    : properties.start + normalised * (properties.end - properties.start);

  const setValue = useCallback(
    (nextNormalised: number) => {
      const clamped = Math.min(1, Math.max(0, nextNormalised));
      setNormalised(clamped);
      if (connected) {
        sliderState.setNormalisedValue(clamped);
      }
    },
    [connected, sliderState],
  );

  const dragStarted = useCallback(() => {
    if (connected) sliderState.sliderDragStarted();
  }, [connected, sliderState]);

  const dragEnded = useCallback(() => {
    if (connected) sliderState.sliderDragEnded();
  }, [connected, sliderState]);

  const reset = useCallback(() => {
    const span = properties.end - properties.start;
    const defaultNorm = span === 0 ? 0 : (fallback.defaultValue - properties.start) / span;
    if (connected) sliderState.sliderDragStarted();
    setValue(defaultNorm);
    if (connected) sliderState.sliderDragEnded();
  }, [connected, sliderState, properties.start, properties.end, fallback.defaultValue, setValue]);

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
