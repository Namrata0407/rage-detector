import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';

const WINDOW_MS = 5 * 60 * 1000;
const THRESHOLD = 3;

interface MessageRecord {
  timestamps: number[];
  notifiedAt: number;
}

export function registerRepeatedErrorDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const seen = new Map<string, MessageRecord>();
  const seenSnapshot = new Set<string>();

  const sub = vscode.languages.onDidChangeDiagnostics((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableRepeatedError', true)) {
      return;
    }
    const now = Date.now();

    for (const uri of event.uris) {
      const diags = vscode.languages.getDiagnostics(uri);
      for (const d of diags) {
        if (d.severity !== vscode.DiagnosticSeverity.Error) {
          continue;
        }
        const key = `${uri.toString()}::${d.range.start.line}::${d.message}`;
        if (seenSnapshot.has(key)) {
          continue;
        }
        seenSnapshot.add(key);
        setTimeout(() => seenSnapshot.delete(key), 5000);

        const msg = d.message;
        let rec = seen.get(msg);
        if (!rec) {
          rec = { timestamps: [], notifiedAt: 0 };
          seen.set(msg, rec);
        }
        rec.timestamps.push(now);
        const cutoff = now - WINDOW_MS;
        rec.timestamps = rec.timestamps.filter((t) => t >= cutoff);

        if (
          rec.timestamps.length >= THRESHOLD &&
          now - rec.notifiedAt > WINDOW_MS
        ) {
          rec.notifiedAt = now;
          rec.timestamps = [];
          mood.trigger({
            category: 'repeatedError',
            reason: `same error ${THRESHOLD}x: ${truncate(msg, 60)}`,
          });
          return;
        }
      }
    }

    if (seen.size > 200) {
      const cutoff = now - WINDOW_MS * 2;
      for (const [k, v] of seen) {
        if (v.timestamps.length === 0 && v.notifiedAt < cutoff) {
          seen.delete(k);
        }
      }
    }
  });

  context.subscriptions.push(sub);
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1) + '…';
}
