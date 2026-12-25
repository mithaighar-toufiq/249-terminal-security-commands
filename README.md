# 249 Terminal Security Commands - Cybersecurity

Built by MITHAIGHAR TOUFIQ

A simulated Linux terminal that teaches defensive security commands. Nothing
typed here executes on a real system: there is no shell, no file access and no
network. Every output is fixed pretend data inside `script.js`.

## Features
- Simulated commands: help, ls (-la), pwd, cd, cat, chmod, whoami, id, ps,
  netstat/ss, ping, ssh, grep, find, history, echo, clear, plus safety
  explanations for sudo and rm (which never run).
- A pretend file system (home, documents, logs) with permissions; chmod
  actually updates the pretend permission string, and ls -la shows it.
- grep over a pretend auth.log to spot failed-login patterns.
- Command chips, Up/Down history, Tab autocomplete, validation and clear
  error messages for unknown commands, bad modes and missing files.
- 6 guided lessons that complete when you run the matching command, and a
  5-question quiz with explanations.
- Progress (lessons + quiz) persisted in localStorage, guarded with
  try/catch so it still works from file:// where storage may be blocked.
- User text is HTML-escaped before display (no markup injection).

## How to run
Open `index.html` in any browser. Works offline from file://. No build step,
no dependencies, no external assets.

## Architecture
- `index.html` - structure, inline SVG logo, terminal and side panels.
- `style.css` - dark terminal theme, responsive two-column layout.
- `script.js` - pretend file system, pure `runCommand()` engine returning
  output lines, lessons/quiz data, rendering and persistence. The engine is
  exposed as `window.TOUSI249` for testing.

## Honest limits
- This is a teaching simulation, not a terminal. Outputs are simplified and
  fixed; real Linux output varies by distribution and version.
- It cannot run commands, read your files, or contact any host.
- Educational and defensive only. In real life, only run security commands
  on systems you own or have written permission to test.
