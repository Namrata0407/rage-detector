# Changelog

All notable changes to the Rage Detector extension are documented here.

## [0.1.0]

### Added — Coding behavior detectors
- Save spam (`Ctrl+S` 5+ times in 10s)
- Undo/Redo spam (8+ undo/redo events in 5s, detected via `TextDocumentChangeReason`)
- Paste spam (5+ paste-like inserts in 10s — heuristic: insertion ≥10 chars or contains a newline)
- Repeated characters (runs of 6+ same character, both within a single insertion and across keystrokes)
- ALL CAPS typing (line containing a run of 10+ uppercase letters)
- Long lines (>200 char line — gentle one-per-minute nudge)
- Erratic cursor jumping (10+ jumps of ≥5 lines within 5s)

### Added — Time-based detectors
- Break reminder (2 hours of continuous activity, idle reset = 5 min)
- Late-night coding (every 30 min between midnight and 6 AM)
- Friday evening (once per Friday after 6 PM, persisted by date in `globalState`)

### Added — Code-quality / frustration detectors
- Debugging rage (5+ `console.log/error/warn/info/debug` or Python `print()` calls in 10 min)
- Curse words in comments (`fuck`, `shit`, `wtf`, `damn`, `crap`, `bullshit`, `asshole`, etc.)
- TODO pileup (10+ `TODO`/`FIXME`/`HACK`/`XXX` markers in a single file, debounced scan)
- Repeated error (same diagnostic message 3+ times in 5 min, via `vscode.languages.onDidChangeDiagnostics`)

### Added — Mood system
- Four-state machine: Calm 😌 → Annoyed 😤 → Raging 🤬 → Meltdown 💀
- Mood derived from triggers in the rolling 10-minute window; decays automatically every 30s
- Status bar item shows current mood; warning/error background when escalated
- Chime plays on first escalation into Raging or Meltdown

### Added — Achievements
- 🏆 Zen Master, Survivor, Night Owl, Weekend Warrior, Console Detective
- Persisted in VS Code `globalState`
- New commands: Show Achievements, Reset All Achievements

### Added — Quotes
- Per-category quote pools (backspace, speed, save, undo, paste, repeatedChars, allCaps, longLine, cursorJump, consoleLog, curse, todo, repeatedError, lateNight, friday, breakReminder, generic)
- ≥5 quotes per category, mix of Hinglish + English

### Added — Settings (all toggleable)
- `rageDetector.enableBackspaceStorm`, `enableSpeedTyping`, `enableSaveSpam`, `enableUndoSpam`, `enablePasteSpam`, `enableRepeatedChars`, `enableAllCaps`, `enableLongLines`, `enableCursorJumping`
- `rageDetector.enableBreakReminder`, `enableLateNight`, `enableFridayEvening`
- `rageDetector.enableConsoleLogRage`, `enableCurseComments`, `enableTodoPileup`, `enableRepeatedError`
- `rageDetector.enableMoodSystem`, `enableAchievements`

### Added — Commands
- `Rage Detector: Show Mood Stats`
- `Rage Detector: Show Achievements`
- `Rage Detector: Reset All Achievements`

### Changed
- `src/extension.ts` split into modular files under `detectors/`, `time/`, `mood/`, `achievements/`, `quotes/`, `utils/`
- Status bar item is now a 4-state mood indicator (was binary calm/rage)
- All notifications routed through a single `MoodManager.trigger()` with a global 8s cooldown and per-detector throttles
- "Mute 5 min" action on each notification

### Preserved
- Original backspace-storm and speed-spike detection still work exactly as before — same thresholds, same window, same defaults

## [0.0.1]

- Initial release: backspace storm + typing-speed spike detection, status bar mood, chime, configurable thresholds.
