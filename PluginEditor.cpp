#include "PluginProcessor.h"
#include "PluginEditor.h"
#include <BinaryData.h>
#include <cstdio>
#include <cstring>
#include <vector>

namespace
{
const juce::String localDevServerAddress { "http://127.0.0.1:3000/" };

juce::WebBrowserComponent::Resource makeResource (const char* data, int size, const char* mimeType)
{
    std::vector<std::byte> bytes (static_cast<size_t> (size));
    std::memcpy (bytes.data(), data, bytes.size());
    return { std::move (bytes), juce::String { mimeType } };
}
} // namespace

//==============================================================================
bool AudioPluginAudioProcessorEditor::SinglePageBrowser::pageAboutToLoad (const juce::String& newURL)
{
    return newURL == localDevServerAddress
        || newURL.startsWith (localDevServerAddress)
        || newURL == getResourceProviderRoot();
}

std::optional<juce::WebBrowserComponent::Resource> AudioPluginAudioProcessorEditor::getResource (const juce::String& url)
{
    const auto path = (url == "/" || url.isEmpty())
                        ? juce::String { "index.html" }
                        : url.fromFirstOccurrenceOf ("/", false, false);

    if (path == "index.html")
        return makeResource (BinaryData::index_html, BinaryData::index_htmlSize, "text/html");

    if (path == "index.js")
        return makeResource (BinaryData::index_js, BinaryData::index_jsSize, "text/javascript");

    if (path == "index.css")
        return makeResource (BinaryData::index_css, BinaryData::index_cssSize, "text/css");

    return std::nullopt;
}

//==============================================================================
AudioPluginAudioProcessorEditor::AudioPluginAudioProcessorEditor (AudioPluginAudioProcessor& p)
    : AudioProcessorEditor (&p),
      processorRef (p),
      webComponent (juce::WebBrowserComponent::Options{}
                        .withBackend (juce::WebBrowserComponent::Options::Backend::defaultBackend)
                        .withNativeIntegrationEnabled()
                        .withOptionsFrom (gainRelay)
                        .withOptionsFrom (bypassRelay)
                        .withOptionsFrom (controlParameterIndexReceiver)
                        .withResourceProvider ([] (const auto& url) { return getResource (url); },
                                               juce::URL { localDevServerAddress }.getOrigin())),
      gainAttachment (*processorRef.apvts.getParameter (AudioPluginAudioProcessor::gainParamId),
                      gainRelay,
                      nullptr),
      bypassAttachment (*processorRef.apvts.getParameter (AudioPluginAudioProcessor::bypassParamId),
                        bypassRelay,
                        nullptr)
{
    addAndMakeVisible (webComponent);

   #if EMPTY_PLUGIN_USE_DEV_SERVER
    webComponent.goToURL (localDevServerAddress);
   #else
    webComponent.goToURL (juce::WebBrowserComponent::getResourceProviderRoot());
   #endif

    setSize (480, 360);

    if (juce::JUCEApplicationBase::isStandaloneApp()
        && juce::SystemStats::getEnvironmentVariable ("EMPTY_PLUGIN_SNAPSHOT", {}).isNotEmpty())
    {
        juce::MessageManager::callAsync ([editor = juce::Component::SafePointer<AudioPluginAudioProcessorEditor> (this)]
        {
            if (editor == nullptr)
                return;

            const juce::File output ("/Users/cj/juce-bussiness/EmptyPlugin/screenshots/empty-plugin.png");
            const auto image = editor->createComponentSnapshot (editor->getLocalBounds());
            juce::MemoryOutputStream png;
            const bool saved = output.getParentDirectory().createDirectory().wasOk()
                               && juce::PNGImageFormat().writeImageToStream (image, png)
                               && output.replaceWithData (png.getData(), png.getDataSize());

            if (! saved)
            {
                std::fprintf (stderr, "Failed to save editor snapshot: %s\n", output.getFullPathName().toRawUTF8());
                juce::JUCEApplicationBase::getInstance()->setApplicationReturnValue (1);
            }

            juce::JUCEApplicationBase::quit();
        });
    }
}

AudioPluginAudioProcessorEditor::~AudioPluginAudioProcessorEditor()
{
}

//==============================================================================
void AudioPluginAudioProcessorEditor::paint (juce::Graphics& g)
{
    g.fillAll (juce::Colour (0xff111318));
}

void AudioPluginAudioProcessorEditor::resized()
{
    webComponent.setBounds (getLocalBounds());
}

int AudioPluginAudioProcessorEditor::getControlParameterIndex (juce::Component&)
{
    return controlParameterIndexReceiver.getControlParameterIndex();
}
