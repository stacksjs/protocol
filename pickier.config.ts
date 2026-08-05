import type { PickierOptions } from 'pickier'

const config: PickierOptions = {
  format: {
    extensions: ['ts', 'json', 'yaml', 'md'],
    indent: 2,
    quotes: 'single',
    semi: false,
  },

  rules: {
    noConsole: 'off',
  },

  pluginRules: {
    // Every tool here is both a module and a directly runnable script, so the
    // `if (import.meta.main) await run()` tail is deliberate.
    'ts/no-top-level-await': 'off',
    // The manifest parsers capture groups they read positionally.
    'regexp/no-unused-capturing-group': 'off',
    'no-console': 'off',
  },

  ignores: [
    // The vendored suite is an immutable snapshot of stacksjs/rfcs, and the
    // evidence is generated. Reformatting either would break its digest.
    '**/suite/**',
    '**/evidence/**',
    '**/reports/**',
  ],
}

export default config
