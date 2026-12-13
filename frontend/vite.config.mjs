import { defineConfig, loadEnv, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'REACT_APP_']);

  return {
    plugins: [
      {
        name: 'treat-js-files-as-jsx',
        enforce: 'pre',
        async transform(code, id) {
          if (!/[\\/]src[\\/].*\.js$/.test(id)) return null;
          return transformWithEsbuild(code, id, {
            loader: 'jsx',
            jsx: 'automatic',
          });
        },
      },
      react(),
    ],
    envPrefix: ['VITE_', 'REACT_APP_'],
    define: {
      'process.env': JSON.stringify({
        ...env,
        NODE_ENV: mode,
        PUBLIC_URL: '',
      }),
    },
    optimizeDeps: {
      esbuildOptions: {
        loader: {
          '.js': 'jsx',
        },
      },
    },
    server: {
      port: 3000,
    },
    build: {
      outDir: 'build',
    },
  };
});

