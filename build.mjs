import * as esbuild from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

const watch = process.argv.includes('--watch');
const production = !process.argv.includes('--dev');

const STATIC_FILES = [
  ['index.html', 'index.html'],
  ['manifest.webmanifest', 'manifest.webmanifest'],
  ['assets/icon/favicon-32.png', 'favicon-32.png'],
  ['assets/icon/apple-touch-icon.png', 'apple-touch-icon.png'],
  ['assets/icon/icon-192.png', 'icon-192.png'],
  ['assets/icon/icon-512.png', 'icon-512.png'],
];

async function copyStatic() {
  await mkdir('dist', { recursive: true });
  for (const [from, to] of STATIC_FILES) {
    await copyFile(from, `dist/${to}`);
  }
}

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: production,
  sourcemap: !production,
  format: 'iife',
  target: ['es2020'],
  define: { 'process.env.NODE_ENV': JSON.stringify(production ? 'production' : 'development') },
  loader: { '.woff2': 'file' },
  outfile: 'dist/app.js',
  logLevel: 'info',
};

await copyStatic();

if (watch) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log('watching src/ → dist/app.js (open dist/index.html or `npx serve dist`)');
} else {
  await esbuild.build(options);
}
