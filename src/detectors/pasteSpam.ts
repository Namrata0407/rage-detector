import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { SlidingWindow, Throttle } from '../utils/throttle';

const WINDOW_MS = 10_000;
const THRESHOLD = 5;
const PASTE_MIN_LENGTH = 10;

export function registerPasteSpamDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const window = new SlidingWindow(WINDOW_MS);
  const throttle = new Throttle(20_000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enablePasteSpam', true)) {
      return;
    }
    if (
      event.reason === vscode.TextDocumentChangeReason.Undo ||
      event.reason === vscode.TextDocumentChangeReason.Redo
    ) {
      return;
    }
    const scheme = event.document.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }

    const now = Date.now();
    let pasted = false;
    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        continue;
      }
      if (
        change.text.length >= PASTE_MIN_LENGTH ||
        change.text.includes('\n')
      ) {
        pasted = true;
        break;
      }
    }
    if (!pasted) {
      return;
    }

    const count = window.push(now);
    if (count >= THRESHOLD && throttle.tryFire(now)) {
      mood.trigger({
        category: 'paste',
        reason: `${count} paste-like inserts in ${WINDOW_MS / 1000}s`,
      });
      window.clear();
    }
  });

  context.subscriptions.push(sub);
}
