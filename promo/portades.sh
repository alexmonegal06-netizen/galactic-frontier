# portades.sh <carpeta> : fons al doble de mida + títol → c<mida>.png
S=$1; i=0; bash promo/titols.sh $S & for z in 1920:1080 1080:1620 1080:1080; do i=$((i+1)); (node promo/captura.mjs $S/k$i "w=${z%:*}&h=${z#*:}&ss=2&ext=png&shots=portada" 524$i >/dev/null) & done; wait
mkdir -p $S/cov; i=0; for z in 1920x1080 1080x1620 1080x1080; do i=$((i+1)); ffmpeg -v error -y -i $S/k$i/portada_0000.png -i $S/t$z.png -filter_complex "[0]scale=${z/x/:}:flags=lanczos[a];[a][1]overlay" -frames:v 1 $S/cov/c$z.png & done; wait
