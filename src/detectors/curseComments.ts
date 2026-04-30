import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

const CURSE_WORDS = [
  'fuck',
  'fucking',
  'fucked',
  'shit',
  'shitty',
  'wtf',
  'damn',
  'crap',
  'bullshit',
  'bs',
  'asshole',
  'dumbass',
];
const CURSE_REGEX = new RegExp(`\\b(${CURSE_WORDS.join('|')})\\b`, 'i');
const COMMENT_LINE_REGEX = /^\s*(\/\/|#|<!--|\*)/;
const INLINE_COMMENT_REGEX = /(\/\/|#).*$/;

export function registerCurseCommentsDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const throttle = new Throttle(60_000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableCurseComments', true)) {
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

    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (!isInsertion) {
        continue;
      }
      const lineNum = change.range.start.line;
      let lineText: string;
      try {
        lineText = event.document.lineAt(lineNum).text;
      } catch {
        continue;
      }

      const isCommentLine = COMMENT_LINE_REGEX.test(lineText);
      const inlineMatch = lineText.match(INLINE_COMMENT_REGEX);
      const commentSegment = isCommentLine
        ? lineText
        : inlineMatch
          ? inlineMatch[0]
          : null;
      if (!commentSegment) {
        continue;
      }

      if (CURSE_REGEX.test(commentSegment) && throttle.tryFire()) {
        mood.trigger({
          category: 'curse',
          reason: `curse word in comment on line ${lineNum + 1}`,
        });
        return;
      }
    }
  });

  context.subscriptions.push(sub);
}
