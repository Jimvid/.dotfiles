#!/bin/bash
# rose pine icons derived from adwaita; everything not generated here is inherited from it.
#   large  adwaita's colour icons with the blues and greens swapped for pine/foam
#   small  (sidebars, list views) adwaita's symbolic icons in foam: thunar draws them without recolouring, so they'd be near-black
# foam rather than the gold accent, so an icon stays visible on a gold selection
set -euo pipefail

src=/usr/share/icons/Adwaita
dst="${XDG_DATA_HOME:-$HOME/.local/share}/icons/rose-pine"

rm -rf "$dst"
mkdir -p "$dst"/{large,small,emblems}
cat > "$dst/index.theme" <<'EOF'
[Icon Theme]
Name=rose-pine
Comment=Adwaita in rose pine
Inherits=Adwaita,hicolor
Directories=small,large,emblems

[small]
Size=16
MinSize=8
MaxSize=32
Type=Scalable

[large]
Size=128
MinSize=33
MaxSize=512
Type=Scalable

[emblems]
Context=Emblems
Size=16
MinSize=8
MaxSize=512
Type=Scalable
EOF

for f in "$src"/scalable/{places,devices,status,mimetypes}/*.svg; do
    sed -e 's/#438de6/#31748f/gI; s/#3584e4/#31748f/gI; s/#4a86cf/#31748f/gI; s/#1c71d8/#2b657d/gI; s/#1a5fb4/#26576c/gI; s/#204a87/#26576c/gI' \
        -e 's/#62a0ea/#569fb5/gI; s/#a4caee/#9ccfd8/gI; s/#99c1f1/#9ccfd8/gI; s/#afd4ff/#b4dde4/gI; s/#c0d5ea/#c5e3e8/gI' \
        -e 's/#26a168/#31748f/gI; s/#26a269/#31748f/gI; s/#2ec27e/#569fb5/gI; s/#33d17a/#569fb5/gI; s/#42d390/#9ccfd8/gI; s/#50db81/#9ccfd8/gI; s/#8ff0a4/#9ccfd8/gI' \
        "$f" > "$dst/large/$(basename "$f")"
done

for f in "$src"/symbolic/{places,devices,status}/{folder,user-home,user-desktop,user-trash,network-server,network-workgroup,computer,drive,media,phone,camera}*-symbolic.svg \
         "$src"/symbolic/actions/{go-home,document-open-recent}-symbolic.svg; do
    [ -e "$f" ] || continue
    sed -E 's/#2e343[46]/#9ccfd8/gI; s/stroke="#000"/stroke="#9ccfd8"/g' "$f" > "$dst/small/$(basename "$f" -symbolic.svg).svg"
done

# emblem <colour> <16x16 path> <name>...: a glyph on a round overlay badge
emblem() {
    local colour=$1 path=$2 name; shift 2
    for name in "$@"; do
        cat > "$dst/emblems/emblem-$name.svg" <<EOF
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.25" fill="#26233a" stroke="#524f67"/><path d="$path" fill="none" stroke="$colour" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
EOF
    done
}
emblem '#f6c177' 'M5.5 10.5 10.5 5.5M6.5 5.5h4v4' symbolic-link
emblem '#908caa' 'M5 7.5h6v4H5zM6.2 7.5V6a1.8 1.8 0 0 1 3.6 0v1.5' readonly nowrite
emblem '#eb6f92' 'M5.5 5.5l5 5M10.5 5.5l-5 5' unreadable noread
echo "icons   $dst"
