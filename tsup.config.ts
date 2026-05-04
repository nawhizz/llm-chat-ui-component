import { defineConfig } from 'tsup';

// 라이브러리 배포 산출물 빌드 설정
// ESM/CJS 듀얼 출력 + TypeScript 타입 정의(.d.ts) 자동 생성
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom'],
  splitting: true,
  treeshake: true,
  target: 'es2022',
  outExtension: ({ format }) => ({
    js: format === 'cjs' ? '.cjs' : '.js',
  }),
  // CSS 파일은 그대로 복사
  loader: {
    '.css': 'copy',
  },
  // theme.css를 dist/로 복사 (Task 002에서 파일 생성 후 적용)
  onSuccess: 'cp src/styles/theme.css dist/theme.css 2>/dev/null || true',
});
