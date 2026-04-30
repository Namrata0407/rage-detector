import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';

const TICK_MS = 30 * 60 * 1000;
const NIGHT_START_HOUR = 0;
const NIGHT_END_HOUR = 6;

export function registerLateNight(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const fire = () => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableLateNight', true)) {
      return;
    }
    const hour = new Date().getHours();
    if (hour >= NIGHT_START_HOUR && hour < NIGHT_END_HOUR) {
      mood.trigger({
        category: 'lateNight',
        reason: `it's ${hour}:00`,
      });
    }
  };

  const interval = setInterval(fire, TICK_MS);
  context.subscriptions.push({ dispose: () => clearInterval(interval) });
}
