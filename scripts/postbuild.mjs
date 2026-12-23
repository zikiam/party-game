// O GitHub Pages não conhece rotas de SPA: /tv e /jogar dariam 404 ao
// abrir direto (é exatamente o que o QR Code faz). Copiar o index.html
// para essas pastas faz o servidor entregar o app e o React Router
// assume a partir daí.
import { copyFileSync, mkdirSync } from 'node:fs'

for (const route of ['tv', 'jogar']) {
  mkdirSync(`dist/${route}`, { recursive: true })
  copyFileSync('dist/index.html', `dist/${route}/index.html`)
}
copyFileSync('dist/index.html', 'dist/404.html')
console.log('Rotas /tv e /jogar preparadas para o GitHub Pages.')
