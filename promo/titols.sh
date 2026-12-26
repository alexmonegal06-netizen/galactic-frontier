# titols.sh <carpeta> : els tres títols en PNG transparent, amb la lletra del joc
C="C:/Program Files/Google/Chrome/Application/chrome.exe"
node -e "const f=require('fs');f.writeFileSync('$1/titol.html',f.readFileSync('promo/titol.html','utf8').replace('/*LLETRA*/','data:font/woff2;base64,'+f.readFileSync('node_modules/@fontsource/saira-condensed/files/saira-condensed-latin-800-normal.woff2').toString('base64')))"
for s in 1920x1080 1080x1620 1080x1080; do timeout 30 "$C" --headless=new --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --user-data-dir="$1/ch$s" --window-size=${s/x/,} --virtual-time-budget=2000 --screenshot="$1/t$s.png" "file:///$1/titol.html" 2>/dev/null & done; wait
