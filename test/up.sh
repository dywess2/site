cd /root/an; node build.mjs; for w in api admin; do npx wrangler deploy --dry-run --outdir dist/$w -c wrangler.$w.jsonc 2>&1 | grep -iE 'error|Total'; done
pkill -f test/serve.mjs; (SITE_DIR=/tmp/sitecopy node test/serve.mjs > /tmp/serve.log 2>&1 &); sleep 4; node test/seed.mjs
