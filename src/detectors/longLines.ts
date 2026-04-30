import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

const LINE_LIMIT = 200;

export function registerLongLinesDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const throttle = new Throttle(60_000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableLongLines', true)) {
      return;
    }
    const scheme = event.document.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }

    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        continue;
      }
      const startLine = change.range.start.line;
      const endLine = change.range.start.line + (change.text.match(/\n/g)?.length ?? 0);
      for (let i = startLine; i <= endLine; i++) {
        let text: string;
        try {
          text = event.document.lineAt(i).text;
        } catch {
          continue;
        }
        if (text.length > LINE_LIMIT && throttle.tryFire()) {
          mood.trigger({
            category: 'longLine',
            reason: `line ${i + 1} is ${text.length} chars`,
          });
          return;
        }
      }
    }
  });

  context.subscriptions.push(sub);
}
