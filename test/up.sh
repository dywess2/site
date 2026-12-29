cd /root/an; node pack.mjs
pkill -f test/serve.mjs; (SITE_DIR=/tmp/sitecopy node test/serve.mjs > /tmp/serve.log 2>&1 &); sleep 4; node test/seed.mjs
