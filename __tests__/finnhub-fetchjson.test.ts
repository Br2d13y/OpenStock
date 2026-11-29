import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock react.cache (used by searchStocks in the same module) so the 'use server'
// module can be imported cleanly in the node test environment.
vi.mock('react', () => ({
    cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
}));

import { fetchJSON } from '@/lib/actions/finnhub.actions';

describe('fetchJSON (lib/actions/finnhub.actions.ts)', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        global.fetch = originalFetch;
        vi.restoreAllMocks();
    });

    it('resolves to the parsed JSON body on a successful response', async () => {
        const payload = { ticker: 'ACME', price: 42.5, ok: true };
        const jsonMock = vi.fn().mockResolvedValue(payload);
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: jsonMock,
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        const result = await fetchJSON<typeof payload>('https://example.test/api/success');

        expect(result).toEqual(payload);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith('https://example.test/api/success', { cache: 'no-store' });
    });

    it('throws an Error whose message includes the status code on a non-ok response', async () => {
        const textMock = vi.fn().mockResolvedValue('Bad gateway details');
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            status: 502,
            text: textMock,
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        await expect(fetchJSON('https://example.test/api/fail')).rejects.toThrow(
            'Fetch failed 502: Bad gateway details',
        );
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('throws with the status when a non-ok response body read fails', async () => {
        // NOTE: task said "throws with just the status", source does
        // `text = await res.text().catch(() => '')` then throws
        // `Fetch failed ${res.status}: ${text}`, so the message includes the status
        // and an empty body segment ("Fetch failed 503: ").
        const textMock = vi.fn().mockRejectedValue(new Error('stream broken'));
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            status: 503,
            text: textMock,
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        await expect(fetchJSON('https://example.test/api/body-fail')).rejects.toThrow(
            'Fetch failed 503: ',
        );
        const err = await fetchJSON('https://example.test/api/body-fail').catch((e: unknown) => e);
        expect(err).toBeInstanceOf(Error);
        expect((err as Error).message).toContain('503');
    });

    it('passes cache "force-cache" and next.revalidate when revalidateSeconds is provided', async () => {
        const payload = { items: [1, 2, 3] };
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(payload),
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        const result = await fetchJSON<typeof payload>('https://example.test/api/revalidate', 3600);

        expect(result).toEqual(payload);
        expect(fetchMock).toHaveBeenCalledWith('https://example.test/api/revalidate', {
            cache: 'force-cache',
            next: { revalidate: 3600 },
        });
    });

    it('passes cache "no-store" with no next option when revalidateSeconds is omitted', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({ ok: true }),
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        await fetchJSON('https://example.test/api/no-revalidate');

        expect(fetchMock).toHaveBeenCalledWith('https://example.test/api/no-revalidate', {
            cache: 'no-store',
        });
    });

    it('passes cache "no-store" with no next option when revalidateSeconds is 0', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({ ok: true }),
        } as unknown as Response);
        global.fetch = fetchMock as unknown as typeof fetch;

        await fetchJSON('https://example.test/api/zero-revalidate', 0);

        expect(fetchMock).toHaveBeenCalledWith('https://example.test/api/zero-revalidate', {
            cache: 'no-store',
        });
    });
});
