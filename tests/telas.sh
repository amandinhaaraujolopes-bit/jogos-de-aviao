#!/bin/sh
# Roda as partes do teste de telas ao mesmo tempo.
cd "$(dirname "$0")/.." || exit 1
pids=""
for parte in domino todas pife organizar outros offline; do node tests/telas.e2e.js $parte & pids="$pids $!"; done
for parte in domino pife dois lugares excluir quedas camera; do node tests/rede.e2e.js $parte & pids="$pids $!"; done
r=0; for p in $pids; do wait "$p" || r=1; done
exit $r
