import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { SlidingWindow, Throttle } from '../utils/throttle';

const WINDOW_MS = 5_000;
const THRESHOLD = 10;
const JUMP_LINES = 5;

export function registerCursorJumpingDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const window = new SlidingWindow(WINDOW_MS);
  const throttle = new Throttle(20_000);
  let lastEditor: vscode.TextEditor | undefined;
  let lastLine = -1;
  let lastUri: string | undefined;

  const sub = vscode.window.onDidChangeTextEditorSelection((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableCursorJumping', true)) {
      return;
    }
    if (
      event.kind === undefined ||
      event.kind === vscode.TextEditorSelectionChangeKind.Command
    ) {
      lastEditor = event.textEditor;
      lastLine = event.selections[0]?.active.line ?? -1;
      lastUri = event.textEditor.document.uri.toString();
      return;
    }

    const editor = event.textEditor;
    const uri = editor.document.uri.toString();
    const line = event.selections[0]?.active.line ?? -1;

    if (lastUri === uri && lastLine >= 0) {
      const delta = Math.abs(line - lastLine);
      if (delta >= JUMP_LINES) {
        const now = Date.now();
        const count = window.push(now);
        if (count >= THRESHOLD && throttle.tryFire(now)) {
          mood.trigger({
            category: 'cursorJump',
            reason: `${count} large cursor jumps in ${WINDOW_MS / 1000}s`,
          });
          window.clear();
        }
      }
    }

    lastEditor = editor;
    lastLine = line;
    lastUri = uri;
  });

  context.subscriptions.push(sub);
}
