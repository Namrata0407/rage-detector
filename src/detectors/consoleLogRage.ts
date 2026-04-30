import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';
import { AchievementManager } from '../achievements/achievementManager';

const WINDOW_MS = 10 * 60 * 1000;
const THRESHOLD = 5;
const LOG_REGEX = /console\s*\.\s*(log|error|warn|info|debug)\s*\(/g;
const PRINT_REGEX = /\bprint\s*\(/g;

interface FileWindow {
  timestamps: number[];
}

export function registerConsoleLogRageDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager,
  achievements: AchievementManager
): void {
  const perFile = new Map<string, FileWindow>();
  const throttle = new Throttle(2 * 60 * 1000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableConsoleLogRage', true)) {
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

    const langId = event.document.languageId;
    const useConsole = ['javascript', 'typescript', 'javascriptreact', 'typescriptreact'].includes(langId);
    const usePrint = ['python'].includes(langId);
    if (!useConsole && !usePrint) {
      return;
    }
    const regex = useConsole ? LOG_REGEX : PRINT_REGEX;

    let added = 0;
    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        continue;
      }
      regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(change.text)) !== null) {
        added++;
      }
    }
    if (added === 0) {
      return;
    }

    achievements.recordConsoleLog(added);

    const key = event.document.uri.toString();
    const fw = perFile.get(key) ?? { timestamps: [] };
    const now = Date.now();
    for (let i = 0; i < added; i++) {
      fw.timestamps.push(now);
    }
    const cutoff = now - WINDOW_MS;
    fw.timestamps = fw.timestamps.filter((t) => t >= cutoff);
    perFile.set(key, fw);

    if (fw.timestamps.length >= THRESHOLD && throttle.tryFire(now)) {
      mood.trigger({
        category: 'consoleLog',
        reason: `${fw.timestamps.length} debug prints in ${WINDOW_MS / 60000}min`,
      });
      fw.timestamps = [];
    }
  });

  context.subscriptions.push(sub);
}
