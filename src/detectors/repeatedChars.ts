import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

const RUN_LENGTH = 6;
const TAIL_BUFFER = 12;

export function registerRepeatedCharsDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  let tail = '';
  const throttle = new Throttle(15_000);
  const runRegex = new RegExp(`(.)\\1{${RUN_LENGTH - 1},}`);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableRepeatedChars', true)) {
      return;
    }
    const scheme = event.document.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }
    if (
      event.reason === vscode.TextDocumentChangeReason.Undo ||
      event.reason === vscode.TextDocumentChangeReason.Redo
    ) {
      return;
    }

    let triggerChar: string | null = null;

    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        tail = '';
        continue;
      }

      const directRun = runRegex.exec(change.text);
      if (directRun) {
        triggerChar = directRun[1];
        break;
      }

      if (change.text.length === 1) {
        const c = change.text;
        if (tail.length > 0 && tail[tail.length - 1] === c) {
          tail += c;
        } else {
          tail = c;
        }
        if (tail.length > TAIL_BUFFER) {
          tail = tail.slice(-TAIL_BUFFER);
        }
        if (tail.length >= RUN_LENGTH) {
          triggerChar = c;
          break;
        }
      } else {
        tail = '';
      }
    }

    if (triggerChar !== null && throttle.tryFire()) {
      mood.trigger({
        category: 'repeatedChars',
        reason: `run of "${triggerChar}" ≥ ${RUN_LENGTH}`,
      });
      tail = '';
    }
  });

  context.subscriptions.push(sub);
}
