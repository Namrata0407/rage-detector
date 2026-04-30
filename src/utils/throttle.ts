export class Throttle {
  private lastFireAt = 0;
  constructor(private cooldownMs: number) {}

  tryFire(now: number = Date.now()): boolean {
    if (now - this.lastFireAt < this.cooldownMs) {
      return false;
    }
    this.lastFireAt = now;
    return true;
  }

  reset(): void {
    this.lastFireAt = 0;
  }

  forceCooldown(extraMs: number): void {
    this.lastFireAt = Date.now() + extraMs - this.cooldownMs;
  }
}

export class SlidingWindow {
  private timestamps: number[] = [];
  constructor(private windowMs: number) {}

  push(now: number = Date.now()): number {
    this.prune(now);
    this.timestamps.push(now);
    return this.timestamps.length;
  }

  count(now: number = Date.now()): number {
    this.prune(now);
    return this.timestamps.length;
  }

  setWindow(ms: number): void {
    this.windowMs = ms;
  }

  clear(): void {
    this.timestamps = [];
  }

  private prune(now: number): void {
    const cutoff = now - this.windowMs;
    while (this.timestamps.length > 0 && this.timestamps[0] < cutoff) {
      this.timestamps.shift();
    }
  }
}

export function getConfig<T>(key: string, fallback: T): T {
  const value = require('vscode').workspace
    .getConfiguration('rageDetector')
    .get(key);
  return value === undefined ? fallback : (value as T);
}
