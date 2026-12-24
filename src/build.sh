#!/bin/bash
# Rebuild the web app at the repository root from the sources in this folder.
set -e; cd "$(dirname "$0")"; mkdir -p site
for f in terrain.js models.js tnorm.jpg tlight.jpg town.jpg rock.jpg trees.png; do [ -f site/$f ] || cp ../$f site/; done
bash build_game.sh; python3 -W ignore package.py
