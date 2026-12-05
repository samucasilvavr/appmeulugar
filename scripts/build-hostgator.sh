#!/usr/bin/env bash
# Gera o pacote de produção para o HostGator/cPanel:
#   1. vite build (dist/)
#   2. copia public/.htaccess para dist/ (fallback SPA)
#   3. zipa dist/ em public/appmeulugar-dist.zip (baixável pelo navegador em
#      https://preview.../appmeulugar-dist.zip ou pelo painel do projeto)
set -euo pipefail

cd "$(dirname "$0")/.."

npm run build

# .htaccess de fallback SPA dentro do dist (o vite não copia dotfiles de public/)
cp public/.htaccess dist/.htaccess

# Pacote baixável (zip disponível em public/ → servido na raiz do preview)
rm -f public/appmeulugar-dist.zip
if command -v zip >/dev/null 2>&1; then
  cd dist
  zip -r ../public/appmeulugar-dist.zip . -x '.*.map' > /dev/null
  cd ..
else
  # Ambiente sem o binário `zip`: usa Python (padrão em qualquer Linux/macOS)
  python3 - <<'PYEOF'
import os
import zipfile

out = os.path.join('public', 'appmeulugar-dist.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for root, _dirs, files in os.walk('dist'):
        for f in files:
            full = os.path.join(root, f)
            if f.endswith('.map'):
                continue
            zf.write(full, os.path.relpath(full, 'dist'))
print('zip ok')
PYEOF
fi

echo "OK: dist/ pronto e pacote em public/appmeulugar-dist.zip"
