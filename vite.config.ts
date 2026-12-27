import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Permintaan /api diteruskan ke server NestJS.
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
