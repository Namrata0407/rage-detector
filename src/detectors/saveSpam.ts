import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { SlidingWindow, Throttle } from '../utils/throttle';

const WINDOW_MS = 10_000;
const THRESHOLD = 5;

export function registerSaveSpamDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const window = new SlidingWindow(WINDOW_MS);
  const throttle = new Throttle(20_000);

  const sub = vscode.workspace.onDidSaveTextDocument(() => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableSaveSpam', true)) {
      return;
    }
    const now = Date.now();
    const count = window.push(now);
    if (count >= THRESHOLD && throttle.tryFire(now)) {
      mood.trigger({
        category: 'save',
        reason: `${count} saves in ${WINDOW_MS / 1000}s`,
      });
      window.clear();
    }
  });

  context.subscriptions.push(sub);
}
