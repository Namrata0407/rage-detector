import * as vscode from 'vscode';
import type { Mood } from './moodManager';

interface MoodLook {
  emoji: string;
  label: string;
  bg?: string;
}

const MOOD_LOOK: Record<Mood, MoodLook> = {
  calm: { emoji: '😌', label: 'Calm' },
  annoyed: {
    emoji: '😤',
    label: 'Annoyed',
    bg: 'statusBarItem.warningBackground',
  },
  raging: {
    emoji: '🤬',
    label: 'Raging',
    bg: 'statusBarItem.errorBackground',
  },
  meltdown: {
    emoji: '💀',
    label: 'Meltdown',
    bg: 'statusBarItem.errorBackground',
  },
};

export class StatusBar {
  private item: vscode.StatusBarItem;

  constructor() {
    this.item = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.item.command = 'rageDetector.showStats';
    this.item.tooltip = 'Rage Detector — click for stats';
  }

  setMood(mood: Mood): void {
    const look = MOOD_LOOK[mood];
    this.item.text = `${look.emoji} ${look.label}`;
    this.item.backgroundColor = look.bg
      ? new vscode.ThemeColor(look.bg)
      : undefined;
  }

  show(): void {
    this.item.show();
  }

  dispose(): void {
    this.item.dispose();
  }
}
