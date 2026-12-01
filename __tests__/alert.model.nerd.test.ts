import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Alert } from '@/database/models/alert.model';
import type { IAlert } from '@/database/models/alert.model';

// Capture before any fake timers replace Date.now; Mongoose schema stores default: Date.now for createdAt.
const ORIGINAL_DATE_NOW = Date.now;

describe('Alert model (database/models/alert.model.ts)', () => {
  const FIXED_NOW = new Date('2026-03-15T12:00:00.000Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('exports Alert model with modelName "Alert"', () => {
    expect(Alert.modelName).toBe('Alert');
  });

  it('schema has timestamps enabled', () => {
    // Source: new Schema(..., { timestamps: true })
    expect(Alert.schema.options.timestamps).toBe(true);
  });

  it('defines userId as required indexed String', () => {
    const path = Alert.schema.path('userId');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.index).toBe(true);
  });

  it('defines symbol as required String with uppercase and trim', () => {
    const path = Alert.schema.path('symbol');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.uppercase).toBe(true);
    expect(path.options.trim).toBe(true);
  });

  it('defines targetPrice as required Number', () => {
    const path = Alert.schema.path('targetPrice');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Number');
    expect(path.options.required).toBe(true);
  });

  it('defines condition as required String enum [ABOVE, BELOW]', () => {
    const path = Alert.schema.path('condition');
    expect(path).toBeDefined();
    expect(path.instance).toBe('String');
    expect(path.options.required).toBe(true);
    expect(path.options.enum).toEqual(['ABOVE', 'BELOW']);
  });

  it('defines active as Boolean with default true', () => {
    const path = Alert.schema.path('active');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Boolean');
    expect(path.options.default).toBe(true);
  });

  it('defines triggered as Boolean with default false', () => {
    const path = Alert.schema.path('triggered');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Boolean');
    expect(path.options.default).toBe(false);
  });

  it('defines expiresAt as Date with a default function producing 90 days from now', () => {
    const path = Alert.schema.path('expiresAt');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Date');
    expect(typeof path.options.default).toBe('function');
    // Source: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
    const expected = new Date(FIXED_NOW.getTime() + 90 * 24 * 60 * 60 * 1000);
    expect(path.options.default()).toEqual(expected);
  });

  it('defines createdAt as Date with default Date.now', () => {
    const path = Alert.schema.path('createdAt');
    expect(path).toBeDefined();
    expect(path.instance).toBe('Date');
    // Source: createdAt: { type: Date, default: Date.now }
    expect(path.options.default).toBe(ORIGINAL_DATE_NOW);
  });

  it('applies uppercase and trim to symbol on document construction', () => {
    const doc = new Alert({
      userId: 'user_1',
      symbol: '  aapl  ',
      targetPrice: 150,
      condition: 'ABOVE',
    });
    expect(doc.symbol).toBe('AAPL');
  });

  it('applies defaults for active, triggered, and expiresAt on document construction', () => {
    const doc = new Alert({
      userId: 'user_1',
      symbol: 'AAPL',
      targetPrice: 150,
      condition: 'ABOVE',
    });
    expect(doc.active).toBe(true);
    expect(doc.triggered).toBe(false);
    const expectedExpiry = new Date(FIXED_NOW.getTime() + 90 * 24 * 60 * 60 * 1000);
    expect(doc.expiresAt).toEqual(expectedExpiry);
  });

  it('applies createdAt default as a valid Date when omitted', () => {
    // NOTE: Schema sets createdAt default to Date.now and also enables timestamps:true.
    // We assert the schema default is Date.now and that an omitted createdAt yields a valid Date.
    const path = Alert.schema.path('createdAt');
    expect(path.options.default).toBe(ORIGINAL_DATE_NOW);
    const doc = new Alert({
      userId: 'user_1',
      symbol: 'AAPL',
      targetPrice: 150,
      condition: 'ABOVE',
    });
    expect(doc.createdAt).toBeInstanceOf(Date);
    expect(Number.isNaN(doc.createdAt.getTime())).toBe(false);
  });

  it('preserves explicit values when provided', () => {
    const explicitCreated = new Date('2025-01-01T00:00:00.000Z');
    const explicitExpiry = new Date('2025-04-01T00:00:00.000Z');
    const doc = new Alert({
      userId: 'user_2',
      symbol: 'MSFT',
      targetPrice: 300.5,
      condition: 'BELOW',
      active: false,
      triggered: true,
      expiresAt: explicitExpiry,
      createdAt: explicitCreated,
    });
    expect(doc.userId).toBe('user_2');
    expect(doc.symbol).toBe('MSFT');
    expect(doc.targetPrice).toBe(300.5);
    expect(doc.condition).toBe('BELOW');
    expect(doc.active).toBe(false);
    expect(doc.triggered).toBe(true);
    expect(doc.expiresAt).toEqual(explicitExpiry);
    expect(doc.createdAt).toEqual(explicitCreated);
  });

  it('validateSync reports errors for missing required fields (empty input)', () => {
    const doc = new Alert({});
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.userId).toBeDefined();
    expect(err?.errors.symbol).toBeDefined();
    expect(err?.errors.targetPrice).toBeDefined();
    expect(err?.errors.condition).toBeDefined();
  });

  it('validateSync reports errors when required string fields are empty or invalid', () => {
    // Source marks userId/symbol required:true; empty string triggers required validator in Mongoose.
    // condition is required and enum-constrained; empty string is invalid for enum.
    const doc = new Alert({
      userId: '',
      symbol: '',
      targetPrice: 100,
      condition: '',
    });
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.userId).toBeDefined();
    expect(err?.errors.symbol).toBeDefined();
    expect(err?.errors.condition).toBeDefined();
  });

  it('validateSync reports error for invalid condition enum value', () => {
    const doc = new Alert({
      userId: 'user_1',
      symbol: 'AAPL',
      targetPrice: 100,
      condition: 'EQUAL',
    });
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.condition).toBeDefined();
  });

  it('validateSync reports error for non-numeric targetPrice (cast/validation)', () => {
    const doc = new Alert({
      userId: 'user_1',
      symbol: 'AAPL',
      targetPrice: 'not-a-number',
      condition: 'ABOVE',
    });
    const err = doc.validateSync();
    expect(err).toBeDefined();
    expect(err?.errors.targetPrice).toBeDefined();
  });

  it('validateSync passes for a valid complete document', () => {
    const doc = new Alert({
      userId: 'user_1',
      symbol: 'MSFT',
      targetPrice: 250,
      condition: 'BELOW',
      active: true,
      triggered: false,
      expiresAt: new Date('2026-06-13T12:00:00.000Z'),
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    });
    const err = doc.validateSync();
    expect(err).toBeUndefined();
  });

  it('accepts IAlert shape for type-safe document fields', () => {
    // Type-level coverage: ensure exported interface matches expected fields used by source.
    const explicitCreated = new Date('2026-03-15T12:00:00.000Z');
    const explicitExpiry = new Date('2026-06-13T12:00:00.000Z');
    const doc = new Alert({
      userId: 'user_type',
      symbol: 'TSLA',
      targetPrice: 200,
      condition: 'ABOVE',
      active: true,
      triggered: false,
      expiresAt: explicitExpiry,
      createdAt: explicitCreated,
    });

    const item: Pick<
      IAlert,
      'userId' | 'symbol' | 'targetPrice' | 'condition' | 'active' | 'triggered' | 'expiresAt' | 'createdAt'
    > = {
      userId: doc.userId,
      symbol: doc.symbol,
      targetPrice: doc.targetPrice,
      condition: doc.condition,
      active: doc.active,
      triggered: doc.triggered,
      expiresAt: doc.expiresAt,
      createdAt: doc.createdAt,
    };

    expect(item).toEqual({
      userId: 'user_type',
      symbol: 'TSLA',
      targetPrice: 200,
      condition: 'ABOVE',
      active: true,
      triggered: false,
      expiresAt: explicitExpiry,
      createdAt: explicitCreated,
    });
  });
});
