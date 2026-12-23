import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import {
    CommandPalette,
    type CommandPaletteItem,
    type CommandPaletteProps,
} from './CommandPalette';

const makeItems = (onSelect = vi.fn()): CommandPaletteItem[] => [
    {
        value: 'new',
        label: 'New workout',
        group: 'Create',
        hint: '⌘N',
        onSelect: () => onSelect('new'),
    },
    {
        value: 'profile',
        label: 'Open profile',
        group: 'Go to',
        keywords: ['account'],
        onSelect: () => onSelect('profile'),
    },
    {
        value: 'export',
        label: 'Export data',
        group: 'Create',
        disabled: true,
        onSelect: () => onSelect('export'),
    },
    {
        value: 'sao',
        label: 'São Paulo route',
        onSelect: () => onSelect('sao'),
    },
];

/** Holds `open`, as an app would. */
function Harness({
    startOpen = true,
    onOpenChange,
    ...props
}: Partial<CommandPaletteProps> & { startOpen?: boolean }) {
    const [open, setOpen] = useState(startOpen);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Search
            </button>
            <CommandPalette
                label="Commands"
                items={makeItems()}
                {...props}
                open={open}
                onOpenChange={(next) => {
                    onOpenChange?.(next);
                    setOpen(next);
                }}
            />
        </>
    );
}

const input = () => screen.getByRole('combobox', { name: 'Commands' });
const options = () => screen.queryAllByRole('option').map((o) => o.textContent);
const activeText = () =>
    document.getElementById(input().getAttribute('aria-activedescendant') ?? '')
        ?.textContent;
const isOpen = () => screen.queryByRole('dialog') !== null;
const ctrlK = (init: KeyboardEventInit = {}) =>
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true, ...init });

afterEach(() => {
    vi.restoreAllMocks();
});

describe('CommandPalette', () => {
    it('is a named dialog with the input focused', () => {
        render(<Harness />);
        expect(
            screen.getByRole('dialog', { name: 'Commands' }),
        ).toBeInTheDocument();
        expect(input()).toHaveFocus();
    });

    describe('shortcut', () => {
        it('toggles with Ctrl+K and stops the browser doing its own', () => {
            render(<Harness startOpen={false} />);
            expect(ctrlK()).toBe(false);
            expect(isOpen()).toBe(true);
            ctrlK();
            expect(isOpen()).toBe(false);
        });

        it('uses Cmd on a Mac, and leaves Ctrl+K to the text field', () => {
            vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
            render(<Harness startOpen={false} />);
            expect(ctrlK()).toBe(true);
            expect(isOpen()).toBe(false);
            ctrlK({ ctrlKey: false, metaKey: true });
            expect(isOpen()).toBe(true);
        });

        it('can be turned off', () => {
            render(<Harness startOpen={false} shortcut={false} />);
            expect(ctrlK()).toBe(true);
            expect(isOpen()).toBe(false);
        });

        it('leaves a key press the app already handled', () => {
            render(<Harness startOpen={false} />);
            const swallow = (e: Event) => e.preventDefault();
            document.body.addEventListener('keydown', swallow);
            ctrlK();
            document.body.removeEventListener('keydown', swallow);
            expect(isOpen()).toBe(false);
        });

        it('does not flicker while the keys are held', () => {
            render(<Harness />);
            ctrlK({ repeat: true });
            expect(isOpen()).toBe(true);
        });
    });

    describe('list', () => {
        it('gathers items under their group, ungrouped ones too', () => {
            render(<Harness />);
            expect(options()).toEqual([
                'New workout⌘N',
                'Export data',
                'Open profile',
                'São Paulo route',
            ]);
            expect(
                screen.getByRole('group', { name: 'Create' }),
            ).toBeInTheDocument();
        });

        it('filters on labels and keywords, ignoring case and accents', async () => {
            render(<Harness />);
            await userEvent.type(input(), 'SAO');
            expect(options()).toEqual(['São Paulo route']);
            await userEvent.clear(input());
            await userEvent.type(input(), 'account');
            expect(options()).toEqual(['Open profile']);
            expect(screen.queryByRole('group', { name: 'Create' })).toBeNull();
        });

        it('announces that nothing matches, with no list left behind', async () => {
            render(<Harness emptyLabel="Nada" />);
            await userEvent.type(input(), 'zzz');
            expect(screen.getByRole('status')).toHaveTextContent('Nada');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(input()).toHaveAttribute('aria-expanded', 'false');
            expect(input()).not.toHaveAttribute('aria-activedescendant');
        });
    });

    describe('keyboard and pointer', () => {
        it('moves with the arrows, skipping disabled items and stopping at the ends', async () => {
            render(<Harness />);
            expect(activeText()).toBe('New workout⌘N');
            await userEvent.keyboard('{ArrowUp}');
            expect(activeText()).toBe('New workout⌘N');
            await userEvent.keyboard('{ArrowDown}');
            expect(activeText()).toBe('Open profile');
            await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
            expect(activeText()).toBe('São Paulo route');
        });

        it('runs the active item once, after the dialog has closed', async () => {
            let openWhenRun: boolean | undefined;
            const onSelect = vi.fn(() => {
                openWhenRun = isOpen();
            });
            render(<Harness items={[{ value: 'a', label: 'Go', onSelect }]} />);
            await userEvent.keyboard('{Enter}');
            expect(onSelect).toHaveBeenCalledTimes(1);
            expect(openWhenRun).toBe(false);
            expect(isOpen()).toBe(false);
        });

        it('runs a clicked item, and ignores a disabled one', async () => {
            const onSelect = vi.fn();
            render(<Harness items={makeItems(onSelect)} />);
            await userEvent.click(
                screen.getByRole('option', { name: 'Export data' }),
            );
            expect(onSelect).not.toHaveBeenCalled();
            expect(isOpen()).toBe(true);
            await userEvent.click(
                screen.getByRole('option', { name: 'Open profile' }),
            );
            expect(onSelect).toHaveBeenCalledWith('profile');
            expect(isOpen()).toBe(false);
        });

        it('closes on Escape even with text typed', async () => {
            const onOpenChange = vi.fn();
            render(<Harness onOpenChange={onOpenChange} />);
            await userEvent.type(input(), 'open');
            await userEvent.keyboard('{Escape}');
            expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
            expect(isOpen()).toBe(false);
        });

        it('has a close button for touch, with a translatable name', async () => {
            render(<Harness closeLabel="Fechar" />);
            await userEvent.click(
                screen.getByRole('button', { name: 'Fechar' }),
            );
            expect(isOpen()).toBe(false);
        });
    });

    it('starts empty, on the first item, every time it opens', async () => {
        render(<Harness />);
        await userEvent.type(input(), 'sao');
        await userEvent.keyboard('{Escape}');
        await userEvent.click(screen.getByRole('button', { name: 'Search' }));
        expect(input()).toHaveValue('');
        expect(activeText()).toBe('New workout⌘N');
    });

    it('has no axe violations, with a list and without', async () => {
        const { container } = render(<Harness />);
        await expectNoA11yViolations(container);
        await userEvent.type(input(), 'zzz');
        await expectNoA11yViolations(container);
    });
});
