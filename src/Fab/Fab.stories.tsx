import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Menu } from '../Menu/Menu';
import { MenuItem } from '../Menu/MenuItem';
import { Popover } from '../Popover/Popover';
import { Fab } from './Fab';

const Plus = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
    >
        <path d="M12 5v14M5 12h14" />
    </svg>
);

const meta = {
    title: 'Components/Fab',
    component: Fab,
    tags: ['autodocs'],
    args: {
        'aria-label': 'Create',
        icon: <Plus />,
        // Inside the story's frame, so the docs page does not pile them up.
        absolute: true,
    },
    decorators: [
        (Story, { args }) => (
            <div
                style={
                    args.absolute
                        ? {
                              position: 'relative',
                              height: 280,
                              border: '1px dashed var(--tintora-line-strong)',
                              borderRadius: 'var(--tintora-radius-20)',
                          }
                        : { minHeight: 240 }
                }
            >
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof Fab>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** `position` picks the corner; `start` and `end` follow the text direction. */
export const Corners: Story = {
    render: (args) => (
        <>
            {(
                ['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const
            ).map((position) => (
                <Fab
                    key={position}
                    {...args}
                    position={position}
                    aria-label={`Create, ${position}`}
                />
            ))}
        </>
    ),
};

/**
 * As a `Menu` trigger, for a list of actions. Pinned to the screen (the
 * default), so the menu has no room below and opens upwards.
 */
export const WithMenu: Story = {
    args: { absolute: false },
    // A frame of its own on the docs page, so "the screen" is the story.
    parameters: { docs: { story: { inline: false, iframeHeight: 280 } } },
    render: (args) => (
        <Menu aria-label="Create" align="end" trigger={<Fab {...args} />}>
            <MenuItem>New order</MenuItem>
            <MenuItem>New customer</MenuItem>
        </Menu>
    ),
};

function PopoverDemo(args: React.ComponentProps<typeof Fab>) {
    const [open, setOpen] = useState(false);
    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            title="Opening hours"
            placement="top"
            trigger={<Fab {...args} aria-label="Opening hours" />}
        >
            Monday to Friday, 9:00 to 18:00.
        </Popover>
    );
}

/** As a `Popover` trigger, for a panel of content. */
export const WithPopover: Story = {
    render: (args) => <PopoverDemo {...args} />,
};
