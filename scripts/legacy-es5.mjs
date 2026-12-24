// O plugin-legacy gera os bundles *-legacy-*.js, mas com o Vite atual os
// polyfills ainda saem com sintaxe moderna (arrow functions etc.), que o
// navegador de TV antiga não entende. Este passo transpila esses arquivos
// para ES5 de verdade depois do build.
import { transformSync } from '@babel/core'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const assetsDir = join(process.cwd(), 'dist', 'assets')
for (const file of readdirSync(assetsDir)) {
  if (!file.includes('legacy') || !file.endsWith('.js')) continue
  const path = join(assetsDir, file)
  const code = readFileSync(path, 'utf8')
  const result = transformSync(code, {
    presets: [
      ['@babel/preset-env', { targets: { chrome: '38' }, modules: false }],
    ],
    compact: true,
    configFile: false,
    babelrc: false,
  })
  writeFileSync(path, result.code)
  console.log(`legado ES5: ${file}`)
}
