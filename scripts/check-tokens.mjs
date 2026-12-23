// The light tokens live in two places (the [data-theme='light'] block and
// the prefers-color-scheme media block). Fail if they drift apart, or if
// light/dark don't define the same token names.
//
// A style is a second axis next to data-theme: data-style on <html>. The
// default style has no attribute. To add one, write these blocks in tokens.css,
// with every theme token the default dark block defines. Dark and light may
// also give a default constant a value per theme, both naming the same ones:
//
//   :root[data-style='x'] { }   (optional: constants it changes)
//   :root[data-style='x'],
//   :root[data-style='x'] [data-theme='dark'] { }
//   :root[data-style='x'][data-theme='light'],
//   :root[data-style='x'] [data-theme='light'] { }
//   @media (prefers-color-scheme: light) {
//       :root[data-style='x']:not([data-theme]) { }
//   }
//
// ponytail: page-wide only. data-theme still works on any wrapper; a style on a
// wrapper needs more selectors, add them when a page has to mix two styles.
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const selectors = (style) => {
    if (style === 'default')
        return {
            constants: ':root',
            dark: ":root, [data-theme='dark']",
            light: "[data-theme='light']",
            auto: ':root:not([data-theme])',
        };
    const root = `:root[data-style='${style}']`;
    return {
        constants: root,
        dark: `${root}, ${root} [data-theme='dark']`,
        light: `${root}[data-theme='light'], ${root} [data-theme='light']`,
        auto: `${root}:not([data-theme])`,
    };
};

const parse = (css) => {
    const source = css.replace(/\/\*[\s\S]*?\*\//g, ''); // comments hold braces
    // Innermost blocks only, so a rule inside @media is keyed by its selector.
    const blocks = new Map(
        [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => [
            sel.replace(/\s+/g, ' ').trim(),
            Object.fromEntries(
                [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(
                    ([, name, value]) => [
                        name,
                        value.replace(/\s+/g, ' ').trim(),
                    ],
                ),
            ),
        ]),
    );
    const styles = [
        'default',
        ...new Set(
            [...source.matchAll(/data-style='([\w-]+)'/g)].map((m) => m[1]),
        ),
    ];
    return { blocks, styles };
};

/** { style: { dark, light } }, each with everything that applies to it. */
export const readStyles = (css) => {
    const { blocks, styles } = parse(css);
    const base = selectors('default');
    return Object.fromEntries(
        styles.map((style) => {
            const own = selectors(style);
            const theme = (mode) => ({
                ...blocks.get(base.constants),
                ...blocks.get(base[mode]),
                ...blocks.get(own.constants),
                ...blocks.get(own[mode]),
            });
            return [style, { dark: theme('dark'), light: theme('light') }];
        }),
    );
};

export const checkTokens = (css) => {
    const { blocks, styles } = parse(css);
    const names = (o) => Object.keys(o).sort().join('\n');
    const get = (selector) => {
        const block = blocks.get(selector);
        if (!block) throw new Error(`tokens.css: missing "${selector}"`);
        return block;
    };
    const base = selectors('default');
    const themed = Object.keys(get(base.dark));
    const constants = get(base.constants);

    for (const style of styles) {
        const own = selectors(style);
        const [dark, light, auto] = [own.dark, own.light, own.auto].map(get);
        if (names(dark) !== names(light) || themed.some((n) => !(n in dark)))
            throw new Error(
                `tokens.css: ${style} dark and light must define the same tokens, with every default theme token`,
            );
        if (JSON.stringify(light) !== JSON.stringify(auto))
            throw new Error(
                `tokens.css: ${style} prefers-color-scheme block differs from its light block`,
            );
        const invented = [
            ...Object.keys(blocks.get(own.constants) ?? {}),
            ...Object.keys(dark).filter((n) => !themed.includes(n)),
        ].filter((n) => !(n in constants));
        if (invented.length)
            throw new Error(
                `tokens.css: ${style} adds tokens the default lacks: ${invented}`,
            );
    }
};

if (process.argv[1] === fileURLToPath(import.meta.url))
    checkTokens(
        readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8'),
    );
