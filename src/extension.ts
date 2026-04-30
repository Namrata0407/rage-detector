import * as vscode from 'vscode';

import { MoodManager } from './mood/moodManager';
import { AchievementManager } from './achievements/achievementManager';

import { registerBackspaceDetector } from './detectors/backspace';
import { registerSpeedTypingDetector } from './detectors/speedTyping';
import { registerSaveSpamDetector } from './detectors/saveSpam';
import { registerUndoSpamDetector } from './detectors/undoSpam';
import { registerPasteSpamDetector } from './detectors/pasteSpam';
import { registerRepeatedCharsDetector } from './detectors/repeatedChars';
import { registerAllCapsDetector } from './detectors/allCaps';
import { registerLongLinesDetector } from './detectors/longLines';
import { registerCursorJumpingDetector } from './detectors/cursorJumping';
import { registerConsoleLogRageDetector } from './detectors/consoleLogRage';
import { registerCurseCommentsDetector } from './detectors/curseComments';
import { registerTodoPileupDetector } from './detectors/todoPileup';
import { registerRepeatedErrorDetector } from './detectors/repeatedError';

import { registerBreakReminder } from './time/breakReminder';
import { registerLateNight } from './time/lateNight';
import { registerFridayEvening } from './time/fridayEvening';

let output: vscode.OutputChannel;
let mood: MoodManager;
let achievements: AchievementManager;

export function activate(context: vscode.ExtensionContext): void {
  output = vscode.window.createOutputChannel('Rage Detector');
  context.subscriptions.push(output);
  output.appendLine('Rage Detector activated 😌');

  mood = new MoodManager(context, output);
  achievements = new AchievementManager(context, mood);

  registerBackspaceDetector(context, mood);
  registerSpeedTypingDetector(context, mood);
  registerSaveSpamDetector(context, mood);
  registerUndoSpamDetector(context, mood);
  registerPasteSpamDetector(context, mood);
  registerRepeatedCharsDetector(context, mood);
  registerAllCapsDetector(context, mood);
  registerLongLinesDetector(context, mood);
  registerCursorJumpingDetector(context, mood);
  registerConsoleLogRageDetector(context, mood, achievements);
  registerCurseCommentsDetector(context, mood);
  registerTodoPileupDetector(context, mood);
  registerRepeatedErrorDetector(context, mood);

  registerBreakReminder(context, mood, achievements);
  registerLateNight(context, mood);
  registerFridayEvening(context, mood);

  context.subscriptions.push(
    vscode.commands.registerCommand('rageDetector.reset', () => {
      mood.reset();
      vscode.window.showInformationMessage(
        'Rage Detector reset — back to calm 😌'
      );
    }),
    vscode.commands.registerCommand('rageDetector.test', () => {
      mood.trigger({
        category: 'generic',
        reason: 'manual test command',
      });
    }),
    vscode.commands.registerCommand('rageDetector.showStats', () =>
      showStats()
    ),
    vscode.commands.registerCommand('rageDetector.showAchievements', () =>
      showAchievements()
    ),
    vscode.commands.registerCommand('rageDetector.resetAchievements', () =>
      resetAchievements()
    )
  );
}

export function deactivate(): void {
  // subscriptions disposed by VS Code
}

async function showStats(): Promise<void> {
  const stats = mood.getStats();
  const list = achievements.list();
  const unlocked = list.filter((a) => a.unlocked).length;

  const items: vscode.QuickPickItem[] = [
    {
      label: `Mood: ${stats.mood.toUpperCase()}`,
      description: stats.muted ? 'muted' : '',
      detail: `${stats.triggersLast10min} trigger(s) in last 10 minutes`,
    },
    {
      label: `Achievements: ${unlocked}/${list.length}`,
      detail: 'Choose to view all achievements',
    },
    ...Object.entries(stats.byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => ({
        label: `  • ${cat}`,
        description: `${count}x`,
      })),
    { label: 'Reset Mood', description: 'clears recent rage history' },
    { label: 'Show Achievements', description: 'open achievements list' },
  ];

  const choice = await vscode.window.showQuickPick(items, {
    placeHolder: 'Rage Detector — current stats',
  });
  if (!choice) {
    return;
  }
  if (choice.label === 'Reset Mood') {
    vscode.commands.executeCommand('rageDetector.reset');
  } else if (choice.label === 'Show Achievements') {
    vscode.commands.executeCommand('rageDetector.showAchievements');
  }
}

async function showAchievements(): Promise<void> {
  const list = achievements.list();
  const items: vscode.QuickPickItem[] = list.map((a) => ({
    label: `${a.unlocked ? '✅' : '🔒'} ${a.emoji} ${a.name}`,
    description: a.desc,
  }));
  await vscode.window.showQuickPick(items, {
    placeHolder: `Achievements — ${list.filter((a) => a.unlocked).length}/${list.length} unlocked`,
  });
}

async function resetAchievements(): Promise<void> {
  const choice = await vscode.window.showWarningMessage(
    'Reset all Rage Detector achievements? This cannot be undone.',
    { modal: true },
    'Reset'
  );
  if (choice === 'Reset') {
    achievements.resetAll();
    vscode.window.showInformationMessage(
      'All achievements reset. Start fresh 🌱'
    );
  }
}
