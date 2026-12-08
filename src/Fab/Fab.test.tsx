import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Menu } from '../Menu/Menu';
import { MenuItem } from '../Menu/MenuItem';
import { expectNoA11yViolations } from '../test-utils';
import { Fab } from './Fab';

const icon = <svg data-testid="icon" />;
const fab = () => screen.getByRole('button', { name: 'Create' });

describe('Fab', () => {
    it('is a button named by aria-label, with the icon hidden', () => {
        render(<Fab aria-label="Create" icon={icon} />);
        expect(fab()).toHaveAttribute('type', 'button');
        expect(screen.getByTestId('icon').parentElement).toHaveAttribute(
            'aria-hidden',
            'true',
        );
    });

    it('is pinned to the bottom end of the screen by default', () => {
        render(<Fab aria-label="Create" icon={icon} />);
        expect(fab()).toHaveClass(
            'tintora-fab-corner',
            'tintora-fab-corner--bottom-end',
        );
        expect(fab()).not.toHaveClass('tintora-fab-corner--absolute');
    });

    it.each(['bottom-start', 'top-end', 'top-start'] as const)(
        'can be pinned to %s, inside a positioned parent',
        (position) => {
            render(
                <Fab
                    aria-label="Create"
                    icon={icon}
                    position={position}
                    absolute
                />,
            );
            expect(fab()).toHaveClass(
                `tintora-fab-corner--${position}`,
                'tintora-fab-corner--absolute',
            );
        },
    );

    it('passes its props on to the button', async () => {
        const onClick = vi.fn();
        render(<Fab aria-label="Create" icon={icon} onClick={onClick} />);
        await userEvent.click(fab());
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('works as a Menu trigger', async () => {
        render(
            <Menu
                aria-label="New"
                trigger={<Fab aria-label="Create" icon={icon} />}
            >
                <MenuItem>Order</MenuItem>
            </Menu>,
        );
        await userEvent.click(fab());
        expect(fab()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('menu', { name: 'New' })).toBeInTheDocument();
    });

    it('has no accessibility violations', async () => {
        const { container } = render(<Fab aria-label="Create" icon={icon} />);
        fab();
        await expectNoA11yViolations(container);
    });
});
