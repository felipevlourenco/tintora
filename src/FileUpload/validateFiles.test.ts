import { describe, expect, it } from 'vitest';
import { acceptsFile, validateFiles } from './validateFiles';

const file = (name: string, type = '', size = 10) =>
    new File([new Uint8Array(size)], name, { type });

describe('acceptsFile', () => {
    it('accepts anything without an accept list, or with an empty one', () => {
        expect(acceptsFile(file('a.xyz'))).toBe(true);
        expect(acceptsFile(file('a.xyz'), '')).toBe(true);
        expect(acceptsFile(file('a.xyz'), ' , ')).toBe(true);
    });

    it('matches extensions against the file name, ignoring case', () => {
        expect(acceptsFile(file('Scan.PDF'), '.pdf')).toBe(true);
        expect(acceptsFile(file('a.tar.gz'), '.gz')).toBe(true);
        expect(acceptsFile(file('a.pdf.exe'), '.pdf')).toBe(false);
    });

    it('matches an exact MIME type, ignoring case', () => {
        expect(
            acceptsFile(file('a', 'application/pdf'), 'Application/PDF'),
        ).toBe(true);
        expect(
            acceptsFile(file('a', 'application/zip'), 'application/pdf'),
        ).toBe(false);
    });

    it('matches a wildcard MIME type by its group', () => {
        expect(acceptsFile(file('a', 'image/png'), 'image/*')).toBe(true);
        expect(acceptsFile(file('a', 'video/mp4'), 'image/*')).toBe(false);
    });

    it('accepts when any entry matches, and trims the list', () => {
        const accept = ' .pdf , image/* ';
        expect(acceptsFile(file('a.pdf'), accept)).toBe(true);
        expect(acceptsFile(file('a.png', 'image/png'), accept)).toBe(true);
        expect(acceptsFile(file('a.txt', 'text/plain'), accept)).toBe(false);
    });

    it('cannot match a MIME entry when the browser reports no type', () => {
        expect(acceptsFile(file('a.heic', ''), 'image/*')).toBe(false);
        expect(acceptsFile(file('a.heic', ''), 'image/*,.heic')).toBe(true);
    });

    it('ignores entries that are neither an extension nor a MIME type', () => {
        expect(acceptsFile(file('a.pdf', 'application/pdf'), 'pdf')).toBe(
            false,
        );
    });
});

describe('validateFiles', () => {
    it('accepts everything when there are no limits', () => {
        const files = [file('a.pdf'), file('b.png')];
        expect(validateFiles(files, {})).toEqual({
            accepted: files,
            rejected: [],
        });
    });

    it('rejects a file of the wrong type', () => {
        const bad = file('a.txt', 'text/plain');
        expect(validateFiles([bad], { accept: '.pdf' })).toEqual({
            accepted: [],
            rejected: [{ file: bad, reason: 'invalid-type' }],
        });
    });

    it('rejects a file over maxSize, and keeps one exactly at it', () => {
        const big = file('big.pdf', '', 11);
        const exact = file('exact.pdf', '', 10);
        const { accepted, rejected } = validateFiles([big, exact], {
            maxSize: 10,
        });
        expect(accepted).toEqual([exact]);
        expect(rejected).toEqual([{ file: big, reason: 'too-large' }]);
    });

    it('rejects a zero-byte file', () => {
        const empty = file('empty.pdf', '', 0);
        expect(validateFiles([empty], {}).rejected).toEqual([
            { file: empty, reason: 'empty' },
        ]);
    });

    it('reports one reason per file, and the type comes first', () => {
        const emptyWrongType = file('a.txt', '', 0);
        const bigWrongType = file('b.txt', '', 99);
        const { rejected } = validateFiles([emptyWrongType, bigWrongType], {
            accept: '.pdf',
            maxSize: 10,
        });
        expect(rejected.map((r) => r.reason)).toEqual([
            'invalid-type',
            'invalid-type',
        ]);
    });

    it('keeps the first maxFiles valid files and rejects the rest', () => {
        const [a, b, c] = [file('a'), file('b'), file('c')];
        const { accepted, rejected } = validateFiles([a, b, c], {
            maxFiles: 2,
        });
        expect(accepted).toEqual([a, b]);
        expect(rejected).toEqual([{ file: c, reason: 'too-many' }]);
    });

    it('counts only valid files against maxFiles', () => {
        const bad = file('bad.txt');
        const [a, b] = [file('a.pdf'), file('b.pdf')];
        const { accepted, rejected } = validateFiles([bad, a, b], {
            accept: '.pdf',
            maxFiles: 1,
        });
        expect(accepted).toEqual([a]);
        expect(rejected).toEqual([
            { file: bad, reason: 'invalid-type' },
            { file: b, reason: 'too-many' },
        ]);
    });

    it('returns rejections in the order the files came in', () => {
        const [a, b, c] = [file('a.txt'), file('b.pdf'), file('c', '', 0)];
        const { rejected } = validateFiles([a, b, c], { accept: '.pdf' });
        expect(rejected.map((r) => r.file)).toEqual([a, c]);
    });
});
