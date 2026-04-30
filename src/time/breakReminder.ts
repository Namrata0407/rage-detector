import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { AchievementManager } from '../achievements/achievementManager';

const IDLE_MS = 5 * 60 * 1000;
const SESSION_LIMIT_MS = 2 * 60 * 60 * 1000;
const TICK_MS = 60 * 1000;

export function registerBreakReminder(
  context: vscode.ExtensionContext,
  mood: MoodManager,
  achievements: AchievementManager
): { recordActivity: () => void } {
  let sessionStart = 0;
  let lastActivity = 0;
  let notifiedThisSession = false;

  const recordActivity = () => {
    const now = Date.now();
    achievements.recordActivity();

    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableBreakReminder', true)) {
      lastActivity = now;
      return;
    }
    if (sessionStart === 0 || now - lastActivity > IDLE_MS) {
      sessionStart = now;
      notifiedThisSession = false;
    }
    lastActivity = now;
  };

  const sub1 = vscode.workspace.onDidChangeTextDocument(() => recordActivity());
  const sub2 = vscode.window.onDidChangeTextEditorSelection(() =>
    recordActivity()
  );

  const interval = setInterval(() => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableBreakReminder', true)) {
      return;
    }
    if (sessionStart === 0 || notifiedThisSession) {
      return;
    }
    const now = Date.now();
    if (now - lastActivity > IDLE_MS) {
      return;
    }
    if (now - sessionStart >= SESSION_LIMIT_MS) {
      notifiedThisSession = true;
      mood.trigger({
        category: 'breakReminder',
        reason: `${Math.round((now - sessionStart) / 60000)} min continuous coding`,
      });
    }
  }, TICK_MS);

  context.subscriptions.push(sub1, sub2, {
    dispose: () => clearInterval(interval),
  });

  return { recordActivity };
}
