#!/usr/bin/env bash
# Compila, despliega el contrato en Testnet y regenera los bindings de TypeScript.
# Uso: ./scripts/deploy.sh [identidad]   (por defecto: arcade-deployer)
set -euo pipefail

SOURCE="${1:-arcade-deployer}"

if ! stellar keys address "$SOURCE" >/dev/null 2>&1; then
  stellar keys generate "$SOURCE" --network testnet --fund
fi

stellar contract build
ID=$(stellar contract deploy \
  --wasm target/wasm32v1-none/release/volcan.wasm \
  --source-account "$SOURCE" \
  --network testnet \
  --alias volcan)

echo "Contrato desplegado: $ID"

stellar contract bindings typescript \
  --network testnet --id "$ID" \
  --output-dir packages/volcan --overwrite
(cd packages/volcan && npm install && npm run build)

echo "VITE_CONTRACT_ID=$ID" > frontend/.env.local
echo "Listo. Contract ID guardado en frontend/.env.local"
