# Builds the React/TypeScript WebView UI into ui/dist.
# Invoked from CMakeLists.txt at configure time and from the EmptyPluginWebUI target.

if(NOT DEFINED WEB_UI_DIR OR NOT DEFINED JUCE_WEBVIEW_PACKAGE_DIR OR NOT DEFINED NPM_EXECUTABLE)
    message(FATAL_ERROR
        "BuildWebUI.cmake requires WEB_UI_DIR, JUCE_WEBVIEW_PACKAGE_DIR, and NPM_EXECUTABLE")
endif()

if(NOT EXISTS "${JUCE_WEBVIEW_PACKAGE_DIR}/package.json")
    message(FATAL_ERROR
        "JUCE WebView package not found at ${JUCE_WEBVIEW_PACKAGE_DIR}")
endif()

# Point the UI at the JUCE tree fetched by CMake, so a neighbouring JUCE folder is not required.
set(webview_link "${WEB_UI_DIR}/.juce-webview")
if(IS_SYMLINK "${webview_link}")
    file(REMOVE "${webview_link}")
elseif(EXISTS "${webview_link}")
    file(REMOVE_RECURSE "${webview_link}")
endif()
file(CREATE_LINK "${JUCE_WEBVIEW_PACKAGE_DIR}" "${webview_link}" SYMBOLIC COPY_ON_ERROR)

execute_process(
    COMMAND "${NPM_EXECUTABLE}" install
    WORKING_DIRECTORY "${WEB_UI_DIR}"
    RESULT_VARIABLE npm_install_result
    COMMAND_ECHO STDOUT)
if(NOT npm_install_result EQUAL 0)
    message(FATAL_ERROR "npm install failed in ${WEB_UI_DIR}")
endif()

execute_process(
    COMMAND "${NPM_EXECUTABLE}" run build
    WORKING_DIRECTORY "${WEB_UI_DIR}"
    RESULT_VARIABLE npm_build_result
    COMMAND_ECHO STDOUT)
if(NOT npm_build_result EQUAL 0)
    message(FATAL_ERROR "npm run build failed in ${WEB_UI_DIR}")
endif()

foreach(bundle_file index.html index.js index.css)
    if(NOT EXISTS "${WEB_UI_DIR}/dist/${bundle_file}")
        message(FATAL_ERROR "Web UI build did not produce ${WEB_UI_DIR}/dist/${bundle_file}")
    endif()
endforeach()
