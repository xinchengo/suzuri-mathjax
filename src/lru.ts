// Budget the key and SVG as UTF-16 payloads, independent of V8 string compression.
export class SvgCache<T extends { svg: string }> {
  private readonly entries = new Map<string, T>();
  private readonly budget: number;
  private bytes = 0;

  constructor(budget: number) {
    this.budget = budget;
  }

  get(key: string) {
    const value = this.entries.get(key);
    if (value) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  private remove(key: string) {
    const value = this.entries.get(key);
    if (!value) return;
    this.bytes -= 2 * (key.length + value.svg.length);
    this.entries.delete(key);
  }

  set(key: string, value: T) {
    this.remove(key);
    const bytes = 2 * (key.length + value.svg.length);
    if (bytes > this.budget) return;
    while (this.entries.size >= 256 || this.bytes + bytes > this.budget)
      this.remove(this.entries.keys().next().value!);
    this.entries.set(key, value);
    this.bytes += bytes;
  }
}
