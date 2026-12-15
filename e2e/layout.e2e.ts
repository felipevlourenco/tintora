// Each check guards a layout bug this library has really had, one that passed
// every unit test because jsdom has no layout.
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Opens a story and waits until it is on screen and still: `load` comes before
 * Storybook draws it, and a late web font moves things a pixel or two, which a
 * popup measured before the swap would not follow.
 */
const open = async (page: Page, id: string, theme?: 'light' | 'dark') => {
    await page.goto(
        `/iframe.html?id=${id}&viewMode=story${theme ? `&globals=theme:${theme}` : ''}`,
    );
    await page.locator('body.sb-show-main').waitFor();
    await page.locator('#storybook-root > *').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
};

const rect = (locator: Locator) =>
    locator.evaluate((el) => {
        const { top, bottom, left, right, width, height } =
            el.getBoundingClientRect();
        return { top, bottom, left, right, width, height };
    });

/**
 * Makes the trigger wider than any popup's own minimum width (Menu's is 180px),
 * so a popup that ignores the trigger's width shows up as narrower than it.
 */
const widen = (locator: Locator) =>
    locator.evaluate((el) => ((el as HTMLElement).style.width = '360px'));

/** Pins an element to the bottom-left corner, so a popup has no room below. */
const pinToBottom = (locator: Locator) =>
    locator.evaluate((el) =>
        Object.assign((el as HTMLElement).style, {
            position: 'fixed',
            left: '16px',
            bottom: '16px',
        }),
    );

test.describe('Rating', () => {
    test('filled stars are as big as the track stars, so they sit on top of them', async ({
        page,
    }) => {
        // A flex item shrinks by default, and the fill is narrower than its stars.
        await open(page, 'components-rating--fractions');
        const widths = await page
            .locator('.tintora-rating__stars')
            .evaluateAll((els) =>
                els.map((el) => {
                    const of = (selector: string) =>
                        [...el.querySelectorAll(selector)].map(
                            (star) =>
                                Math.round(
                                    star.getBoundingClientRect().width * 100,
                                ) / 100,
                        );
                    return {
                        track: of('.tintora-rating__track > svg'),
                        fill: of('.tintora-rating__fill > svg'),
                    };
                }),
            );
        expect(widths.length).toBeGreaterThan(1);
        for (const { track, fill } of widths) expect(fill).toEqual(track);
    });
});

test.describe('Textarea', () => {
    test('fills its container instead of the browser default width', async ({
        page,
    }) => {
        await open(page, 'components-textarea--default');
        const field = page.locator('.tintora-textarea__field');
        const container = page.locator('.tintora-textarea').locator('..');
        const [f, c] = await Promise.all([rect(field), rect(container)]);
        expect(c.width).toBeGreaterThan(200);
        expect(f.width).toBeCloseTo(c.width, 0);
    });
});

test.describe('FileUpload', () => {
    test('long file names wrap instead of pushing the field past a phone screen', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await open(page, 'components-fileupload--invalid');
        // The story drops its files after the first paint.
        await page
            .locator('.tintora-fileupload__feedback > span')
            .first()
            .waitFor();
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        const [zone, button] = await Promise.all([
            rect(page.locator('.tintora-fileupload__zone')),
            rect(page.locator('.tintora-fileupload__zone .tintora-button')),
        ]);
        expect(button.left).toBeGreaterThanOrEqual(zone.left);
        expect(button.right).toBeLessThanOrEqual(zone.right);
    });

    test('the zone stacks icon, title, "or" line, button and description, centred', async ({
        page,
    }) => {
        await open(page, 'components-fileupload--default');
        const parts = await Promise.all(
            [
                '.tintora-fileupload__icon',
                '.tintora-fileupload__title',
                '.tintora-fileupload__or',
                '.tintora-button',
                '.tintora-fileupload__description',
            ].map((selector) =>
                rect(page.locator(`.tintora-fileupload__zone ${selector}`)),
            ),
        );
        const zone = await rect(page.locator('.tintora-fileupload__zone'));
        parts
            .slice(1)
            .forEach((part, i) =>
                expect(part.top).toBeGreaterThanOrEqual(parts[i].bottom - 1),
            );
        for (const part of parts)
            expect(part.left + part.width / 2).toBeCloseTo(
                zone.left + zone.width / 2,
                0,
            );
    });

    test('the browse button shows the keyboard focus that the hidden input has', async ({
        page,
    }) => {
        await open(page, 'components-fileupload--single-pdf');
        await page.keyboard.press('Tab');
        await expect(page.locator('.tintora-fileupload__input')).toBeFocused();
        const outline = await page
            .locator('.tintora-fileupload__zone .tintora-button')
            .evaluate((el) => {
                const { outlineStyle, outlineWidth } = getComputedStyle(el);
                return { outlineStyle, outlineWidth };
            });
        expect(outline.outlineStyle).toBe('solid');
        expect(outline.outlineWidth).toBe('2px');
    });

    test('a file dragged over the zone closes up its dashes, not just its colour', async ({
        page,
    }) => {
        await open(page, 'components-fileupload--drag-active');
        const zone = page.locator('.tintora-fileupload__zone');
        await expect(zone).toHaveClass(/--active/);
        await expect(zone).toHaveCSS('border-top-style', 'solid');
        await open(page, 'components-fileupload--single-pdf');
        await expect(page.locator('.tintora-fileupload__zone')).toHaveCSS(
            'border-top-style',
            'dashed',
        );
    });

    test('the input is out of the form it sits in, so the form can still submit', async ({
        page,
    }) => {
        await open(page, 'components-fileupload--with-error');
        const owned = await page.evaluate(() => {
            const input = document.querySelector<HTMLInputElement>(
                '.tintora-fileupload__input',
            )!;
            const field = input.closest('.tintora-fileupload')!;
            const form = document.createElement('form');
            field.before(form);
            form.append(field);
            return { form: input.form, valid: form.checkValidity() };
        });
        expect(owned).toEqual({ form: null, valid: true });
    });
});

test.describe('FileItem', () => {
    test('a long name is cut with an ellipsis and never pushes the actions out of a 280px row', async ({
        page,
    }) => {
        await open(page, 'components-fileitem--narrow');
        const row = await rect(page.locator('.tintora-file-item'));
        const name = page.locator('.tintora-file-item__name');
        const [n, actions] = await Promise.all([
            rect(name),
            rect(page.locator('.tintora-file-item__actions')),
        ]);
        expect(row.width).toBeCloseTo(280, 0);
        expect(actions.right).toBeLessThanOrEqual(row.right + 0.5);
        expect(n.right).toBeLessThanOrEqual(actions.left);
        const cut = await name.evaluate(
            (el) => el.scrollWidth > el.clientWidth,
        );
        expect(cut).toBe(true);
        await expect(name).toHaveCSS('text-overflow', 'ellipsis');
    });

    test('the progress bar fills the width between the icon and the actions', async ({
        page,
    }) => {
        await open(page, 'components-fileitem--uploading');
        const [body, bar] = await Promise.all([
            rect(page.locator('.tintora-file-item__body')),
            rect(page.locator('.tintora-progress-bar')),
        ]);
        expect(bar.width).toBeCloseTo(body.width, 0);
    });
});

test.describe('FileList', () => {
    test('rows stack and nothing scrolls sideways on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await open(page, 'components-filelist--long-names');
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        const tops = await page
            .locator('.tintora-file-list__item')
            .evaluateAll((els) =>
                els.map((el) => el.getBoundingClientRect().top),
            );
        expect(tops).toEqual([...tops].sort((a, b) => a - b));
        expect(new Set(tops).size).toBe(tops.length);
    });
});

test.describe('FilePreview', () => {
    const openPreview = async (page: Page, id: string) => {
        await open(page, id);
        await page.getByRole('button').first().click();
        await page.locator('dialog[open]').waitFor();
        await page.evaluate(() => document.fonts.ready);
        // The dialog fades and scales in; measure once it is still.
        await page.waitForTimeout(300);
    };

    test('fits the viewport, and only the content scrolls while the title, close button and toolbar stay', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openPreview(page, 'components-filepreview--large-scrollable');
        const dialog = page.locator('dialog[open]');
        const d = await rect(dialog);
        expect(d.top).toBeGreaterThanOrEqual(0);
        expect(d.bottom).toBeLessThanOrEqual(800);
        expect(d.height).toBeGreaterThan(700);
        const scroll = page.locator('.tintora-file-preview__body');
        const [close, tools, before] = [
            rect(dialog.getByRole('button', { name: 'Close' })),
            rect(page.locator('.tintora-file-preview__toolbar')),
            scroll.evaluate((el) => el.scrollHeight - el.clientHeight),
        ];
        expect(await before).toBeGreaterThan(1000);
        await scroll.evaluate((el) => (el.scrollTop = 2000));
        const after = await Promise.all([
            rect(dialog.getByRole('button', { name: 'Close' })),
            rect(page.locator('.tintora-file-preview__toolbar')),
        ]);
        expect(after[0].top).toBe((await close).top);
        expect(after[1].top).toBe((await tools).top);
        const dialogScrolls = await dialog.evaluate(
            (el) => el.scrollHeight > el.clientHeight,
        );
        expect(dialogScrolls).toBe(false);
    });

    test('goes edge to edge on a phone, and a long file name wraps clear of the close button', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await openPreview(page, 'components-filepreview--long-filename');
        const dialog = page.locator('dialog[open]');
        const [d, title, close] = await Promise.all([
            rect(dialog),
            rect(dialog.getByRole('heading', { level: 2 })),
            rect(dialog.getByRole('button', { name: 'Close' })),
        ]);
        expect([d.left, d.top, d.width, d.height]).toEqual([0, 0, 375, 667]);
        // The heading's box keeps room for the close button in its padding.
        const padding = await dialog
            .getByRole('heading', { level: 2 })
            .evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
        expect(title.right - padding).toBeLessThanOrEqual(close.left);
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
    });

    test('Escape closes it and focus goes back to the button that opened it', async ({
        page,
    }) => {
        await openPreview(page, 'components-filepreview--mock-document');
        await page.keyboard.press('Escape');
        await expect(page.locator('dialog[open]')).toHaveCount(0);
        await expect(page.getByRole('button').first()).toBeFocused();
    });

    test('the loading and failed states sit in the middle of the preview', async ({
        page,
    }) => {
        await openPreview(page, 'components-filepreview--failed');
        const [body, state] = await Promise.all([
            rect(page.locator('.tintora-file-preview__body')),
            rect(
                page.locator(
                    '.tintora-file-preview__state .tintora-empty-state',
                ),
            ),
        ]);
        expect(state.left + state.width / 2).toBeCloseTo(
            body.left + body.width / 2,
            0,
        );
        expect(state.top).toBeGreaterThan(body.top);
        expect(state.bottom).toBeLessThan(body.bottom);
    });
});

test.describe('AttachmentIndicator', () => {
    test('is a 44px touch target without making its table row taller', async ({
        page,
    }) => {
        await open(page, 'components-attachmentindicator--in-table');
        const buttons = page.locator(
            '.tintora-button.tintora-attachment-indicator',
        );
        const first = buttons.first();
        const hit = await first.evaluate((el) => {
            const after = getComputedStyle(el, '::after');
            return {
                top: parseFloat(after.top),
                bottom: parseFloat(after.bottom),
                height: el.getBoundingClientRect().height,
            };
        });
        expect(hit.height).toBe(24);
        expect(hit.height - hit.top - hit.bottom).toBeGreaterThanOrEqual(44);
        // Rows with and without a button are the same height.
        const rows = await page
            .locator('#storybook-root tbody tr')
            .evaluateAll((els) =>
                els.map((el) => Math.round(el.getBoundingClientRect().height)),
            );
        expect(Math.max(...rows) - Math.min(...rows)).toBeLessThanOrEqual(1);
    });

    test('the button and the static form are the same chip, 40px or 24px', async ({
        page,
    }) => {
        await open(page, 'components-attachmentindicator--sizes');
        const sizes = await page
            .locator('#storybook-root .tintora-attachment-indicator')
            .evaluateAll((els) =>
                els.map((el) => {
                    const { width, height } = el.getBoundingClientRect();
                    return [el.tagName, width, height];
                }),
            );
        // Stories: medium button, small button, medium static, small static.
        expect(sizes.map(([, , h]) => h)).toEqual([40, 24, 40, 24]);
        expect(sizes[0][1]).toBe(sizes[2][1]);
        expect(sizes[1][1]).toBe(sizes[3][1]);
    });

    test('the count changing from one digit to two does not move the icon', async ({
        page,
    }) => {
        await open(page, 'components-attachmentindicator--interactive');
        const icon = page.locator(
            '.tintora-attachment-indicator .tintora-button__icon',
        );
        const before = await rect(icon);
        await page.locator('.tintora-attachment-indicator').evaluate((el) => {
            el.lastChild!.textContent = '33';
        });
        const after = await rect(icon);
        expect(after.left).toBe(before.left);
    });

    test('is the Popover trigger, opens the panel under itself and gets focus back on Esc', async ({
        page,
    }) => {
        await open(page, 'components-attachmentindicator--with-popover');
        const trigger = page.getByRole('button', { name: '3 attachments' });
        await trigger.click();
        const panel = page.getByRole('dialog', { name: 'Attachments' });
        await expect(panel).toBeVisible();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        const [t, p] = await Promise.all([rect(trigger), rect(panel)]);
        expect(p.top).toBeGreaterThanOrEqual(t.bottom);
        await page.keyboard.press('Escape');
        await expect(panel).toHaveCount(0);
        await expect(trigger).toBeFocused();
    });
});

test.describe('MediaCard', () => {
    test('cards in a grid share a row instead of collapsing to one column', async ({
        page,
    }) => {
        await open(page, 'components-mediacard--grid');
        const tops = await page
            .locator('.tintora-media-card')
            .evaluateAll((els) =>
                els.map((el) => Math.round(el.getBoundingClientRect().top)),
            );
        expect(tops.length).toBeGreaterThan(1);
        expect(tops.filter((top) => top === tops[0]).length).toBeGreaterThan(1);
    });
});

test.describe('MediaCarousel', () => {
    test('shows thumbnails on a wide screen and hides them on a phone', async ({
        page,
    }) => {
        const thumbnails = page.locator('.tintora-media-carousel__thumbnails');
        await open(page, 'components-mediacarousel--default');
        await expect(thumbnails).toBeVisible();

        await page.setViewportSize({ width: 375, height: 812 });
        await expect(thumbnails).toBeHidden();
        // The stage and its arrows stay.
        await expect(page.getByRole('button', { name: 'Next' })).toBeAttached();
    });
});

test.describe('Stepper', () => {
    const labels = (page: Page) =>
        page.locator('.tintora-stepper__step').evaluateAll((steps) =>
            steps.map((step) => ({
                current: step.getAttribute('aria-current') === 'step',
                width: step
                    .querySelector('.tintora-stepper__label')!
                    .getBoundingClientRect().width,
            })),
        );

    test('shows every label on a wide screen', async ({ page }) => {
        await open(page, 'components-stepper--default');
        for (const { width } of await labels(page)) {
            expect(width).toBeGreaterThan(20);
        }
    });

    test('keeps only the current label on screen on a phone', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await open(page, 'components-stepper--default');
        const steps = await labels(page);
        expect(steps.some((step) => step.current)).toBe(true);
        for (const { current, width } of steps) {
            if (current) expect(width).toBeGreaterThan(20);
            // Clipped, not display:none, so a screen reader still reads it.
            else expect(width).toBeLessThanOrEqual(1);
        }
    });
});

// Menu, Select and Combobox all open a popup under their trigger.
const dropdowns = [
    {
        name: 'Menu',
        story: 'components-menu--default',
        root: '.tintora-menu-root',
        anchor: '[aria-haspopup="menu"]',
        popup: '[role="menu"]',
        open: (page: Page) => page.locator('[aria-haspopup="menu"]').click(),
    },
    {
        name: 'Select',
        story: 'components-select--default',
        root: '.tintora-select',
        anchor: '[role="combobox"]',
        popup: '[role="listbox"]',
        open: (page: Page) => page.locator('[role="combobox"]').click(),
    },
    {
        name: 'Combobox',
        story: 'components-combobox--default',
        root: '.tintora-combobox',
        anchor: 'input[role="combobox"]',
        popup: '[role="listbox"]',
        open: (page: Page) => page.locator('input[role="combobox"]').click(),
    },
];

for (const dropdown of dropdowns) {
    test.describe(`${dropdown.name} popup`, () => {
        test('opens just under its trigger, at least as wide', async ({
            page,
        }) => {
            await open(page, dropdown.story);
            await widen(page.locator(dropdown.anchor));
            await dropdown.open(page);
            const popup = page.locator(dropdown.popup);
            await expect(popup).toBeVisible();
            const [a, p] = await Promise.all([
                rect(page.locator(dropdown.anchor)),
                rect(popup),
            ]);
            expect(p.top).toBeCloseTo(a.bottom + 4, 0);
            expect(p.left).toBeCloseTo(a.left, 0);
            expect(p.width).toBeGreaterThanOrEqual(a.width - 0.5);
        });

        test('opens above its trigger when there is no room below', async ({
            page,
        }) => {
            await open(page, dropdown.story);
            await pinToBottom(page.locator(dropdown.root).first());
            await dropdown.open(page);
            const popup = page.locator(dropdown.popup);
            await expect(popup).toBeVisible();
            const [a, p] = await Promise.all([
                rect(page.locator(dropdown.anchor)),
                rect(popup),
            ]);
            expect(p.bottom).toBeLessThanOrEqual(a.top);
            expect(p.top).toBeGreaterThanOrEqual(0);
        });

        test('follows its trigger when the page reflows while it is open', async ({
            page,
        }) => {
            // A late web font or image pushes the trigger down without a scroll
            // or a window resize, the only things a popup used to listen for.
            await open(page, dropdown.story);
            await dropdown.open(page);
            const popup = page.locator(dropdown.popup);
            await expect(popup).toBeVisible();
            await page
                .locator(dropdown.root)
                .first()
                .evaluate((el) => {
                    const spacer = document.createElement('div');
                    spacer.style.height = '48px';
                    el.parentElement?.insertBefore(spacer, el);
                });
            await expect
                .poll(async () => {
                    const [a, p] = await Promise.all([
                        rect(page.locator(dropdown.anchor)),
                        rect(popup),
                    ]);
                    return p.top - a.bottom;
                })
                .toBeCloseTo(4, 0);
        });
    });
}

test.describe('Menu', () => {
    test('lines up with the end of its trigger when aligned to the end', async ({
        page,
    }) => {
        await open(page, 'components-menu--aligned-to-the-end');
        await widen(page.locator('[aria-haspopup="menu"]'));
        await page.locator('[aria-haspopup="menu"]').click();
        const popup = page.locator('[role="menu"]');
        await expect(popup).toBeVisible();
        const [a, p] = await Promise.all([
            rect(page.locator('[aria-haspopup="menu"]')),
            rect(popup),
        ]);
        expect(p.right).toBeCloseTo(a.right, 0);
    });
});

test.describe('Tooltip', () => {
    // A tooltip is the inverse of its page, so "auto" is dark on a light page.
    const LIGHT = 'rgb(251, 250, 249)';
    const DARK = 'rgb(42, 40, 39)';

    for (const theme of ['dark', 'light'] as const) {
        test(`a fixed tone keeps its colour on a ${theme} page, and auto follows the page`, async ({
            page,
        }) => {
            await open(page, 'components-tooltip--tones', theme);
            await expect(page.locator('[role="tooltip"]')).toHaveCount(3);
            const background = (name: string) =>
                page
                    .locator('[role="tooltip"]', { hasText: name })
                    .evaluate((el) => getComputedStyle(el).backgroundColor);
            expect(await background('Light')).toBe(LIGHT);
            expect(await background('Dark')).toBe(DARK);
            expect(await background('Auto')).toBe(
                theme === 'dark' ? LIGHT : DARK,
            );
        });
    }

    test('alignment lines the tooltip up with the trigger edge, on the right side', async ({
        page,
    }) => {
        // Tall enough that the screen edge cannot move any of the eight.
        await page.setViewportSize({ width: 1280, height: 900 });
        await open(page, 'components-tooltip--alignments');
        await expect(page.locator('[role="tooltip"]')).toHaveCount(8);
        const near = (a: number, b: number) =>
            expect(Math.abs(a - b)).toBeLessThan(1);

        for (const placement of [
            'top-start',
            'top-end',
            'bottom-start',
            'bottom-end',
            'left-start',
            'left-end',
            'right-start',
            'right-end',
        ]) {
            const trigger = page.getByRole('button', { name: placement });
            const tooltip = trigger.locator(
                'xpath=following-sibling::*[@role="tooltip"]',
            );
            const [t, p] = await Promise.all([rect(trigger), rect(tooltip)]);
            const [side, align] = placement.split('-');

            if (side === 'top') expect(p.bottom).toBeLessThanOrEqual(t.top);
            if (side === 'bottom')
                expect(p.top).toBeGreaterThanOrEqual(t.bottom);
            if (side === 'left') expect(p.right).toBeLessThanOrEqual(t.left);
            if (side === 'right')
                expect(p.left).toBeGreaterThanOrEqual(t.right);

            if (side === 'top' || side === 'bottom') {
                near(
                    align === 'start' ? p.left : p.right,
                    align === 'start' ? t.left : t.right,
                );
            } else {
                near(
                    align === 'start' ? p.top : p.bottom,
                    align === 'start' ? t.top : t.bottom,
                );
            }
        }
    });

    test('a rich tooltip puts its icon beside the text, not above it', async ({
        page,
    }) => {
        await open(page, 'components-tooltip--rich-with-icon');
        const tooltip = page.locator('[role="tooltip"]');
        await expect(tooltip).toBeVisible();
        const [icon, title, text] = await Promise.all([
            rect(tooltip.locator('.tintora-tooltip__icon')),
            rect(tooltip.locator('.tintora-tooltip__title')),
            rect(tooltip.locator('.tintora-tooltip__text')),
        ]);
        expect(icon.right).toBeLessThanOrEqual(title.left);
        // Level with the title, and the text lines up under it.
        expect(Math.abs(icon.top - title.top)).toBeLessThan(6);
        expect(Math.abs(text.left - title.left)).toBeLessThan(1);
    });

    test('without an arrow it has none and sits closer to the trigger', async ({
        page,
    }) => {
        await open(page, 'components-tooltip--no-arrow');
        const tooltip = page.locator('[role="tooltip"]');
        await expect(tooltip).toBeVisible();
        const [t, p, arrow] = await Promise.all([
            rect(page.getByRole('button', { name: 'Hover me' })),
            rect(tooltip),
            tooltip.evaluate((el) => getComputedStyle(el, '::before').display),
        ]);
        expect(arrow).toBe('none');
        expect(p.top - t.bottom).toBeCloseTo(6, 0);
    });
});

test.describe('SpeedDial', () => {
    test('centres each item icon on the button, in all four corners', async ({
        page,
    }) => {
        // Without the entrance, items are measured where they end up.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, 'components-speeddial--corners');
        // `display: flex` on the list must not beat its hidden attribute.
        await expect(
            page.locator('.tintora-speed-dial__list').first(),
        ).toBeHidden();

        for (const edge of ['top', 'bottom']) {
            for (const side of ['start', 'end']) {
                const dial = page.locator(
                    `.tintora-speed-dial--${edge}-${side}`,
                );
                await dial.locator('.tintora-fab').click();
                const button = await rect(dial.locator('.tintora-fab'));
                const icons = dial.locator('.tintora-speed-dial__icon');
                await expect(icons).toHaveCount(2);
                for (const icon of await icons.all()) {
                    const box = await rect(icon);
                    expect(box.left + box.width / 2).toBeCloseTo(
                        button.left + button.width / 2,
                        0,
                    );
                    // Items open away from the edge the button sits on.
                    if (edge === 'top') {
                        expect(box.top).toBeGreaterThan(button.bottom);
                    } else {
                        expect(box.bottom).toBeLessThan(button.top);
                    }
                }
            }
        }
    });
});

test.describe('DateInput', () => {
    const trigger = (page: Page) =>
        page.getByRole('button', { name: 'Open calendar' });

    test('anchors below the field and clamps against the desktop viewport', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 800, height: 900 });
        await open(page, 'components-dateinput--filled');
        const field = page.locator('.tintora-date-input');
        await field.evaluate((el) =>
            Object.assign((el as HTMLElement).style, {
                position: 'fixed',
                top: '16px',
                left: '16px',
            }),
        );
        await trigger(page).click();
        const dialog = page.getByRole('dialog', { name: 'Choose a date' });
        await expect(dialog).toHaveClass(/tintora-popover--bottom/);
        expect((await rect(dialog)).top).toBeGreaterThan(
            (await rect(field)).bottom,
        );
        expect((await rect(dialog)).left).toBeCloseTo((await rect(field)).left);
        await page.keyboard.press('Escape');
        await field.evaluate((el) =>
            Object.assign((el as HTMLElement).style, {
                top: 'auto',
                bottom: '16px',
                left: 'auto',
                right: '16px',
            }),
        );
        await trigger(page).click();
        await expect(dialog).toHaveClass(/tintora-popover--top/);
        expect((await rect(dialog)).bottom).toBeLessThan(
            (await rect(field)).top,
        );
        expect((await rect(dialog)).right).toBeLessThanOrEqual(792);
    });

    test('opens inside a clipping ancestor and dismisses before the parent modal', async ({
        page,
    }) => {
        await open(page, 'components-dateinput--nested-modal');
        await page.getByRole('button', { name: 'Edit invoice' }).click();
        await trigger(page).click();
        const popup = page.getByRole('dialog', { name: 'Choose a date' });
        await expect(popup).toBeVisible();
        const selected = popup.getByRole('button', { name: /11 March 2027/ });
        await expect(selected).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(popup).toBeHidden();
        await expect(
            page.getByRole('dialog', { name: 'Edit invoice' }),
        ).toBeVisible();
        await expect(trigger(page)).toBeFocused();
        await trigger(page).click();
        await popup.getByRole('button', { name: /12 March 2027/ }).click();
        await expect(
            page.getByRole('textbox', { name: 'Payment deadline' }),
        ).toHaveValue('12/03/2027');
    });

    for (const zoom of [100, 200]) {
        test(`reflows at 320px with ${zoom}% text zoom and keeps keyboard focus in the modal`, async ({
            page,
        }) => {
            await page.setViewportSize({ width: 320, height: 540 });
            await open(page, 'components-dateinput--filled');
            await page.evaluate((percent) => {
                document.documentElement.style.fontSize = `${percent}%`;
            }, zoom);
            await trigger(page).click();
            const dialog = page.getByRole('dialog', { name: 'Choose a date' });
            await expect(dialog).toBeVisible();
            await expect(page.locator('dialog:modal')).toHaveCount(1);
            const grid = dialog.getByRole('grid');
            const calendar = await rect(grid);
            const viewport = await rect(dialog);
            expect(calendar.left).toBeGreaterThanOrEqual(0);
            expect(calendar.right).toBeLessThanOrEqual(320);
            expect(viewport.left).toBeGreaterThanOrEqual(0);
            expect(viewport.right).toBeLessThanOrEqual(320);
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBe(320);
            const selected = dialog.getByRole('button', {
                name: /11 March 2027/,
            });
            await expect(selected).toBeFocused();
            expect((await rect(selected)).width).toBeGreaterThanOrEqual(43);
            for (let i = 0; i < 10; i++) {
                await page.keyboard.press('Tab');
                expect(
                    await page.evaluate(
                        () =>
                            document.activeElement === document.body ||
                            Boolean(
                                document.activeElement?.closest('dialog:modal'),
                            ),
                    ),
                ).toBe(true);
            }
            await selected.focus();
            await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(trigger(page)).toBeFocused();
        });
    }

    test('uses native constraints and submits ISO through click, Enter and requestSubmit', async ({
        page,
    }) => {
        await open(page, 'components-dateinput--controlled');
        const field = page.getByRole('textbox', { name: 'Payment deadline' });
        const submitted = page.getByLabel('Submitted date');
        await field.fill('29/02/1900');
        await page.getByRole('button', { name: 'Save' }).click();
        await expect(submitted).toHaveCount(0);
        await field.fill('29/02/2000');
        await page.getByRole('button', { name: 'Save' }).click();
        await expect(submitted).toHaveText('2000-02-29');
        await field.fill('31/12/2027');
        await field.press('Enter');
        await expect(submitted).toHaveText('2027-12-31');
        await field.fill('01/01/2028');
        await field.evaluate((input: HTMLInputElement) =>
            input.form?.requestSubmit(),
        );
        await expect(submitted).toHaveText('2028-01-01');
    });
});
