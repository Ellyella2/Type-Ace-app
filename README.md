# Typing Club

Typing Club is a colorful, interactive touch-typing trainer that helps you type without looking at the keyboard. It includes guided lessons, a live keyboard visualizer, WPM and accuracy tracking, local progress storage, a simple chart, contextual advice, rotating encouragement, dark/light mode, and optional synthesized sound effects.

## Features

- Interactive lessons (home row, rows mixing, words, punctuation, sentences)
- Live stats: WPM, accuracy, elapsed time, streak
- Keyboard visualizer with target, active, and error states
- Progress persistence with `localStorage`
- Simple canvas chart for WPM and Accuracy over time
- Contextual advice and rotating encouragement messages
- Dark and light themes with a toggle
- Optional sound effects (click, success, error) synthesized via Web Audio API

## Getting Started

1. Clone or download this repository.
2. Open `index.html` in your browser.
3. Pick a lesson from the left and start typing in the input box.

No build step is required — it’s a static site.

## Project Structure

```
.
├─ index.html      # App layout and markup
├─ styles.css      # Colorful UI with dark/light themes
└─ script.js       # Logic: lessons, typing, keyboard, progress, chart, sounds
```

## Usage Tips

- Focus on accuracy first; speed will follow.
- Keep your eyes on the screen and let muscle memory build.
- Use the Restart button to retry a lesson.
- Use Reset Progress to clear saved history (this cannot be undone).

## Privacy

All progress is stored locally in your browser using `localStorage`. No data leaves your device.

## License

MIT



 
