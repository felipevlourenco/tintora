// check-tokens has no second style to read in tokens.css yet, so its rules for
// one are pinned here on a tiny stylesheet.
import { describe, expect, it } from 'vitest';
// @ts-expect-error untyped build script
import { checkTokens, readStyles } from '../scripts/check-tokens.mjs';

const base = `
:root { --tintora-color-accent: #111111; --tintora-font-family: serif; }
:root,
[data-theme='dark'] { --tintora-bg: #000000; }
[data-theme='light'] { --tintora-bg: #ffffff; }
@media (prefers-color-scheme: light) {
    :root:not([data-theme]) { --tintora-bg: #ffffff; }
}
`;

const stone = {
    constants: `:root[data-style='stone'] { --tintora-color-accent: #222222; }`,
    dark: `:root[data-style='stone'],
:root[data-style='stone'] [data-theme='dark'] { --tintora-bg: #333333; }`,
    light: `:root[data-style='stone'][data-theme='light'],
:root[data-style='stone'] [data-theme='light'] { --tintora-bg: #444444; }`,
    auto: `@media (prefers-color-scheme: light) {
    :root[data-style='stone']:not([data-theme]) { --tintora-bg: #444444; }
}`,
};

const sheet = (blocks: Partial<typeof stone> = {}) =>
    base + Object.values({ ...stone, ...blocks }).join('\n');

describe('token styles', () => {
    it('accepts the default style alone', () => {
        expect(() => checkTokens(base)).not.toThrow();
    });

    it('accepts a complete second style', () => {
        expect(() => checkTokens(sheet())).not.toThrow();
    });

    it('merges a style over the default one, per theme', () => {
        const styles = readStyles(sheet());
        expect(styles.stone.light).toEqual({
            '--tintora-color-accent': '#222222',
            '--tintora-font-family': 'serif',
            '--tintora-bg': '#444444',
        });
        expect(styles.default.dark['--tintora-bg']).toBe('#000000');
    });

    it.each(['dark', 'light', 'auto'] as const)(
        'rejects a style without its %s block',
        (block) => {
            expect(() => checkTokens(sheet({ [block]: '' }))).toThrow(/stone/);
        },
    );

    it('lets a style give a default constant a value per theme', () => {
        const set = (block: string, value: string) =>
            block.replace('}', `--tintora-color-accent: ${value}; }`);
        const css = sheet({
            dark: set(stone.dark, '#aaaaaa'),
            light: set(stone.light, '#bbbbbb'),
            auto: stone.auto.replace('}', '--tintora-color-accent: #bbbbbb; }'),
        });
        expect(() => checkTokens(css)).not.toThrow();
        expect(readStyles(css).stone.light['--tintora-color-accent']).toBe(
            '#bbbbbb',
        );
        // In one theme only, the other would silently keep the other value.
        expect(() =>
            checkTokens(sheet({ dark: set(stone.dark, '#aaaaaa') })),
        ).toThrow(/stone/);
    });

    it('rejects a theme token the default style does not define', () => {
        const dark = stone.dark.replace('}', '--tintora-new: #000000; }');
        expect(() => checkTokens(sheet({ dark }))).toThrow(/stone/);
    });

    it('rejects a constant the default style does not define', () => {
        const constants = `:root[data-style='stone'] { --tintora-new: 1px; }`;
        expect(() => checkTokens(sheet({ constants }))).toThrow(/stone/);
    });

    it('rejects an OS-preference block that differs from light', () => {
        const auto = stone.auto.replace('#444444', '#555555');
        expect(() => checkTokens(sheet({ auto }))).toThrow(/stone/);
    });
});
