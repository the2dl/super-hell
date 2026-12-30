#!/bin/sh
# Publishes the game to Cloudflare Pages (super-hell.pages.dev and fyi.sh).
# Scripts are uploaded under names that contain a hash of their contents: fyi.sh lets
# browsers cache scripts for hours, and a new page running an old script breaks the game.
set -eu
cd "$(dirname "$0")"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -R functions wrangler.toml "$stage/"
out="$stage/dist"
mkdir "$out"
mkdir "$out/js" "$out/vendor"
cp index.html card.png favicon.png "$out/"
# Without a 404 page, Pages answers a missing script with index.html and a 200.
echo '<!DOCTYPE html><title>404</title><p>404: not in the asset inventory. <a href="/">Back to Super Hell</a>' > "$out/404.html"
for f in js/*.js vendor/*.js; do
  h=$(shasum -a 256 "$f" | cut -c1-10)
  new="${f%.js}.$h.js"
  cp "$f" "$out/$new"
  sed "s#src=\"$f\"#src=\"$new\"#" "$out/index.html" > "$out/tmp.html"
  mv "$out/tmp.html" "$out/index.html"
  grep -q "src=\"$new\"" "$out/index.html" || { echo "not referenced by index.html: $f" >&2; exit 1; }
done
[ "${1:-}" = "--dry-run" ] && { grep '<script src' "$out/index.html"; exit 0; }
cd "$stage"
wrangler pages deploy dist --project-name super-hell --branch main --commit-dirty=true
