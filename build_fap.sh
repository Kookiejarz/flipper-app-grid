#!/bin/bash
# Build the .fap with the uFBT SDK already installed in ~/.ufbt, without needing
# the `ufbt` pip package. Extra arguments go to the SDK build (e.g. `launch`).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
export UFBT_HOME=${UFBT_HOME:-$HOME/.ufbt}
export UFBT_STATE_DIR=$UFBT_HOME
export UFBT_SCRIPT_DIR=$UFBT_HOME/current/scripts/ufbt
export FBT_TOOLCHAIN_PATH=$UFBT_HOME
export FBT_NO_SYNC=1
. "$UFBT_HOME/current/scripts/toolchain/fbtenv.sh"
python3 -m SCons -Q --warn=target-not-built -C "$UFBT_SCRIPT_DIR" \
    "UFBT_APP_DIR=$HERE/app" "$@"
