/**
 * In-memory log of everything the display sends and receives, for
 * diagnosing firmware behaviour. Served at /api/debug/log.
 * Off by default; switched on from the app's settings page.
 *
 * Only the names of query parameters and body fields are recorded, never
 * their values: the Home Assistant login flow carries credentials.
 */

const MAX_ENTRIES = 2000;

export type TrafficEntry = {
  id: number;
  time: string;
  ip: string;
  event: string;
  details: Record<string, unknown>;
};

export class TrafficLog {
  private entries: TrafficEntry[] = [];
  private nextId = 1;
  private enabled = false;
  /** Changes on every app start, so a reader can tell that ids restarted. */
  public readonly startedAt = new Date().toISOString();

  public isEnabled(): boolean {
    return this.enabled;
  }

  /** Switching the log off also discards what was recorded. */
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.entries = [];
  }

  public add(ip: string, event: string, details: Record<string, unknown> = {}): void {
    if (!this.enabled) return;
    const entry = { id: this.nextId++, time: new Date().toISOString(), ip, event, details };
    this.entries.push(entry);
    if (this.entries.length > MAX_ENTRIES) this.entries.shift();
    console.log(`${entry.time} [${ip}] ${event} ${JSON.stringify(details)}`);
  }

  /** Entries with an id higher than the given one, oldest first. */
  public since(id: number): TrafficEntry[] {
    return this.entries.filter((entry) => entry.id > id);
  }
}

/** Splits a URL into its path and the names (not values) of its query parameters. */
export function describeUrl(rawUrl: string): { path: string; query?: string[] } {
  const [path, query] = rawUrl.split('?', 2);
  return query ? { path, query: [...new Set(new URLSearchParams(query).keys())] } : { path };
}
