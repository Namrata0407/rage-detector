import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';

const FRIDAY = 5;
const EVENING_HOUR = 18;
const TICK_MS = 5 * 60 * 1000;
const STATE_KEY = 'rageDetector.fridayEvening.lastNotifiedDate';

export function registerFridayEvening(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const check = () => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableFridayEvening', true)) {
      return;
    }
    const now = new Date();
    if (now.getDay() !== FRIDAY || now.getHours() < EVENING_HOUR) {
      return;
    }
    const dateKey = now.toISOString().slice(0, 10);
    const last = context.globalState.get<string>(STATE_KEY);
    if (last === dateKey) {
      return;
    }
    context.globalState.update(STATE_KEY, dateKey);
    mood.trigger({
      category: 'friday',
      reason: 'Friday evening',
    });
  };

  check();
  const interval = setInterval(check, TICK_MS);
  context.subscriptions.push({ dispose: () => clearInterval(interval) });
}
