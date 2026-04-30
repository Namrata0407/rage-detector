import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

const RUN_LENGTH = 10;
const CAPS_RUN = new RegExp(`[A-Z]{${RUN_LENGTH},}`);

export function registerAllCapsDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const throttle = new Throttle(20_000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableAllCaps', true)) {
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

    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        continue;
      }
      const lineNumber = change.range.start.line;
      let lineText: string;
      try {
        lineText = event.document.lineAt(lineNumber).text;
      } catch {
        continue;
      }

      if (CAPS_RUN.test(lineText) && throttle.tryFire()) {
        mood.trigger({
          category: 'allCaps',
          reason: `${RUN_LENGTH}+ uppercase chars on line ${lineNumber + 1}`,
        });
        return;
      }
    }
  });

  context.subscriptions.push(sub);
}
