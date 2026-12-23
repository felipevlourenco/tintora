import type { Preview } from '@storybook/react-vite';
import '../src/tokens.css';
import css from '../src/tokens.css?raw';

// Styles come from tokens.css, so adding one there is enough. The picker only
// shows once there is something to pick besides the default.
const styles = [
    ...new Set([...css.matchAll(/data-style='([\w-]+)'/g)].map((m) => m[1])),
];

const preview: Preview = {
    globalTypes: {
        theme: {
            description: 'Theme',
            toolbar: {
                icon: 'circlehollow',
                items: [
                    { value: 'dark', title: 'Dark' },
                    { value: 'light', title: 'Light' },
                ],
                dynamicTitle: true,
            },
        },
        ...(styles.length && {
            style: {
                description: 'Style',
                toolbar: {
                    icon: 'paintbrush',
                    items: [
                        { value: 'default', title: 'Glass' },
                        ...styles.map((value) => ({ value, title: value })),
                    ],
                    dynamicTitle: true,
                },
            },
        }),
    },
    parameters: {
        options: {
            storySort: {
                order: [
                    'Foundations',
                    ['Colors', 'Typography', 'Radius', 'Elevation'],
                    'Components',
                    '*',
                ],
            },
        },
    },
    initialGlobals: { theme: 'dark', style: 'default' },
    decorators: [
        (Story, { globals }) => {
            const root = document.documentElement;
            root.dataset.theme = globals.theme;
            if (globals.style === 'default') delete root.dataset.style;
            else root.dataset.style = globals.style;
            return Story();
        },
    ],
};

export default preview;
