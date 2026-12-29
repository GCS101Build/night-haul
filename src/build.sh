#!/bin/bash
# Rebuild the web app at the repository root from the sources in this folder.
set -e; cd "$(dirname "$0")"; mkdir -p site
for f in terrain.js models.bin tnorm.webp tlight.webp town.webp rock.webp trees.webp poster.webp; do [ -f site/$f ] || cp ../$f site/; done
python3 - <<'P'   # terrain.py, rock.py and trees.py write jpg/png; the game loads smaller webp copies
import os
from PIL import Image
for f in('tnorm.jpg','tlight.jpg','rock.jpg','town.jpg','trees.png'):
    if os.path.exists('site/'+f): Image.open('site/'+f).save('site/'+f.split('.')[0]+'.webp',quality=82,method=6,alpha_quality=90,exact=True);os.remove('site/'+f)
P
bash build_game.sh; python3 -W ignore package.py
