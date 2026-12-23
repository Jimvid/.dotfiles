#!/bin/bash
# Not in the Arch repos. Re-running never updates; use each tool's own updater.
set -e

mkdir -p ~/.local/bin
export PATH="$HOME/.local/bin:$PATH"   # installers below land here; arch does not add it by default

# -> ~/.local/share/herdr-app, linked as ~/.local/bin/herdr-app; also brings ~/.local/bin/herdr-core
command -v herdr-app >/dev/null || curl -fsSL https://releases.herdr.dev/app/install.sh | sh

# -> ~/.local/bin/claude
command -v claude >/dev/null || curl -fsSL https://claude.ai/install.sh | bash

# arch's rustup package ships without a default toolchain
rustup show active-toolchain >/dev/null 2>&1 || rustup default stable

# -> ~/fvm/bin; `fvm global` creates ~/fvm/default, which .zshrc puts on PATH
[ -x ~/fvm/bin/fvm ] || curl -fsSL https://fvm.app/install.sh | bash

# arch ships Task as go-task; scripts and Taskfiles call it `task`
ln -sfn /usr/bin/go-task ~/.local/bin/task
