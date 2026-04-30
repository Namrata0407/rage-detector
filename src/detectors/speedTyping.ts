import * as vscode from 'vscode';
import { MoodManager } from '../mood/moodManager';
import { Throttle } from '../utils/throttle';

const SAMPLE_SIZE = 20;
const RECENT_COUNT = 5;
const SPEED_DOUBLE_FACTOR = 2;
const MAX_INTERVAL_MS = 5000;

export function registerSpeedTypingDetector(
  context: vscode.ExtensionContext,
  mood: MoodManager
): void {
  const intervals: number[] = [];
  let lastKeystrokeTime = 0;
  const throttle = new Throttle(15000);

  const sub = vscode.workspace.onDidChangeTextDocument((event) => {
    const cfg = vscode.workspace.getConfiguration('rageDetector');
    if (!cfg.get<boolean>('enableSpeedTyping', true)) {
      return;
    }
    const scheme = event.document.uri.scheme;
    if (scheme !== 'file' && scheme !== 'untitled') {
      return;
    }

    const now = Date.now();
    let typed = false;
    for (const change of event.contentChanges) {
      const isInsertion = change.text.length > 0 && change.rangeLength === 0;
      if (isInsertion && change.text.length <= 3) {
        typed = true;
      }
    }
    if (!typed) {
      return;
    }

    if (lastKeystrokeTime > 0) {
      const interval = now - lastKeystrokeTime;
      if (interval > 0 && interval < MAX_INTERVAL_MS) {
        intervals.push(interval);
        if (intervals.length > SAMPLE_SIZE) {
          intervals.shift();
        }
      }
    }
    lastKeystrokeTime = now;

    if (intervals.length < SAMPLE_SIZE) {
      return;
    }

    const recent = intervals.slice(-RECENT_COUNT);
    const earlier = intervals.slice(0, -RECENT_COUNT);
    const recentAvg = avg(recent);
    const earlierAvg = avg(earlier);

    if (
      recentAvg > 0 &&
      earlierAvg > 0 &&
      recentAvg * SPEED_DOUBLE_FACTOR <= earlierAvg &&
      throttle.tryFire(now)
    ) {
      mood.trigger({
        category: 'speed',
        reason: `recent avg ${recentAvg.toFixed(0)}ms vs prior ${earlierAvg.toFixed(0)}ms`,
      });
      intervals.length = 0;
    }
  });

  context.subscriptions.push(sub);
}

function avg(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((s, v) => s + v, 0) / values.length;
}
