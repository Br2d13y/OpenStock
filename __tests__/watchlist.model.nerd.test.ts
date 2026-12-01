import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Watchlist } from '@/database/models/watchlist.model';
import type { WatchlistItem } from '@/database/models/watchlist.model';

// Capture before any fake timers replace Date.now; Mongoose schema stores default: Date.now.
const ORIGINAL_DATE_NOW = Date.now;

describe('Watchlist model (database/models/watchlist.model.ts)', () => {
  const FIXED_NOW = new Date('2026-03-15T12:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('exports Watchlist model with modelName "Watchlist"', () => {
    expect(Watchlist.modelName).toBe('Watchlist');
  });

  it('schema has timestamps disabled', () => {
    // Source: new Schema(..., { timestamps: false })
    expect(Watchlist.schema.options.timestamps).toBe(false);
  });

  it('defines userId as required indexed String', () => {
    const path = Watchlist.schema.path('userId');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.index).toBe(true);
  });

  it('defines symbol as required String with uppercase and trim', () => {
    const path = Watchlist.schema.path('symbol');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.uppercase).toBe(true);
    expect(path.options.trim).toBe(true);
  });

  it('defines company as required String with trim', () => {
    const path = Watchlist.schema.path('company');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.trim).toBe(true);
  });

  it('defines addedAt as Date with default Date.now', () => {
    const path = Watchlist.schema.path('addedAt');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Date');
    // Source: addedAt: { type: Date, default: Date.now }
    expect(path.options.default).toBe(ORIGINAL_DATE_NOW);
  });

  it('declares compound unique index on { userId: 1, symbol: 1 }', () => {
    // Source: WatchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true });
    const indexes = Watchlist.schema.indexes();
    const compound = indexes.find(
      ([fields, options]) =>
        fields.userId === 1 &&
        fields.symbol === 1 &&
        options?.unique === true,
    );
    expect(compound).toBeDefined();
  });

  it('applies uppercase and trim to symbol on document construction', () => {
    const doc = new Watchlist({
      userId: 'user_1',
      symbol: '  aapl  ',
      company: 'Apple Inc.',
    });
    expect(doc.symbol).toBe('AAPL');
  });

  it('applies trim to company on document construction', () => {
    const doc = new Watchlist({
      userId: 'user_1',
      symbol: 'AAPL',
      company: '  Apple Inc.  ',
    });
    expect(doc.company).toBe('Apple Inc.');
  });

  it('applies default addedAt when omitted', () => {
    // NOTE: Mongoose evaluates Date.now at schema definition time; vi.useFakeTimers cannot retroactively control it.
    // We assert the schema default is Date.now and that an omitted addedAt yields a valid Date.
    const path = Watchlist.schema.path('addedAt');
    expect(path.options.default).toBe(ORIGINAL_DATE_NOW);
    const doc = new Watchlist({
      userId: 'user_1',
      symbol: 'AAPL',
      company: 'Apple Inc.',
    });
    expect(doc.addedAt).toBeInstanceOf(Date);
    expect(Number.isNaN(doc.addedAt.getTime())).toBe(false);
  });

  it('preserves explicit addedAt when provided', () => {
    const explicit = new Date('2025-01-01T00:00:00.000Z');
    const doc = new Watchlist({
      userId: 'user_1',
      symbol: 'AAPL',
      company: 'Apple Inc.',
      addedAt: explicit,
    });
    expect(doc.addedAt).toEqual(explicit);
  });

  it('validateSync reports errors for missing required fields (empty input)', () => {
    const doc = new Watchlist({});
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.userId).toBeDefined();
    expect(err?.errors.symbol).toBeDefined();
    expect(err?.errors.company).toBeDefined();
  });

  it('validateSync reports errors when required string fields are empty strings', () => {
    // Source marks userId/symbol/company required:true; empty string triggers required validator in Mongoose.
    const doc = new Watchlist({
      userId: '',
      symbol: '',
      company: '',
    });
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.userId).toBeDefined();
    expect(err?.errors.symbol).toBeDefined();
    expect(err?.errors.company).toBeDefined();
  });

  it('validateSync passes for a valid complete document', () => {
    const doc = new Watchlist({
      userId: 'user_1',
      symbol: 'MSFT',
      company: 'Microsoft Corp',
      addedAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    const err = doc.validateSync();
    expect(err).toBeUndefined();
  });

  it('accepts WatchlistItem shape for type-safe document fields', () => {
    // Type-level coverage: ensure exported interface matches expected fields used by source.
    const doc = new Watchlist({
      userId: 'user_type',
      symbol: 'TSLA',
      company: 'Tesla Inc',
      addedAt: FIXED_NOW,
    });
    const item: Pick<WatchlistItem, 'userId' | 'symbol' | 'company' | 'addedAt'> = {
      userId: doc.userId,
      symbol: doc.symbol,
      company: doc.company,
      addedAt: doc.addedAt,
    };
    expect(item).toEqual({
      userId: 'user_type',
      symbol: 'TSLA',
      company: 'Tesla Inc',
      addedAt: FIXED_NOW,
    });
  });
});
