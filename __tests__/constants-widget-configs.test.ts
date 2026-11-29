import { describe, it, expect } from 'vitest';
import {
    HEATMAP_WIDGET_CONFIG,
    TOP_STORIES_WIDGET_CONFIG,
    MARKET_DATA_WIDGET_CONFIG,
    COMPANY_PROFILE_WIDGET_CONFIG,
    COMPANY_FINANCIALS_WIDGET_CONFIG,
    NO_MARKET_NEWS,
} from '@/lib/constants';

describe('widget config constants', () => {
    describe('object configs: width and colorTheme', () => {
        it("HEATMAP_WIDGET_CONFIG has width '100%' and colorTheme 'dark'", () => {
            expect(HEATMAP_WIDGET_CONFIG.width).toBe('100%');
            expect(HEATMAP_WIDGET_CONFIG.colorTheme).toBe('dark');
        });

        it("TOP_STORIES_WIDGET_CONFIG has width '100%' and colorTheme 'dark'", () => {
            expect(TOP_STORIES_WIDGET_CONFIG.width).toBe('100%');
            expect(TOP_STORIES_WIDGET_CONFIG.colorTheme).toBe('dark');
        });

        it("MARKET_DATA_WIDGET_CONFIG has width '100%' and colorTheme 'dark'", () => {
            expect(MARKET_DATA_WIDGET_CONFIG.width).toBe('100%');
            expect(MARKET_DATA_WIDGET_CONFIG.colorTheme).toBe('dark');
        });

        it("COMPANY_PROFILE_WIDGET_CONFIG('fict') has width '100%' and colorTheme 'dark'", () => {
            const config = COMPANY_PROFILE_WIDGET_CONFIG('fict');
            expect(config.width).toBe('100%');
            expect(config.colorTheme).toBe('dark');
        });

        it("COMPANY_FINANCIALS_WIDGET_CONFIG('FICT') has width '100%' and colorTheme 'dark'", () => {
            const config = COMPANY_FINANCIALS_WIDGET_CONFIG('FICT');
            expect(config.width).toBe('100%');
            expect(config.colorTheme).toBe('dark');
        });
    });

    describe('HEATMAP_WIDGET_CONFIG', () => {
        it("pins grouping 'sector', blockColor 'change' and dataSource 'SPX500'", () => {
            expect(HEATMAP_WIDGET_CONFIG.grouping).toBe('sector');
            expect(HEATMAP_WIDGET_CONFIG.blockColor).toBe('change');
            expect(HEATMAP_WIDGET_CONFIG.dataSource).toBe('SPX500');
        });
    });

    describe('TOP_STORIES_WIDGET_CONFIG', () => {
        it("keeps feedMode 'market' and market 'stock'", () => {
            expect(TOP_STORIES_WIDGET_CONFIG.feedMode).toBe('market');
            expect(TOP_STORIES_WIDGET_CONFIG.market).toBe('stock');
        });
    });

    describe('symbol factory configs', () => {
        it("COMPANY_PROFILE_WIDGET_CONFIG('fict') yields symbol 'FICT'", () => {
            const config = COMPANY_PROFILE_WIDGET_CONFIG('fict');
            expect(config.symbol).toBe('FICT');
        });

        it("COMPANY_FINANCIALS_WIDGET_CONFIG('FICT') yields symbol 'FICT'", () => {
            const config = COMPANY_FINANCIALS_WIDGET_CONFIG('FICT');
            expect(config.symbol).toBe('FICT');
        });

        it('the two factories keep their distinct heights', () => {
            const profile = COMPANY_PROFILE_WIDGET_CONFIG('FICT');
            const financials = COMPANY_FINANCIALS_WIDGET_CONFIG('FICT');
            expect(profile.height).toBe(440);
            expect(financials.height).toBe(464);
            expect(profile.height).not.toBe(financials.height);
        });
    });

    describe('NO_MARKET_NEWS', () => {
        it("is a non-empty HTML string containing 'No market news available today'", () => {
            expect(typeof NO_MARKET_NEWS).toBe('string');
            expect(NO_MARKET_NEWS.length).toBeGreaterThan(0);
            expect(NO_MARKET_NEWS).toContain('No market news available today');
        });

        it('contains no placeholder braces', () => {
            expect(NO_MARKET_NEWS).not.toContain('{');
            expect(NO_MARKET_NEWS).not.toContain('}');
        });
    });
});
