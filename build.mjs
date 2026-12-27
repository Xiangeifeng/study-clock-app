import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');
const production = !process.argv.includes('--dev');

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

if (watch) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log('watching src/ → dist/app.js (open dist/index.html or `npx serve dist`)');
} else {
  await esbuild.build(options);
}
