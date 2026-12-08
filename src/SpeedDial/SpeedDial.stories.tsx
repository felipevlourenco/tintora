import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import { SpeedDial } from './SpeedDial';
import { SpeedDialItem } from './SpeedDialItem';

const Icon = ({ d }: { d: string }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d={d} />
    </svg>
);
const plus = <Icon d="M12 5v14M5 12h14" />;
const help = <Icon d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7v.5M12 18v.01" />;
const cart = <Icon d="M4 5h2l2 11h10l2-8H7M10 20v.01M17 20v.01" />;
const user = (
    <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0" />
);
const upload = <Icon d="M12 16V5m-4 4 4-4 4 4M5 20h14" />;
const clock = <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2" />;
const phone = <Icon d="M7 3h10v18H7zM11 18h2" />;
const down = <Icon d="M6 9l6 6 6-6" />;

const Frame = ({
    height = 360,
    children,
}: {
    height?: number;
    children: ReactNode;
}) => (
    <div
        style={{
            position: 'relative',
            height,
            border: '1px dashed var(--tintora-line-strong)',
            borderRadius: 'var(--tintora-radius-20)',
        }}
    >
        {children}
    </div>
);

const meta = {
    title: 'Components/SpeedDial',
    component: SpeedDial,
    tags: ['autodocs'],
    args: {
        'aria-label': 'Create',
        icon: plus,
        children: null,
        // Inside the story's frame, so the docs page does not pile them up.
        absolute: true,
    },
    // Without a render function, Storybook passes no children.
    render: (args) => (
        <Frame>
            <SpeedDial {...args}>
                <SpeedDialItem
                    icon={cart}
                    label="New order"
                    onSelect={() => {}}
                />
                <SpeedDialItem
                    icon={user}
                    label="New customer"
                    onSelect={() => {}}
                />
                <SpeedDialItem
                    icon={upload}
                    label="Upload file"
                    onSelect={() => {}}
                />
            </SpeedDial>
        </Frame>
    ),
} satisfies Meta<typeof SpeedDial>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Items with `onSelect` are buttons. Choosing one closes the dial. */
export const Actions: Story = {};

/** Items without `onSelect` are cards that only inform. */
export const Information: Story = {
    args: { 'aria-label': 'Store details', icon: help },
    render: (args) => (
        <Frame>
            <SpeedDial {...args}>
                <SpeedDialItem
                    icon={clock}
                    label="Opening hours"
                    description="Monday to Friday, 9:00 to 18:00"
                />
                <SpeedDialItem
                    icon={phone}
                    label="Phone"
                    description="+351 210 000 000"
                />
                <SpeedDialItem label="Free returns within 30 days" />
            </SpeedDial>
        </Frame>
    ),
};

function MixedDemo(args: React.ComponentProps<typeof SpeedDial>) {
    const [last, setLast] = useState('nothing yet');
    return (
        <>
            <Frame>
                <SpeedDial {...args}>
                    <SpeedDialItem
                        icon={cart}
                        label="New order"
                        onSelect={() => setLast('New order')}
                    />
                    <SpeedDialItem
                        icon={user}
                        label="New customer"
                        onSelect={() => setLast('New customer')}
                    />
                    <SpeedDialItem
                        icon={clock}
                        label="Next delivery"
                        description="Today at 16:30"
                    />
                </SpeedDial>
            </Frame>
            <p style={{ font: 'var(--tintora-font-body)' }}>
                You chose: {last}
            </p>
        </>
    );
}

/** Actions and information in the same dial. */
export const Mixed: Story = { render: (args) => <MixedDemo {...args} /> };

/** Any `icon`, and any `openIcon` instead of the default ×. */
export const CustomIcons: Story = {
    args: { 'aria-label': 'Store details', icon: help, openIcon: down },
};

/** Items open away from the edge, and sit on the side away from it. */
export const Corners: Story = {
    render: (args) => (
        <Frame height={460}>
            {(
                ['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const
            ).map((position) => (
                <SpeedDial
                    key={position}
                    {...args}
                    position={position}
                    aria-label={`Create, ${position}`}
                >
                    <SpeedDialItem
                        icon={cart}
                        label="New order"
                        onSelect={() => {}}
                    />
                    <SpeedDialItem
                        icon={clock}
                        label="Next delivery"
                        description="Today at 16:30"
                    />
                </SpeedDial>
            ))}
        </Frame>
    ),
};
