import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

// 개발 서버 및 examples 시각 검증용 Vite 설정
// 라이브러리 배포 산출물(dist/)은 tsup이 담당
const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: 'examples/dev',
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
