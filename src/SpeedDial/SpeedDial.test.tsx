import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test-utils';
import { SpeedDial, type SpeedDialProps } from './SpeedDial';
import { SpeedDialItem } from './SpeedDialItem';

const onSelect = vi.fn();

const setup = (props: Partial<SpeedDialProps> = {}) =>
    render(
        <>
            <SpeedDial
                aria-label="Create"
                icon={<svg data-testid="icon" />}
                {...props}
            >
                <SpeedDialItem
                    icon={<svg />}
                    label="New order"
                    onSelect={onSelect}
                />
                <SpeedDialItem
                    label="Opening hours"
                    description="Mon to Fri, 9 to 18"
                />
            </SpeedDial>
            <button type="button">Outside</button>
        </>,
    );

const trigger = () => screen.getByRole('button', { name: 'Create' });
const action = () => screen.getByRole('button', { name: 'New order' });
const list = () => screen.queryByRole('list');
const open = async () => userEvent.click(trigger());

describe('SpeedDial', () => {
    it('is closed at first', () => {
        setup();
        expect(trigger()).toHaveAttribute('aria-expanded', 'false');
        expect(list()).toBeNull();
        expect(screen.queryByRole('button', { name: 'New order' })).toBeNull();
    });

    it('opens and closes from the button, and says so', async () => {
        const onOpenChange = vi.fn();
        setup({ onOpenChange });
        await open();
        expect(trigger()).toHaveAttribute('aria-expanded', 'true');
        expect(trigger()).toHaveAttribute('aria-controls', list()!.id);
        expect(onOpenChange).toHaveBeenLastCalledWith(true);
        await open();
        expect(list()).toBeNull();
        expect(onOpenChange).toHaveBeenLastCalledWith(false);
    });

    it('runs an action and closes, with focus back on the button', async () => {
        setup();
        await open();
        await userEvent.click(action());
        expect(onSelect).toHaveBeenCalledOnce();
        expect(list()).toBeNull();
        expect(trigger()).toHaveFocus();
    });

    it('shows an item without onSelect as information, not a button', async () => {
        setup();
        await open();
        expect(screen.getByText('Mon to Fri, 9 to 18')).toBeVisible();
        expect(
            screen.queryByRole('button', { name: /Opening hours/ }),
        ).toBeNull();
        await userEvent.click(screen.getByText('Opening hours'));
        expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    });

    it('lets Tab reach the actions', async () => {
        setup();
        await open();
        await userEvent.tab();
        expect(action()).toHaveFocus();
    });

    it('closes on Escape and returns focus to the button', async () => {
        setup();
        await open();
        await userEvent.tab();
        await userEvent.keyboard('{Escape}');
        expect(list()).toBeNull();
        expect(trigger()).toHaveFocus();
    });

    it('closes on a press outside', async () => {
        setup();
        await open();
        await userEvent.click(screen.getByRole('button', { name: 'Outside' }));
        expect(list()).toBeNull();
    });

    it('closes when focus tabs away, leaving focus where it went', async () => {
        setup();
        await open();
        await userEvent.tab();
        await userEvent.tab();
        expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
        expect(list()).toBeNull();
    });

    // Pressing plain content focuses the nearest focusable ancestor, such as a
    // <main tabindex="-1"> or a Modal, which is not the same as tabbing away.
    it('stays open on a press on information inside a focusable parent', async () => {
        render(
            <main tabIndex={-1}>
                <SpeedDial aria-label="Create" icon={<svg />}>
                    <SpeedDialItem label="Opening hours" />
                </SpeedDial>
            </main>,
        );
        await open();
        await userEvent.click(screen.getByText('Opening hours'));
        expect(screen.getByRole('main')).toHaveFocus();
        expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    });

    it('takes any icon, and swaps in a close icon or your own', () => {
        const { unmount } = setup();
        expect(screen.getByTestId('icon')).toBeInTheDocument();
        expect(
            trigger().querySelector('.tintora-speed-dial__swap-open svg'),
        ).toBeInTheDocument();
        unmount();
        setup({ openIcon: <svg data-testid="open-icon" /> });
        expect(screen.getByTestId('open-icon')).toBeInTheDocument();
    });

    it('pins the whole dial to a corner, not just the button', () => {
        const { container } = setup({ position: 'top-start', absolute: true });
        expect(container.firstElementChild).toHaveClass(
            'tintora-speed-dial--top-start',
            'tintora-fab-corner--top-start',
            'tintora-fab-corner--absolute',
        );
        expect(trigger()).not.toHaveClass('tintora-fab-corner');
    });

    it('has no accessibility violations when open', async () => {
        const { container } = setup();
        await open();
        await expectNoA11yViolations(container);
    });
});
