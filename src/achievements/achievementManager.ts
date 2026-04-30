import * as vscode from 'vscode';
import { MoodManager, MoodChangeEvent } from '../mood/moodManager';

interface AchievementDef {
  emoji: string;
  name: string;
  desc: string;
}

const ACHIEVEMENTS = {
  zenMaster: {
    emoji: '🏆',
    name: 'Zen Master',
    desc: '1 hour of Calm mood',
  },
  survivor: {
    emoji: '🏆',
    name: 'Survivor',
    desc: 'Recovered from Meltdown back to Calm',
  },
  nightOwl: {
    emoji: '🏆',
    name: 'Night Owl',
    desc: 'Coded past 2 AM',
  },
  weekendWarrior: {
    emoji: '🏆',
    name: 'Weekend Warrior',
    desc: 'Coded on Saturday or Sunday',
  },
  consoleDetective: {
    emoji: '🏆',
    name: 'Console Detective',
    desc: 'Added 20+ console.logs in one session',
  },
} satisfies Record<string, AchievementDef>;

export type AchievementKey = keyof typeof ACHIEVEMENTS;

const STATE_KEY = 'rageDetector.achievements.v1';
const CALM_DURATION_FOR_ZEN_MS = 60 * 60 * 1000;
const ZEN_TICK_MS = 60 * 1000;

export class AchievementManager {
  private unlocked: Set<AchievementKey>;
  private hadMeltdown = false;
  private calmSince: number = Date.now();
  private consoleLogCount = 0;

  constructor(
    private context: vscode.ExtensionContext,
    mood: MoodManager
  ) {
    const stored = context.globalState.get<string[]>(STATE_KEY, []);
    this.unlocked = new Set(stored as AchievementKey[]);

    context.subscriptions.push(mood.onMoodChanged((e) => this.onMoodChanged(e)));

    const tick = setInterval(() => this.tick(), ZEN_TICK_MS);
    context.subscriptions.push({ dispose: () => clearInterval(tick) });
  }

  recordActivity(): void {
    if (!this.enabled()) {
      return;
    }
    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay();
    if (hour >= 2 && hour < 5) {
      this.unlock('nightOwl');
    }
    if (day === 0 || day === 6) {
      this.unlock('weekendWarrior');
    }
  }

  recordConsoleLog(count: number = 1): void {
    if (!this.enabled()) {
      return;
    }
    this.consoleLogCount += count;
    if (this.consoleLogCount >= 20) {
      this.unlock('consoleDetective');
    }
  }

  list(): Array<AchievementDef & { key: AchievementKey; unlocked: boolean }> {
    return (Object.keys(ACHIEVEMENTS) as AchievementKey[]).map((key) => ({
      key,
      ...ACHIEVEMENTS[key],
      unlocked: this.unlocked.has(key),
    }));
  }

  resetAll(): void {
    this.unlocked.clear();
    this.consoleLogCount = 0;
    this.hadMeltdown = false;
    this.calmSince = Date.now();
    this.save();
  }

  private onMoodChanged(evt: MoodChangeEvent): void {
    if (!this.enabled()) {
      return;
    }
    if (evt.to === 'meltdown') {
      this.hadMeltdown = true;
    }
    if (evt.to === 'calm') {
      if (this.hadMeltdown) {
        this.unlock('survivor');
        this.hadMeltdown = false;
      }
      this.calmSince = Date.now();
    } else {
      this.calmSince = 0;
    }
  }

  private tick(): void {
    if (!this.enabled()) {
      return;
    }
    if (
      this.calmSince > 0 &&
      Date.now() - this.calmSince >= CALM_DURATION_FOR_ZEN_MS
    ) {
      this.unlock('zenMaster');
    }
  }

  private unlock(key: AchievementKey): void {
    if (this.unlocked.has(key)) {
      return;
    }
    this.unlocked.add(key);
    this.save();
    const def = ACHIEVEMENTS[key];
    vscode.window.showInformationMessage(
      `${def.emoji} Achievement Unlocked: ${def.name} — ${def.desc}`
    );
  }

  private save(): void {
    this.context.globalState.update(STATE_KEY, [...this.unlocked]);
  }

  private enabled(): boolean {
    return vscode.workspace
      .getConfiguration('rageDetector')
      .get<boolean>('enableAchievements', true);
  }
}
