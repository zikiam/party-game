// O plugin-legacy gera os bundles *-legacy-*.js, mas com o Vite atual os
// polyfills ainda saem com sintaxe moderna (arrow functions etc.), que o
// navegador de TV antiga não entende. Este passo transpila esses arquivos
// para ES5 de verdade depois do build.
import { transformSync } from '@babel/core'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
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

// Os nomes dos arquivos legados não mudam entre builds (hash é calculado
// antes desta transpilação), então uma TV com cache serviria a versão
// antiga. Acrescenta uma versão na URL dentro dos HTMLs.
const VERSION = 'es5v3'
for (const html of ['index.html', 'tv/index.html', 'jogar/index.html', '404.html']) {
  const htmlPath = join(process.cwd(), 'dist', html)
  if (!existsSync(htmlPath)) continue
  const content = readFileSync(htmlPath, 'utf8').replace(
    /(assets\/[A-Za-z0-9_-]*legacy[A-Za-z0-9_-]*\.js)/g,
    `$1?v=${VERSION}`,
  )
  writeFileSync(htmlPath, content)
}
