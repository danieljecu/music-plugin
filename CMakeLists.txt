# Empty Plugin: gain-slider Audio Unit with a React/TypeScript WebView UI.

cmake_minimum_required(VERSION 3.22)

project(EMPTY_PLUGIN VERSION 0.1.0)

# JUCE 9.0.7 is downloaded automatically by CMake (FetchContent) on the first configure,
# so a fresh clone builds without a separate JUCE folder next to this project.
include(FetchContent)
FetchContent_Declare(JUCE
    GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
    GIT_TAG        9.0.7
    GIT_SHALLOW    TRUE)
FetchContent_MakeAvailable(JUCE)

option(EMPTY_PLUGIN_USE_DEV_SERVER "Load WebView UI from http://127.0.0.1:3000/ for live UI iteration" OFF)

find_program(NPM_EXECUTABLE
    NAMES npm
    HINTS /opt/homebrew/bin /usr/local/bin)
if(NOT NPM_EXECUTABLE)
    message(FATAL_ERROR
        "npm was not found. Install Node.js (which includes npm) to build the WebView UI.")
endif()

set(JUCE_WEBVIEW_PACKAGE_DIR
    "${juce_SOURCE_DIR}/modules/juce_gui_extra/native/typescript/webview-interop")
set(WEB_UI_DIR "${CMAKE_CURRENT_SOURCE_DIR}/ui")
set(WEB_UI_DIST_DIR "${WEB_UI_DIR}/dist")
set(WEB_UI_BUILD_SCRIPT "${CMAKE_CURRENT_SOURCE_DIR}/cmake/BuildWebUI.cmake")

# juce_add_binary_data records these paths at configure time, so produce the bundle now.
# A fresh clone does not need a committed ui/dist folder.
execute_process(
    COMMAND "${CMAKE_COMMAND}"
        "-DWEB_UI_DIR=${WEB_UI_DIR}"
        "-DJUCE_WEBVIEW_PACKAGE_DIR=${JUCE_WEBVIEW_PACKAGE_DIR}"
        "-DNPM_EXECUTABLE=${NPM_EXECUTABLE}"
        -P "${WEB_UI_BUILD_SCRIPT}"
    RESULT_VARIABLE web_ui_configure_result)
if(NOT web_ui_configure_result EQUAL 0)
    message(FATAL_ERROR "Failed to build the WebView UI. See the npm output above.")
endif()

set(WEB_UI_SOURCES
    "${WEB_UI_DIR}/src/index.tsx"
    "${WEB_UI_DIR}/src/App.tsx"
    "${WEB_UI_DIR}/src/index.css"
    "${WEB_UI_DIR}/src/hooks/useJuceParam.ts"
    "${WEB_UI_DIR}/public/index.html"
    "${WEB_UI_DIR}/package.json"
    "${WEB_UI_DIR}/package-lock.json"
    "${WEB_UI_DIR}/build.mjs"
    "${WEB_UI_DIR}/tsconfig.json"
    "${WEB_UI_BUILD_SCRIPT}")

add_custom_target(EmptyPluginWebUI
    COMMAND "${CMAKE_COMMAND}"
        "-DWEB_UI_DIR=${WEB_UI_DIR}"
        "-DJUCE_WEBVIEW_PACKAGE_DIR=${JUCE_WEBVIEW_PACKAGE_DIR}"
        "-DNPM_EXECUTABLE=${NPM_EXECUTABLE}"
        -P "${WEB_UI_BUILD_SCRIPT}"
    BYPRODUCTS
        "${WEB_UI_DIST_DIR}/index.html"
        "${WEB_UI_DIST_DIR}/index.js"
        "${WEB_UI_DIST_DIR}/index.css"
    SOURCES ${WEB_UI_SOURCES}
    COMMENT "Building React/TypeScript WebView UI"
    VERBATIM)

juce_add_binary_data(WebUIData
    SOURCES
        "${WEB_UI_DIST_DIR}/index.html"
        "${WEB_UI_DIST_DIR}/index.js"
        "${WEB_UI_DIST_DIR}/index.css")

add_dependencies(WebUIData EmptyPluginWebUI)

juce_add_plugin(EmptyPlugin
    PLUGIN_MANUFACTURER_CODE Juce               # A four-character manufacturer id with at least one upper-case character
    PLUGIN_CODE Emp1                            # A unique four-character plugin id with exactly one upper-case character
                                                # GarageBand 10.3 requires the first letter to be upper-case, and the remaining letters to be lower-case
    FORMATS AU Standalone                       # Other valid formats: AAX Unity VST AU AUv3 VST3 Standalone
    PRODUCT_NAME "Empty Plugin"
    NEEDS_WEB_BROWSER TRUE                      # Required for TypeScript/React WebView UI
    NEEDS_CURL FALSE)

target_sources(EmptyPlugin
    PRIVATE
        PluginEditor.cpp
        PluginProcessor.cpp)

target_compile_definitions(EmptyPlugin
    PUBLIC
        JUCE_WEB_BROWSER=1
        JUCE_USE_CURL=0
        JUCE_VST3_CAN_REPLACE_VST2=0
        EMPTY_PLUGIN_USE_DEV_SERVER=$<BOOL:${EMPTY_PLUGIN_USE_DEV_SERVER}>)

target_link_libraries(EmptyPlugin
    PRIVATE
        WebUIData
        juce::juce_audio_utils
        juce::juce_gui_extra
    PUBLIC
        juce::juce_recommended_config_flags
        juce::juce_recommended_lto_flags
        juce::juce_recommended_warning_flags)
