# Empty Plugin

Step 1 of an audio plugin project: an empty **Audio Unit (AU)** effect for Logic Pro, plus a Standalone app.

- The plugin window (400 x 300) is blank: it is filled with one background colour.
- Audio passes through unchanged.
- Formats: AU and Standalone.

![Empty Plugin window](screenshots/empty-plugin-window.png)

## Requirements

- macOS with Xcode (and the Xcode command line tools)
- CMake 3.22 or newer
- Internet access on the first configure: CMake downloads JUCE 9.0.7 from https://github.com/juce-framework/JUCE

## Build on macOS

    cmake -B build -G Xcode
    cmake --build build --config Release

Results:

- AU: build/EmptyPlugin_artefacts/Release/AU/Empty Plugin.component
- Standalone: build/EmptyPlugin_artefacts/Release/Standalone/Empty Plugin.app

The build does not install the AU automatically. To test it in Logic Pro, copy the .component file to ~/Library/Audio/Plug-Ins/Components/.

## Workflow

Each later requirement will be added as a pull request, so it can be reviewed before merging.
