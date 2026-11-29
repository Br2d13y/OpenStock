import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const sendMailMock = vi.fn();

describe('nodemailer unconfigured transport contract', () => {
  const originalEmail = process.env.NODEMAILER_EMAIL;
  const originalPassword = process.env.NODEMAILER_PASSWORD;
  let importError: unknown;
  let mod: typeof import('@/lib/nodemailer/index');

  beforeAll(async () => {
    // Delete both env vars before importing so the module's top-level check sees no credentials.
    delete process.env.NODEMAILER_EMAIL;
    delete process.env.NODEMAILER_PASSWORD;

    vi.resetModules();
    vi.doMock('nodemailer', () => ({
      default: {
        createTransport: vi.fn(() => ({
          sendMail: sendMailMock,
          verify: vi.fn((cb?: (err?: Error | null) => void) => cb?.(null)),
        })),
      },
    }));

    try {
      mod = await import('@/lib/nodemailer/index');
    } catch (e) {
      importError = e;
    }
  });

  afterAll(() => {
    if (originalEmail === undefined) {
      delete process.env.NODEMAILER_EMAIL;
    } else {
      process.env.NODEMAILER_EMAIL = originalEmail;
    }
    if (originalPassword === undefined) {
      delete process.env.NODEMAILER_PASSWORD;
    } else {
      process.env.NODEMAILER_PASSWORD = originalPassword;
    }
    vi.doUnmock('nodemailer');
    vi.resetModules();
  });

  it('imports without throwing when email credentials are missing', () => {
    expect(importError).toBeUndefined();
    expect(mod).toBeDefined();
  });

  it('exports transporter as null when unconfigured', () => {
    expect(mod.transporter).toBeNull();
  });

  it('sendWelcomeEmail resolves to exactly { status: "skipped" } with no messageId key', async () => {
    const result = await mod.sendWelcomeEmail({
      email: 'fictional.user@example.test',
      name: 'Fictional User',
      intro: 'Fictional intro text for testing.',
    });

    expect(result).toEqual({ status: 'skipped' });
    expect(result).not.toHaveProperty('messageId');
    expect(mod.transporter).toBeNull();
  });

  it('sendNewsSummaryEmail resolves to exactly { status: "skipped" } with no messageId key', async () => {
    const result = await mod.sendNewsSummaryEmail({
      email: 'fictional.user@example.test',
      date: '2026-01-01',
      newsContent: '<p>Fictional news HTML for testing.</p>',
    });

    expect(result).toEqual({ status: 'skipped' });
    expect(result).not.toHaveProperty('messageId');
    expect(mod.transporter).toBeNull();
  });

  it('neither function rejects when unconfigured', async () => {
    await expect(
      mod.sendWelcomeEmail({
        email: 'noreject.user@example.test',
        name: 'No Reject',
        intro: 'No reject intro.',
      })
    ).resolves.toEqual({ status: 'skipped' });

    await expect(
      mod.sendNewsSummaryEmail({
        email: 'noreject.user@example.test',
        date: '2026-01-02',
        newsContent: '<p>No reject news.</p>',
      })
    ).resolves.toEqual({ status: 'skipped' });

    expect(mod.transporter).toBeNull();
  });

  it('never calls nodemailer.sendMail when unconfigured', () => {
    expect(sendMailMock).not.toHaveBeenCalled();
  });
});
