import { describe, it, expect, vi, afterEach } from 'vitest';
import { cn, delay } from '@/lib/utils';

describe('cn', () => {
  it('no arguments returns an empty string', () => {
    // Source: cn(...inputs) => twMerge(clsx(inputs)); clsx() with no args returns ''.
    expect(cn()).toBe('');
  });

  it('a single class returns it unchanged', () => {
    expect(cn('foo')).toBe('foo');
  });

  it('drops falsy entries (false, null, undefined, empty string)', () => {
    // clsx ignores falsy values; twMerge preserves the remaining class.
    expect(cn('foo', false, 'bar', null, undefined, '', 'baz')).toBe('foo bar baz');
  });

  it('resolves conflicting Tailwind utilities to the last one', () => {
    // twMerge collapses conflicting utilities, keeping the last.
    expect(cn('p-2', 'p-4')).toBe('p-4');
  });

  it('accepts array form of inputs', () => {
    expect(cn(['foo', 'bar'])).toBe('foo bar');
  });

  it('accepts object form of inputs', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
  });
});

describe('delay', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a Promise', () => {
    vi.useFakeTimers();
    const result = delay(10);
    expect(result).toBeInstanceOf(Promise);
    // Clean up pending timer
    vi.advanceTimersByTime(10);
  });

  it('resolves when timers are advanced', async () => {
    vi.useFakeTimers();
    let resolved = false;
    const p = delay(50).then(() => {
      resolved = true;
    });

    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(50);
    await p;
    expect(resolved).toBe(true);
  });

  it('resolves with a zero millisecond delay', async () => {
    vi.useFakeTimers();
    let resolved = false;
    const p = delay(0).then(() => {
      resolved = true;
    });

    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(0);
    await p;
    expect(resolved).toBe(true);
  });
});
