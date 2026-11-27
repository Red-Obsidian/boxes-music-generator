# Boxes Music Generator — DAW Edition

A browser-based, multi-track digital audio workstation built with HTML, CSS, JavaScript, and the Web Audio API. No build step or server is required.

## Run it
Open index.html in a modern desktop browser. For best compatibility with audio file imports and module plugins, serve the folder from a local development server (for example, VS Code Live Server).

## Studio features
- Multi-track arrangement timeline with draggable clips, zoom, track naming, mute and solo
- Import multiple audio files supported by the browser's Web Audio decoder
- Audio clip selection, waveform preview, trim-in and trim-out controls, duplicate and delete
- Beat maker with kick, snare, hi-hat and clap steps
- Piano roll with a two-octave C-minor note grid
- Tempo control, transport, loop mode and playhead
- Track mixer with volume, pan, mute and solo
- Master effect rack: filter, delay and reverb
- Load compatible JavaScript ES-module audio plugins
- Five themes: Cyber Neon, Skater Park, Sunset Drive, Studio Mono and Arcade Pop
- Save/load session JSON and export a stereo WAV mix

## Browser plugin API
A plugin is a JavaScript ES module that exports a default function. It receives the AudioContext, the incoming audio node, and a parameter object. Return an AudioNode to continue the signal chain:

```js
export default function createPlugin(context, input, params) {
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = params.cutoff ?? 4000;
  input.connect(filter);
  return filter;
}
```

Only load code you trust. Plugins run as JavaScript in the page. Desktop VST/AU binaries are not supported by browser APIs.

## Project file notes
Session JSON stores arrangement and editor state. Audio files are not embedded in the project JSON, so re-import source audio after loading a session. Use WAV export to render an audio mix.

## License
MIT
