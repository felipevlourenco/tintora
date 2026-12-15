import { describe, expect, it } from 'vitest';
import { formatBytes } from './formatBytes';

describe('formatBytes', () => {
    it('picks the unit that keeps the number small', () => {
        expect(formatBytes(0)).toMatch(/^0\s?byte/);
        expect(formatBytes(1536)).toMatch(/^1\.5\s?kB/);
        expect(formatBytes(5 * 1024 * 1024)).toMatch(/^5\s?MB/);
        expect(formatBytes(3 * 1024 ** 3)).toMatch(/^3\s?GB/);
        expect(formatBytes(5 * 1024 ** 4)).toMatch(/^5,?120\s?GB/);
    });
});
