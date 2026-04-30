import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { SlidingWindow, Throttle } from '../utils/throttle';

const WINDOW_MS = 5_000;
const THRESHOLD = 8;

export function registerUndoSpamDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const window = new SlidingWindow(WINDOW_MS);
  const throttle = new Throttle(15_000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableUndoSpam', true)) {
      return;
    }
    const reason = event.reason;
    if (
      reason !== vscode.TextDocumentChangeReason.Undo &&
      reason !== vscode.TextDocumentChangeReason.Redo
    ) {
      return;
    }

    const now = Date.now();
    const count = window.push(now);
    if (count >= THRESHOLD && throttle.tryFire(now)) {
      mood.trigger({
        category: 'undo',
        reason: `${count} undo/redo events in ${WINDOW_MS / 1000}s`,
      });
      window.clear();
    }
  });

  context.subscriptions.push(sub);
}
