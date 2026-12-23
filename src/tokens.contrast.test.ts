// Guards the colour pairs that sit directly on each other (text on a fill) by
// computing their WCAG contrast from tokens.css, in every style and theme. jsdom has no
// CSS, so axe cannot do this in the unit tests; the Storybook a11y panel does,
// but only when someone looks. A pair that drops below its minimum fails here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error untyped build script
import { readStyles } from '../scripts/check-tokens.mjs';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');

// Every style in each of its themes: "default dark", "default light", ...
const themes: Record<string, Record<string, string>> = Object.fromEntries(
    Object.entries(
        readStyles(css) as Record<
            string,
            Record<string, Record<string, string>>
        >,
    ).flatMap(([style, modes]) =>
        Object.entries(modes).map(([mode, tokens]) => [
            `${style} ${mode}`,
            tokens,
        ]),
    ),
);

function resolve(
    tokens: Record<string, string>,
    name: string,
    depth = 0,
): string | undefined {
    const value = tokens[name];
    if (value === undefined || depth > 8) return undefined;
    const ref = value.match(/^var\((--[\w-]+)\)$/);
    return ref ? resolve(tokens, ref[1], depth + 1) : value;
}

function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

// [foreground token, background token, minimum]. 4.5 is body text, 3 is large
// text or a graphic. Only opaque hex colours: a translucent one has no fixed
// ratio until it is over a background.
const pairs: [string, string, number][] = [
    ['--tintora-color-on-accent', '--tintora-color-accent', 4.5],
    ['--tintora-color-on-accent-deep', '--tintora-color-accent-deep', 4.5],
    ['--tintora-control-on-fill', '--tintora-control-fill', 4.5],
    // A checked switch's knob against its track: a graphic, so 3:1.
    ['--tintora-switch-knob-on', '--tintora-control-fill', 3],
    ['--tintora-text-on-card-muted', '--tintora-surface-card', 4.5],
    ['--tintora-color-ink', '--tintora-surface-card', 4.5],
    ['--tintora-text-on-toast', '--tintora-surface-toast', 4.5],
    ['--tintora-text-on-toast-muted', '--tintora-surface-toast', 4.5],
    ['--tintora-toast-action', '--tintora-surface-toast', 4.5],
    ['--tintora-color-ink', '--tintora-menu-bg', 4.5],
    ['--tintora-menu-item-destructive', '--tintora-menu-bg', 4.5],
    ['--tintora-text-on-card-muted', '--tintora-menu-bg', 4.5],
    ['--tintora-chip-fg', '--tintora-chip-bg', 4.5],
    ['--tintora-delta-up-fg', '--tintora-delta-up-bg', 4.5],
    ['--tintora-delta-down-fg', '--tintora-delta-down-bg', 4.5],
    ['--tintora-text-on-card-ink', '--tintora-surface-card-ink', 4.5],
    ['--tintora-text-on-card-ink-muted', '--tintora-surface-card-ink', 4.5],
    ['--tintora-color-ink', '--tintora-surface-card-stone', 4.5],
    ['--tintora-text-on-card-muted', '--tintora-surface-card-stone', 4.5],
    ['--tintora-chip-selected-fg', '--tintora-chip-selected-bg', 4.5],
    ['--tintora-text-on-tooltip', '--tintora-surface-tooltip', 4.5],
    ['--tintora-text-on-tooltip-muted', '--tintora-surface-tooltip', 4.5],
    // The primary button's hover and pressed fills, under the same white label.
    [
        '--tintora-color-on-accent-deep',
        '--tintora-color-accent-deep-hover',
        4.5,
    ],
    [
        '--tintora-color-on-accent-deep',
        '--tintora-color-accent-deep-pressed',
        4.5,
    ],
];

const hex = /^#[0-9a-f]{6}$/i;

describe('token contrast', () => {
    it('parses both default themes', () => {
        expect(themes['default dark']['--tintora-surface-toast']).toBeDefined();
        expect(themes['default light']['--tintora-surface-card']).toBeDefined();
    });

    // A pair whose tokens are missing is skipped below, so a typo or a rename
    // would quietly drop its guard. This makes that loud.
    it('has every pair defined as hex colours in at least one theme', () => {
        const undefinedPairs = pairs.filter(
            ([fg, bg]) =>
                !Object.values(themes).some((tokens) => {
                    const a = resolve(tokens, fg);
                    const b = resolve(tokens, bg);
                    return !!a && !!b && hex.test(a) && hex.test(b);
                }),
        );
        expect(undefinedPairs).toEqual([]);
    });

    for (const [theme, tokens] of Object.entries(themes)) {
        for (const [fg, bg, min] of pairs) {
            const a = resolve(tokens, fg);
            const b = resolve(tokens, bg);
            // Skip a pair a theme does not define as opaque hex colours.
            if (!a || !b || !hex.test(a) || !hex.test(b)) continue;

            it(`${theme}: ${fg} on ${bg} is at least ${min}:1`, () => {
                expect(contrast(a, b)).toBeGreaterThanOrEqual(min);
            });
        }
    }
});
