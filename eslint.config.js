import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

// ESLint 9 flat config
// TypeScript 권장 규칙 + React Hooks 규칙 적용
export default tseslint.config(
  ...tseslint.configs.recommended,
  {
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    ignores: ['dist', 'coverage', 'node_modules', '*.config.js', 'examples/nextjs-app/**'],
  },
);
