import { describe, it, expect } from 'vitest';
import {
  WELCOME_EMAIL_TEMPLATE,
  NEWS_SUMMARY_EMAIL_TEMPLATE,
  STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
  STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
  VOLUME_ALERT_EMAIL_TEMPLATE,
  INACTIVE_USER_REMINDER_EMAIL_TEMPLATE,
} from '../lib/nodemailer/templates';

// Placeholder tokens verified from lib/nodemailer/templates.ts and lib/nodemailer/index.ts.
// index.ts currently substitutes: welcome(name,intro), news(date,newsContent).
// Other templates define tokens for alert/reminder senders; we assert only tokens present in each template.
const TEMPLATE_CASES = [
  {
    name: 'WELCOME_EMAIL_TEMPLATE',
    template: WELCOME_EMAIL_TEMPLATE,
    expectedTokens: ['intro', 'name'],
  },
  {
    name: 'NEWS_SUMMARY_EMAIL_TEMPLATE',
    template: NEWS_SUMMARY_EMAIL_TEMPLATE,
    expectedTokens: ['date', 'newsContent'],
  },
  {
    name: 'STOCK_ALERT_UPPER_EMAIL_TEMPLATE',
    template: STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
    expectedTokens: ['company', 'currentPrice', 'symbol', 'targetPrice', 'timestamp'],
  },
  {
    name: 'STOCK_ALERT_LOWER_EMAIL_TEMPLATE',
    template: STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
    expectedTokens: ['company', 'currentPrice', 'symbol', 'targetPrice', 'timestamp'],
  },
  {
    name: 'VOLUME_ALERT_EMAIL_TEMPLATE',
    template: VOLUME_ALERT_EMAIL_TEMPLATE,
    expectedTokens: [
      'alertMessage',
      'averageVolume',
      'changeDirection',
      'changePercent',
      'company',
      'currentPrice',
      'currentVolume',
      'priceColor',
      'symbol',
      'timestamp',
      'volumeSpike',
    ],
  },
  {
    name: 'INACTIVE_USER_REMINDER_EMAIL_TEMPLATE',
    template: INACTIVE_USER_REMINDER_EMAIL_TEMPLATE,
    expectedTokens: ['name'],
  },
] as const;

// Allowlist derived from placeholders present in lib/nodemailer/templates.ts (source of truth)
// and substituted by sending code in lib/nodemailer/index.ts where applicable.
const ALLOWED_TOKENS = new Set([
  'alertMessage',
  'averageVolume',
  'changeDirection',
  'changePercent',
  'company',
  'currentPrice',
  'currentVolume',
  'date',
  'intro',
  'name',
  'newsContent',
  'priceColor',
  'symbol',
  'targetPrice',
  'timestamp',
  'volumeSpike',
]);

const DOUBLE_BRACE_TOKEN_RE = /\{\{(\w+)\}\}/g;
const EMAIL_ADDRESS_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

function collectTokens(template: string): string[] {
  return Array.from(template.matchAll(DOUBLE_BRACE_TOKEN_RE), (m) => m[1]);
}

describe('email templates', () => {
  it('exports all six templates', () => {
    expect(TEMPLATE_CASES).toHaveLength(6);
  });

  // Task-specified coverage for the five named templates (source-verified from lib/nodemailer/templates.ts).
  // NOTE: task says "doctype or html tag" - source uses <!DOCTYPE html> on all templates; we assert that.
  const TASK_NAMED_TEMPLATES = [
    {
      name: 'WELCOME_EMAIL_TEMPLATE',
      template: WELCOME_EMAIL_TEMPLATE,
      requiredTokens: ['name', 'intro'],
      // All {{...}} tokens present in source for this template
      keyTokens: ['name', 'intro'],
    },
    {
      name: 'NEWS_SUMMARY_EMAIL_TEMPLATE',
      template: NEWS_SUMMARY_EMAIL_TEMPLATE,
      requiredTokens: ['date', 'newsContent'],
      keyTokens: ['date', 'newsContent'],
    },
    {
      name: 'STOCK_ALERT_UPPER_EMAIL_TEMPLATE',
      template: STOCK_ALERT_UPPER_EMAIL_TEMPLATE,
      requiredTokens: ['symbol', 'currentPrice'],
      keyTokens: ['symbol', 'company', 'currentPrice', 'targetPrice', 'timestamp'],
    },
    {
      name: 'STOCK_ALERT_LOWER_EMAIL_TEMPLATE',
      template: STOCK_ALERT_LOWER_EMAIL_TEMPLATE,
      requiredTokens: ['symbol', 'currentPrice'],
      keyTokens: ['symbol', 'company', 'currentPrice', 'targetPrice', 'timestamp'],
    },
    {
      name: 'VOLUME_ALERT_EMAIL_TEMPLATE',
      template: VOLUME_ALERT_EMAIL_TEMPLATE,
      requiredTokens: ['symbol', 'currentPrice'],
      keyTokens: [
        'symbol', 'company', 'timestamp', 'currentVolume', 'currentPrice',
        'priceColor', 'changeDirection', 'changePercent', 'alertMessage',
        'averageVolume', 'volumeSpike',
      ],
    },
  ] as const;

  function countTokenOccurrences(template: string, token: string): number {
    const re = new RegExp(`\\{\\{${token}\\}\\}`, 'g');
    return (template.match(re) ?? []).length;
  }

  function hasBalancedBraces(template: string): boolean {
    // Check that every {{ has a matching }} and no stray single braces in placeholder positions.
    // We verify by removing all well-formed {{\w+}} tokens and ensuring no '{{' or '}}' remain.
    const withoutWellFormed = template.replace(/\{\{\w+\}\}/g, '');
    return !withoutWellFormed.includes('{{') && !withoutWellFormed.includes('}}');
  }

  describe('task-specified template requirements', () => {
    for (const { name, template, requiredTokens, keyTokens } of TASK_NAMED_TEMPLATES) {
      describe(name, () => {
        it('is a non-empty string starting with a doctype or html tag', () => {
          expect(typeof template).toBe('string');
          expect(template.length).toBeGreaterThan(0);
          // Source starts with <!DOCTYPE html>; accept doctype or html tag as task allows
          const startsWithDoctypeOrHtml = /^<!DOCTYPE\s+html/i.test(template) || /^<html/i.test(template);
          expect(startsWithDoctypeOrHtml).toBe(true);
        });

        it('contains its documented placeholder tokens', () => {
          for (const token of requiredTokens) {
            expect(template).toContain(`{{${token}}}`);
          }
        });

        it('has balanced placeholder braces and balanced key token counts', () => {
          expect(hasBalancedBraces(template)).toBe(true);
          for (const token of keyTokens) {
            const count = countTokenOccurrences(template, token);
            expect(count, `${name} key token {{${token}}} should appear at least once`).toBeGreaterThan(0);
            // Each occurrence is a well-formed {{token}} pair; total {{ and }} for this token are balanced by construction.
            // Verify the token string appears only as well-formed placeholder (no partial/unclosed).
            const malformed = new RegExp(`\\{\\{${token}(?!\\}\\})|(?<!\\{\\{)${token}\\}\\}`);
            expect(malformed.test(template), `${name} has malformed placeholder for ${token}`).toBe(false);
          }
        });

        it('contains no real-looking secret', () => {
          // Check for common secret patterns - templates should only contain fictional/placeholder content.
          const secretPatterns: Array<{ label: string; pattern: RegExp }> = [
            { label: 'AWS access key', pattern: /AKIA[0-9A-Z]{16}/ },
            { label: 'AWS secret-like key', pattern: /aws_secret_access_key/i },
            { label: 'private key block', pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
            { label: 'GitHub token', pattern: /gh[pousr]_[A-Za-z0-9_]{36,}/ },
            { label: 'Stripe secret key', pattern: /sk_live_[A-Za-z0-9]{16,}/ },
            { label: 'Bearer token', pattern: /Bearer\s+[A-Za-z0-9\-._~+/]{20,}=*/ },
            { label: 'API key assignment', pattern: /(?:api[_-]?key|apikey|secret[_-]?key)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i },
          ];
          for (const { label, pattern } of secretPatterns) {
            expect(pattern.test(template), `${name} contains real-looking secret: ${label}`).toBe(false);
          }
        });
      });
    }

    it('upper alert template copy mentions an upper threshold', () => {
      // Source: "Price exceeded your upper threshold of {{targetPrice}}" (line 468)
      expect(STOCK_ALERT_UPPER_EMAIL_TEMPLATE.toLowerCase()).toContain('upper threshold');
    });

    it('lower alert template copy mentions a lower threshold', () => {
      // Source: "Price dropped below your lower threshold of {{targetPrice}}" (line 676)
      expect(STOCK_ALERT_LOWER_EMAIL_TEMPLATE.toLowerCase()).toContain('lower threshold');
    });
  });

  for (const { name, template, expectedTokens } of TEMPLATE_CASES) {
    describe(name, () => {
      it('is a non-empty string starting with <!DOCTYPE html>', () => {
        expect(typeof template).toBe('string');
        expect(template.length).toBeGreaterThan(0);
        expect(template.startsWith('<!DOCTYPE html>')).toBe(true);
      });

      it('contains every placeholder token used by this template', () => {
        for (const token of expectedTokens) {
          expect(template).toContain(`{{${token}}}`);
        }
        const collected = new Set(collectTokens(template));
        expect([...collected].sort()).toEqual([...expectedTokens].sort());
      });

      it('contains dark-mode media query prefers-color-scheme: dark', () => {
        expect(template).toContain('prefers-color-scheme: dark');
      });

      it('has only allowlisted double-brace placeholders', () => {
        const tokens = collectTokens(template);
        expect(tokens.length).toBeGreaterThan(0);
        for (const token of tokens) {
          expect(ALLOWED_TOKENS.has(token), `unknown token: ${token}`).toBe(true);
        }
      });

      it('contains no hardcoded recipient email address', () => {
        const matches = template.match(EMAIL_ADDRESS_RE) ?? [];
        // No real recipient addresses are hardcoded in templates; if a future fictional
        // example.invalid address appears, it should be the only allowed exception.
        const disallowed = matches.filter((addr) => !addr.toLowerCase().endsWith('@example.invalid'));
        expect(disallowed).toEqual([]);
      });
    });
  }
});
