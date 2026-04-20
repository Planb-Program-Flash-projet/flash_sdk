import typescript from '@rollup/plugin-typescript'
import terser from '@rollup/plugin-terser'
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import json from '@rollup/plugin-json'

const basePlugins = [
  resolve({ preferBuiltins: false }),
  commonjs(),
]

export default [
  // ESM — import { FlashSDK } from 'flash-sdk'
  // Génère aussi les types .d.ts dans dist/types/
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/flash-sdk.esm.js',
      format: 'esm',
      sourcemap: true,
    },
    plugins: [
      ...basePlugins,
      typescript({
        tsconfig: './tsconfig.json',
        declaration: true,
        declarationDir: 'dist/types',
      }),
    ],
    external: ['axios'],
  },

  // CJS — const { FlashSDK } = require('flash-sdk')
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/flash-sdk.cjs.js',
      format: 'cjs',
      exports: 'named',
      sourcemap: true,
    },
    plugins: [
      ...basePlugins,
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false,
      }),
    ],
    external: ['axios'],
  },

  // UMD — CDN via <script src="dist/flash-sdk.min.js">
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/flash-sdk.min.js',
      format: 'umd',
      name: 'FlashSDK',
      exports: 'named',
      globals: { axios: 'axios' },
      sourcemap: false,
    },
    plugins: [
      ...basePlugins,
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false,
      }),
      terser(),
    ],
    external: ['axios'],
  },

  // ── CDN Build — <script src="flash-checkout.min.js">
  // Auto-initialisation, expose window.FlashCheckout
  // Bundle axios dedans pour être autonome
  {
    input: 'src/cdn.ts',
    output: {
      file: 'dist/flash-checkout.min.js',
      format: 'iife',
      name: 'FlashCheckoutIIFE',
      sourcemap: false,
    },
    plugins: [
      ...basePlugins,
      json(),
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false,
      }),
      terser({
        compress: {
          drop_console: false,
          pure_funcs: [],
        },
        mangle: {
          reserved: ['FlashCheckout'],
        },
      }),
    ],
    // Ne pas externaliser axios pour le CDN — tout bundler
  },
]
