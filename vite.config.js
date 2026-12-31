import cloudflare from '@cloudflare/oxlint-config/vite-plus'
import { defineConfig } from 'vite-plus'

const target = ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'];

// One declaration file per source file. `package.json` points at the ones in `dist/esm`.
const declarations = {
  entry: ['src/**/*.ts'],
  root: 'src',
  unbundle: true,
  dts: { dtsOnly: true },
  platform: 'browser',
  target,
  outExtensions: () => ({ dts: '.d.ts' }),
};

export default defineConfig({
  pack: [
    {
      entry: {
        'reactions-manager': "./src/reactions-manager/index.ts",
        'custom-controlbar-button': "./src/custom-controlbar-button/index.ts",
        'hand-raise': "./src/hand-raise/index.ts",
        'video-background': "./src/video-background/index.ts",
        'participants-tab-action': "./src/participants-tab-action/index.ts",
        'participants-tab-toggle': "./src/participants-tab-toggle/index.ts",
        'chat-host-control': "./src/chat-host-control/index.ts",
        'mic-host-control': "./src/mic-host-control/index.ts",
        'camera-host-control': "./src/camera-host-control/index.ts",
        'participant-menu-item': "./src/participant-menu-item/index.ts",
        'participant-tile-menu': "./src/participant-tile-menu/index.ts"
      },
      format: {
        esm: { minify: { compress: true, mangle: true, codegen: false } },
        cjs: { minify: true },
      },
      outDir: 'dist',
      platform: 'browser',
      target,
      dts: false,
      outExtensions: ({ format }) => ({ js: format === 'cjs' ? '.cjs' : '.js' }),
      deps: {
        neverBundle: [/^@cloudflare\/realtimekit(-ui)?($|\/)/],
        // Bundled, as before.
        alwaysBundle: ['@cloudflare/realtimekit-virtual-background'],
      },
    },
    { ...declarations, outDir: 'dist/esm' },
    { ...declarations, outDir: 'dist/cjs' },
  ],
  run: {
    tasks: {
      // `vp pack` writes the declarations but does not report type errors.
      typecheck: 'vp check --no-fmt --no-lint',
      'build:lib': { command: 'vp pack', dependsOn: ['typecheck'] },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
  // This repository has no formatter.
  check: { fmt: false },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    // Lint covers `src` and `tests`, not the config and release scripts in the root.
    ignorePatterns: [...cloudflare.ignorePatterns, '/*.js', '/*.cjs'],
    rules: {
      // From the previous ESLint config. The preset does not have the first two, and it ignores
      // unused arguments and names that start with `_`.
      'typescript/no-namespace': 'error',
      'typescript/no-this-alias': 'error',
      'eslint/no-unused-vars': [
        'error',
        { args: 'after-used', argsIgnorePattern: '^$', varsIgnorePattern: '^$' },
      ],

      // Off in the previous ESLint config too. The addons set object props on custom elements through `@ts-ignore`.
      'typescript/ban-ts-comment': 'off',
      'typescript/no-explicit-any': 'off',

      // Style only.
      'eslint/curly': 'off',
      'eslint/object-shorthand': 'off',
      'typescript/array-type': 'off',
      'unicorn/prefer-dom-node-append': 'off',

      // Custom elements, stores and UI config are loosely typed today. Typing them needs its own review.
      'quality/no-unsafe-dictionary-type': 'off',
      'typescript/no-unsafe-argument': 'off',
      'typescript/no-unsafe-assignment': 'off',
      'typescript/no-unsafe-call': 'off',
      'typescript/no-unsafe-member-access': 'off',
      'typescript/no-unsafe-return': 'off',
      'typescript/no-unsafe-type-assertion': 'off',

      // Every reported method is bound in its constructor, which the rule does not see.
      'typescript/unbound-method': 'off',
    },
  },
})
