import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // Ensure this is imported

export default defineConfig({
  plugins: [react()], // Ensure this is included in the plugins array
  server: {
    host: true,
    port: 5173,
    hmr: {
      clientPort: 80,
    },
  },
});