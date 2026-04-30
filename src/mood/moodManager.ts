import * as vscode from 'vscode';
import { exec } from 'child_process';
import { StatusBar } from './statusBar';
import { pickQuote, QuoteCategory } from '../quotes/quotes';

export type Mood = 'calm' | 'annoyed' | 'raging' | 'meltdown';

export interface MoodChangeEvent {
  from: Mood;
  to: Mood;
}

export interface TriggerOptions {
  category: QuoteCategory;
  reason: string;
  notify?: boolean;
  customMessage?: string;
}

const MOOD_DECAY_MS = 10 * 60 * 1000;
const MOOD_DECAY_TICK_MS = 30 * 1000;
const GLOBAL_TRIGGER_COOLDOWN_MS = 8 * 1000;
const MUTE_DURATION_MS = 5 * 60 * 1000;

interface TriggerRecord {
  ts: number;
  category: QuoteCategory;
}

export class MoodManager {
  private history: TriggerRecord[] = [];
  private mood: Mood = 'calm';
  private lastNotifyAt = 0;
  private muteUntil = 0;
  private statusBar: StatusBar;
  private moodChangedEmitter = new vscode.EventEmitter<MoodChangeEvent>();
  readonly onMoodChanged = this.moodChangedEmitter.event;

  constructor(
    private context: vscode.ExtensionContext,
    private output: vscode.OutputChannel
  ) {
    this.statusBar = new StatusBar();
    this.statusBar.setMood('calm');
    this.statusBar.show();
    context.subscriptions.push(this.statusBar, this.moodChangedEmitter);

    const tick = setInterval(() => {
      this.prune();
      this.recompute();
    }, MOOD_DECAY_TICK_MS);
    context.subscriptions.push({ dispose: () => clearInterval(tick) });
  }

  trigger(opts: TriggerOptions): void {
    const now = Date.now();
    this.history.push({ ts: now, category: opts.category });
    this.prune();

    const muted = now < this.muteUntil;
    const onCooldown = now - this.lastNotifyAt < GLOBAL_TRIGGER_COOLDOWN_MS;
    const message = opts.customMessage ?? pickQuote(opts.category);

    this.output.appendLine(
      `[${new Date(now).toISOString()}] ${opts.category} (${opts.reason}) — ${message}${muted ? ' [muted]' : onCooldown ? ' [cooldown]' : ''}`
    );

    if (opts.notify !== false && !muted && !onCooldown) {
      this.lastNotifyAt = now;
      vscode.window
        .showWarningMessage(message, 'Thanks 😌', 'Mute 5 min')
        .then((choice) => {
          if (choice === 'Mute 5 min') {
            this.muteUntil = Date.now() + MUTE_DURATION_MS;
            this.output.appendLine(
              `Muted until ${new Date(this.muteUntil).toISOString()}`
            );
          }
        });
    }

    this.recompute();
  }

  getMood(): Mood {
    return this.mood;
  }

  getStats(): {
    mood: Mood;
    triggersLast10min: number;
    byCategory: Record<string, number>;
    muted: boolean;
  } {
    this.prune();
    const byCategory: Record<string, number> = {};
    for (const h of this.history) {
      byCategory[h.category] = (byCategory[h.category] ?? 0) + 1;
    }
    return {
      mood: this.mood,
      triggersLast10min: this.history.length,
      byCategory,
      muted: Date.now() < this.muteUntil,
    };
  }

  reset(): void {
    this.history = [];
    this.muteUntil = 0;
    this.lastNotifyAt = 0;
    this.recompute();
  }

  private prune(): void {
    const cutoff = Date.now() - MOOD_DECAY_MS;
    this.history = this.history.filter((h) => h.ts >= cutoff);
  }

  private recompute(): void {
    const moodSystemEnabled = vscode.workspace
      .getConfiguration('rageDetector')
      .get<boolean>('enableMoodSystem', true);

    let next: Mood;
    if (!moodSystemEnabled) {
      next = 'calm';
    } else {
      const count = this.history.length;
      if (count === 0) {
        next = 'calm';
      } else if (count <= 2) {
        next = 'annoyed';
      } else if (count <= 5) {
        next = 'raging';
      } else {
        next = 'meltdown';
      }
    }

    if (next !== this.mood) {
      const prev = this.mood;
      this.mood = next;
      this.statusBar.setMood(next);
      this.moodChangedEmitter.fire({ from: prev, to: next });

      const escalated =
        (next === 'raging' || next === 'meltdown') &&
        prev !== 'raging' &&
        prev !== 'meltdown';
      if (
        escalated &&
        vscode.workspace
          .getConfiguration('rageDetector')
          .get<boolean>('playChime', true)
      ) {
        this.playChime();
      }
    }
  }

  private playChime(): void {
    const platform = process.platform;
    let command: string;
    if (platform === 'win32') {
      command =
        'powershell -NoProfile -Command "[console]::beep(880,150); [console]::beep(660,150)"';
    } else if (platform === 'darwin') {
      command = 'afplay /System/Library/Sounds/Glass.aiff';
    } else {
      command =
        'paplay /usr/share/sounds/freedesktop/stereo/bell.oga 2>/dev/null || printf "\\a"';
    }
    exec(command, (err) => {
      if (err) {
        this.output.appendLine(`Chime failed: ${err.message}`);
      }
    });
  }
}
