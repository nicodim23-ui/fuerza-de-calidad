#!/bin/sh
# Cambia la versión de todos los archivos para que los navegadores bajen la última.
# Correrlo antes de cada subida: ./version.sh
V=$(TZ=America/Argentina/Buenos_Aires date +%Y%m%d-%H%M)
sed -i -E "s/\?v=[0-9]{8}-[0-9]{4}/?v=$V/g" index.html js/*.js
echo "Versión $V"
