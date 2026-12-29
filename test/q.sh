C="curl -sk --noproxy api.dywess.com --resolve api.dywess.com:8443:127.0.0.1"
$C https://api.dywess.com:8443/__cron; echo
for q in "$@"; do $C -G https://api.dywess.com:8443/__sql --data-urlencode "q=$q"; echo; done
