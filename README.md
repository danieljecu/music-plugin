# Empty Plugin

Latest version: a gain-slider **Audio Unit (AU)** effect for Logic Pro, plus a Standalone app. The plugin window is still titled **Empty Plugin**.

The editor is a React/TypeScript WebView UI inside the JUCE plugin:

- Gain slider from **-24 dB** to **+6 dB**
- **Active** / bypass
- **Reset 0 dB** (double-clicking the slider also resets)

![Gain slider plugin in Logic Pro](screenshots/gain-slider-logic.jpg)

## Requirements

- macOS with Xcode (and the Xcode command line tools)
- CMake 3.22 or newer
- Node.js and npm, used to build the WebView UI
- Internet access on the first configure: CMake downloads JUCE 9.0.7 from https://github.com/juce-framework/JUCE, and npm installs the UI packages

## Build on macOS

    cmake -B build -G Xcode
    cmake --build build --config Release

The first configure builds the UI in `ui/` (`npm install` and `npm run build`) and embeds `ui/dist` in the plugin. You do not need a JUCE folder next to this repository, and you do not need to commit `ui/dist`.

Results:

- AU: build/EmptyPlugin_artefacts/Release/AU/Empty Plugin.component
- Standalone: build/EmptyPlugin_artefacts/Release/Standalone/Empty Plugin.app

The build does not install the AU automatically. To test it in Logic Pro, copy the .component file to ~/Library/Audio/Plug-Ins/Components/.

To iterate on the UI against a local dev server:

    cmake -B build -G Xcode -DEMPTY_PLUGIN_USE_DEV_SERVER=ON
    cd ui && npm run dev

## Earlier step: empty plugin

Step 1 was an empty Audio Unit plugin. The plugin window (400 x 300) was blank: it was filled with one background colour. Audio passed through unchanged. Formats: AU and Standalone.

![Empty Plugin window](screenshots/empty-plugin-window.png)

## Workflow

Each later requirement will be added as a pull request, so it can be reviewed before merging.
