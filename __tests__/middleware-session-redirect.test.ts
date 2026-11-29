import { afterEach, describe, expect, it, vi } from 'vitest';

const { redirectMock, nextMock, getSessionCookieMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((url: URL) => ({ kind: 'redirect', url })),
  nextMock: vi.fn(() => ({ kind: 'next' })),
  getSessionCookieMock: vi.fn(),
}));

vi.mock('better-auth/cookies', () => ({
  getSessionCookie: getSessionCookieMock,
}));

vi.mock('next/server', () => ({
  NextResponse: {
    redirect: redirectMock,
    next: nextMock,
  },
}));

import { config, middleware } from '@/middleware/index';

describe('middleware', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('with no session cookie returns a redirect response whose target pathname is /sign-in', async () => {
    // Source: if (!sessionCookie) return NextResponse.redirect(new URL('/sign-in', request.url));
    getSessionCookieMock.mockReturnValue(null);
    const request = { url: 'https://app.example.com/dashboard' };

    const response = await middleware(request as never);

    expect(getSessionCookieMock).toHaveBeenCalledTimes(1);
    expect(getSessionCookieMock).toHaveBeenCalledWith(request);
    expect(redirectMock).toHaveBeenCalledTimes(1);
    const redirectArg = redirectMock.mock.calls[0][0] as URL;
    expect(redirectArg).toBeInstanceOf(URL);
    expect(redirectArg.pathname).toBe('/sign-in');
    expect(nextMock).not.toHaveBeenCalled();
    expect(response).toEqual({ kind: 'redirect', url: redirectArg });
  });

  it('with a session cookie returns the next() pass-through response and never redirects', async () => {
    // Source: if sessionCookie is present, falls through to return NextResponse.next();
    getSessionCookieMock.mockReturnValue({ token: 'fake-session-cookie' });
    const request = { url: 'https://app.example.com/watchlist' };

    const response = await middleware(request as never);

    expect(getSessionCookieMock).toHaveBeenCalledTimes(1);
    expect(getSessionCookieMock).toHaveBeenCalledWith(request);
    expect(nextMock).toHaveBeenCalledTimes(1);
    expect(nextMock).toHaveBeenCalledWith();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(response).toEqual({ kind: 'next' });
  });

  it('exported config.matcher is an array that excludes api, _next/static and sign-in', () => {
    // Source: matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sign-in|sign-up|forgot-password|reset-password|assets).*)']
    expect(Array.isArray(config.matcher)).toBe(true);
    expect(config.matcher.length).toBeGreaterThan(0);

    const matcherPattern = config.matcher[0];
    expect(typeof matcherPattern).toBe('string');
    // The negative lookahead excludes these route prefixes/segments.
    expect(matcherPattern).toContain('api');
    expect(matcherPattern).toContain('_next/static');
    expect(matcherPattern).toContain('sign-in');
    // Verify they appear as exclusions in the negative lookahead group.
    expect(matcherPattern).toMatch(/\(\?!.*api.*\)/);
    expect(matcherPattern).toMatch(/\(\?!.*_next\/static.*\)/);
    expect(matcherPattern).toMatch(/\(\?!.*sign-in.*\)/);
  });

  it('is an async function and resolves without awaiting external async work', async () => {
    // Source: `export async function middleware(...)` contains no await; it returns NextResponse.redirect/next synchronously.
    expect(middleware.constructor.name).toBe('AsyncFunction');

    getSessionCookieMock.mockReturnValue({ token: 'fake-session-cookie' });
    const request = { url: 'https://app.example.com/profile' };

    const result = middleware(request as never);
    expect(result).toBeInstanceOf(Promise);
    // getSessionCookie is synchronous in source and in our mock; redirect/next were not awaited.
    expect(getSessionCookieMock).toHaveBeenCalledTimes(1);
    expect(nextMock).toHaveBeenCalledTimes(1);

    const response = await result;
    expect(response).toEqual({ kind: 'next' });
  });
});
