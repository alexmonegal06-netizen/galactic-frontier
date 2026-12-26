# Full de contactes: mira.sh <port> <w> <h> <cada> <columnes> <escenes separades per comes>
D=${TMP:-/tmp}/halia-m$1; rm -rf $D; node promo/captura.mjs $D "w=$2&h=$3&every=$4&shots=$6" $1
cat $D/*.jpg | ffmpeg -v error -y -f image2pipe -framerate 1 -i - -vf "scale=350:-1,tile=$5x$(( ($(ls $D/*.jpg | wc -l)+$5-1)/$5 ))" -frames:v 1 $D/s.png && echo $D/s.png
