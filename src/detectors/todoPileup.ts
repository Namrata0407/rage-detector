import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';

const THRESHOLD = 10;
const TODO_REGEX = /\b(TODO|FIXME|XXX|HACK)\b/g;
const NOTIFY_COOLDOWN_MS = 60 * 60 * 1000;
const SCAN_DEBOUNCE_MS = 3000;

export function registerTodoPileupDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const lastNotified = new Map<string, number>();
  const debounceTimers = new Map<string, NodeJS.Timeout>();

  const scan = (doc: vscode.TextDocument) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableTodoPileup', true)) {
      return;
    }
    const scheme = doc.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }

    const text = doc.getText();
    TODO_REGEX.lastIndex = 0;
    let count = 0;
    while (TODO_REGEX.exec(text) !== null) {
      count++;
      if (count > THRESHOLD * 5) {
        break;
      }
    }

    if (count < THRESHOLD) {
      return;
    }
    const key = doc.uri.toString();
    const last = lastNotified.get(key) ?? 0;
    if (Date.now() - last < NOTIFY_COOLDOWN_MS) {
      return;
    }
    lastNotified.set(key, Date.now());
    mood.trigger({
      category: 'todo',
      reason: `${count} TODO/FIXME markers in ${doc.fileName.split(/[\\/]/).pop()}`,
    });
  };

  const scheduleScan = (doc: vscode.TextDocument) => {
    const key = doc.uri.toString();
    const existing = debounceTimers.get(key);
    if (existing) {
      clearTimeout(existing);
    }
    const timer = setTimeout(() => {
      debounceTimers.delete(key);
      scan(doc);
    }, SCAN_DEBOUNCE_MS);
    debounceTimers.set(key, timer);
  };

  const sub1 = vscode.workspace.onDidChangeTextDocument((e) =>
    scheduleScan(e.document)
  );
  const sub2 = vscode.workspace.onDidOpenTextDocument((doc) => scan(doc));

  context.subscriptions.push(sub1, sub2, {
    dispose: () => {
      for (const t of debounceTimers.values()) {
        clearTimeout(t);
      }
      debounceTimers.clear();
    },
  });
}
