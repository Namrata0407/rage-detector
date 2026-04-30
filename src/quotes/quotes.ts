export type QuoteCategory =
  | 'backspace'
  | 'speed'
  | 'save'
  | 'undo'
  | 'paste'
  | 'repeatedChars'
  | 'allCaps'
  | 'longLine'
  | 'cursorJump'
  | 'consoleLog'
  | 'curse'
  | 'todo'
  | 'repeatedError'
  | 'lateNight'
  | 'friday'
  | 'breakReminder'
  | 'generic';

const QUOTES: Record<QuoteCategory, string[]> = {
  backspace: [
    'Bhai pani pi le 😅 Itne backspaces?',
    'Chill kar, sab theek hoga 🙏',
    'Backspace ki bhi ek limit hoti hai 🛑',
    'Take a deep breath, friend 🌬️',
    'It\'s just code, not your ex 💔',
    'Rage commit detected — touch grass 🌱',
  ],
  speed: [
    'Whoa, slow down speed-typer 🏎️',
    'Your fingers are rage-quitting on the keyboard 💨',
    'Easy tiger 🐯 Quality over speed.',
    'Hackerman energy detected 👾 — but breathe.',
    'Are you typing or summoning a demon? 🔥',
  ],
  save: [
    'Bhai Ctrl+S ek baar bhi kaafi hai 💾',
    'The file IS saved. I promise. 🤞',
    'Save spam detected — autosave is your friend 😌',
    'Calm down, the disk is fine 💽',
    'Stop pressing save, start pressing pause ⏸️',
  ],
  undo: [
    'Undo undo undo... maybe just walk away? 🚶',
    'Time travel won\'t fix this one 🕰️',
    'Ctrl+Z is not a personality 😅',
    'You are stuck in a do-undo loop. Break free. 🔄',
    'Maybe the bug is in your head, not the code 🧠',
  ],
  paste: [
    'Stack Overflow is calling — answer with caution ☎️',
    'Paste paste paste... do you even know what that does? 🤔',
    'Read it before you paste it, please 🙏',
    'Copy-paste rage detected. Slow down. 📋',
    'Author of that snippet doesn\'t know your codebase 😉',
  ],
  repeatedChars: [
    'aaaaaaaaaa I can hear you screaming 😱',
    'Keyboard mash detected — step away. 🎹',
    'Your keyboard didn\'t do anything wrong 😢',
    'The "a" key has feelings too 💔',
    'Rage typing won\'t fix the bug 🐛',
  ],
  allCaps: [
    'WHY ARE WE SHOUTING? 🗣️',
    'CAPS LOCK = FEELINGS LOCK 🔒',
    'Lowercase your rage, please 🤫',
    'INDOOR VOICE, INDOOR VOICE 🤐',
    'The compiler can\'t hear you yelling 🤖',
  ],
  longLine: [
    'That line is longer than my attention span 🧵',
    'Press Enter occasionally — it\'s free 🆓',
    'Newlines: an underrated feature ✂️',
    'Even Tolstoy used line breaks 📖',
    'Line is doing too much. Like you. 💆',
  ],
  cursorJump: [
    'Cursor doing parkour 🤸‍♂️',
    'Stay focused, one place at a time 🎯',
    'Your cursor is having a panic attack 😰',
    'Maybe close that 14th tab? 🗂️',
    'ADHD-mode activated 🧩',
  ],
  consoleLog: [
    'Debugging hard, eh? 🔍',
    'console.log("HELP") 😩',
    'Maybe try the actual debugger? 🐞',
    'console.log("why") detected — empathy ✨',
    'You are a console detective now 🕵️',
  ],
  curse: [
    'I see those words. The code feels them too 😢',
    'Even comments deserve kindness 💖',
    'git blame will remember this 📜',
    'Take the swear out, take a walk 🚶',
    'Future-you will thank present-you for cleaner comments 🙏',
  ],
  todo: [
    'Lot on your plate, huh? 🍽️',
    'TODOs are multiplying — feed them or fight them 📝',
    'Maybe pick one TODO and crush it 💪',
    'Your TODO list has its own TODO list 🗒️',
    'Do one. Just one. Today. 🌟',
  ],
  repeatedError: [
    'This error again? You got this! 💪',
    'The error is laughing at us. Let\'s laugh back 😂',
    'Same error 3 times — try a different angle 🔄',
    'Maybe Google it differently this time 🔍',
    'Rubber duck time 🦆',
  ],
  lateNight: [
    'It\'s late. The bug will still be there tomorrow 🌙',
    'Sleep is a feature, not a bug 😴',
    'Future-you is begging you to log off 🛌',
    'Stack traces in dreams aren\'t productive 💤',
    'Even commits need a bedtime 🌌',
  ],
  friday: [
    'Go home, it\'s the weekend! 🎉',
    'Friday night belongs to you, not the IDE 🍻',
    'Logs off, life on 🌅',
    'Touch grass — it\'s Friday! 🌱',
    'Beer > bug fixes 🍺',
  ],
  breakReminder: [
    '2 hours straight — your eyes need a break 👀',
    'Stand up, stretch, hydrate 💧',
    'Pomodoro who? Take a real break 🍅',
    'Step away. The code will wait. ⏸️',
    'Walk. Water. Window. 🪟',
  ],
  generic: [
    'Take a deep breath, friend 🌬️',
    'You got this 💪',
    'Bhai sab theek hoga 🙏',
    'Coffee break? ☕',
    'Step away for a minute 🚪',
  ],
};

export function pickQuote(category: QuoteCategory): string {
  const list = QUOTES[category] ?? QUOTES.generic;
  return list[Math.floor(Math.random() * list.length)];
}
