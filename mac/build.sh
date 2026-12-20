#!/bin/bash
# Monta o Visia.app (universal: Apple Silicon + Intel) e o zip de download.
# Uso: mac/build.sh   → dist/Visia.app e dist/Visia-mac.zip
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
OUT="${VISIA_OUT:-$ROOT/dist}"
APP="$OUT/Visia.app"
TMP="$(mktemp -d)"

mkdir -p "$OUT"
rm -rf "$APP" "$OUT/Visia-mac.zip"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

for arch in arm64 x86_64; do
  swiftc -O -target "$arch-apple-macos13.0" mac/main.swift -o "$TMP/visia-$arch"
done
lipo -create "$TMP/visia-arm64" "$TMP/visia-x86_64" -output "$APP/Contents/MacOS/visia"

cp mac/Info.plist "$APP/Contents/Info.plist"
cp mac/visia.icns "$APP/Contents/Resources/visia.icns"
rsync -a --exclude "_preview-images" --exclude ".DS_Store" web/ "$APP/Contents/Resources/web/"

# assinatura ad-hoc (sem conta de desenvolvedor Apple)
codesign --force --deep --sign - "$APP"

ditto -c -k --keepParent "$APP" "$OUT/Visia-mac.zip"
rm -rf "$TMP"
echo "ok: $OUT/Visia-mac.zip"
