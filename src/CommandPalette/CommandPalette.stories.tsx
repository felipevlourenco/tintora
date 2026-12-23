import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import {
    CommandPalette,
    type CommandPaletteItem,
    type CommandPaletteProps,
} from './CommandPalette';

const items: CommandPaletteItem[] = [
    { value: 'new', label: 'New workout', group: 'Actions', hint: '⌘N' },
    { value: 'log', label: 'Log a meal', group: 'Actions' },
    {
        value: 'export',
        label: 'Export data',
        group: 'Actions',
        disabled: true,
    },
    { value: 'home', label: 'Home', group: 'Go to' },
    { value: 'history', label: 'History', group: 'Go to' },
    {
        value: 'settings',
        label: 'Settings',
        group: 'Go to',
        keywords: ['preferences'],
    },
].map((item) => ({ ...item, onSelect: () => {} }));

/** Holds `open`, as an app would, and shows what was picked. */
function Demo(args: CommandPaletteProps) {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState<string>();
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Button variant="secondary" onClick={() => setOpen(true)}>
                Open the palette
            </Button>
            <span
                style={{
                    font: 'var(--tintora-font-caption)',
                    color: 'var(--tintora-text-muted)',
                }}
            >
                picked: {picked ?? 'nothing'}
            </span>
            <CommandPalette
                {...args}
                open={open}
                onOpenChange={setOpen}
                items={args.items.map((item) => ({
                    ...item,
                    onSelect: () => setPicked(item.label),
                }))}
            />
        </div>
    );
}

const meta = {
    title: 'Components/CommandPalette',
    component: CommandPalette,
    tags: ['autodocs'],
    args: {
        label: 'Command palette',
        placeholder: 'Type a command or search',
        items,
        open: false,
        onOpenChange: () => {},
    },
    render: (args) => <Demo {...args} />,
} satisfies Meta<typeof CommandPalette>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Press Cmd+K on a Mac or Ctrl+K elsewhere. Items are grouped, disabled ones
 * are skipped, and "preferences" finds Settings through its keywords.
 */
export const Default: Story = {};

/** `shortcut={false}` turns Cmd/Ctrl+K off; every string can be translated. */
export const Translated: Story = {
    args: {
        shortcut: false,
        label: 'Paleta de comandos',
        placeholder: 'Digite um comando',
        emptyLabel: 'Nenhum resultado',
        closeLabel: 'Fechar',
    },
};
