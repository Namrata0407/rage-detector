import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

export function registerBackspaceDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const timestamps: number[] = [];
  const throttle = new Throttle(15000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableBackspaceStorm', true)) {
      return;
    }
    const scheme = event.document.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }

    const now = Date.now();
    const windowMs = cfg.get<number>('backspaceWindowMs', 5000);
    const threshold = cfg.get<number>('backspaceThreshold', 10);

    for (const change of event.contentChanges) {
      const isDeletion = change.text.length === 0 && change.rangeLength > 0;
      if (isDeletion) {
        timestamps.push(now);
      }
    }

    while (timestamps.length > 0 && now - timestamps[0] > windowMs) {
      timestamps.shift();
    }

    if (timestamps.length >= threshold && throttle.tryFire(now)) {
      mood.trigger({
        category: 'backspace',
        reason: `${timestamps.length} backspaces in ${windowMs}ms`,
      });
      timestamps.length = 0;
    }
  });

  context.subscriptions.push(sub);
}
