import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const YAHOO_ONLY_IN_WRAPPER = { name: 'yahoo-finance2', message: 'Import only in server/yahooClient.ts.' };

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // Only server/yahooClient.ts may import the library.
    files: ['src/**/*.{ts,tsx}', 'server/**/*.ts'],
    ignores: ['server/yahooClient.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: [YAHOO_ONLY_IN_WRAPPER] }],
    },
  },
  {
    // Layering: components/pages/domain must not reach into services (only hooks do).
    // Declared after the block above because flat config replaces (not merges) rule options.
    files: ['src/components/**/*.{ts,tsx}', 'src/pages/**/*.{ts,tsx}', 'src/domain/**/*.ts'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [YAHOO_ONLY_IN_WRAPPER],
          patterns: [{ group: ['**/services/*', '**/server/*'], message: 'Use a hook from src/hooks instead of importing services directly.' }],
        },
      ],
    },
  },
  {
    files: ['server/**/*.ts', 'scripts/**/*.ts', 'vite.config.ts', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
);
