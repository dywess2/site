#!/bin/bash
# Готовит эдит для сайта. Нужен ffmpeg. Запускать из папки сайта:
#   bash tools/prepare.sh эдит.mp4 имя 3.5 1.2 6 9.4
# имя латиницей без пробелов, 3.5 это секунда для обложки, остальные три числа это секунды для картинок коллажа.
# Без чисел готовятся только видео. Оригинал не меняется.
set -e
in=$1; n=$2; O=works; T=${TH:-0}
IFS=, read -r W H fr <<<"$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$in")"
fps=$((${fr%/*}/${fr#*/})); [ "$fps" -gt 60 ] && fps=60; low=$((fps<30?fps:30)); big=$((W<1080?W:1080)); big=$((big/2*2))
ffmpeg -loglevel error -y -i "$in" -filter_complex "[0:v:0]fps=$fps,split=3[x][y][z];[x]scale=$big:-2:flags=lanczos[hi];[y]scale=576:-2:flags=lanczos[mid];[z]fps=$low,scale=432:-2:flags=lanczos[li]" \
 -map "[hi]" -map 0:a:0? -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -threads $T -crf 24 -maxrate 3500k -bufsize 5000k -g $fps -c:a aac -b:a 160k -movflags +faststart $O/$n.mp4 \
 -map "[mid]" -map 0:a:0? -c:v libx264 -preset slower -profile:v high -pix_fmt yuv420p -threads $T -crf 26.5 -maxrate 1400k -bufsize 2200k -g $fps -c:a aac -b:a 112k -movflags +faststart $O/$n-phone.mp4 \
 -map "[li]" -map 0:a:0? -c:v libx264 -preset slower -profile:v main -pix_fmt yuv420p -threads $T -crf 28 -maxrate 550k -bufsize 900k -g $low -c:a aac -b:a 80k -movflags +faststart $O/$n-lite.mp4
still(){ ffmpeg -loglevel error -y -ss "$1" -i "$in" -frames:v 1 -vf "scale=$2:-2:flags=lanczos" -c:v libwebp -quality $3 "$4"; }
if [ -n "$3" ]; then still $3 720 80 $O/$n.webp; still $3 320 72 $O/$n-mini.webp; fi
k=1; for t in "${@:4:3}"; do still $t 420 74 $O/$n-$k.webp; k=$((k+1)); done
echo "$n готов"
