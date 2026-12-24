// @ts-check
import config from '@coding-with-hassan/eslint-config-api';

export default config({
  tsconfigRootDir: import.meta.dirname,
  extra: [
    {
      rules: {
        // A forgotten `await` on an `expect` makes a test pass without checking anything.
        '@typescript-eslint/no-floating-promises': 'error',
      },
    },
  ],
});
