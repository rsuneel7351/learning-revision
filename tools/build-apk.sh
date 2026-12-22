#!/usr/bin/env bash
# Build the offline CrackStack Android app (debug + signed release APK).
#
#   bash tools/build-apk.sh            # from learning-docs/
#
# The Android project lives OUTSIDE this repo (../crackstack-android) so GitHub Pages
# never sees it. This script:
#   1. rsyncs the site into crackstack-android/app/src/main/assets/site/ (stale files deleted)
#   2. picks launcher icons: assets/icons/*.png if present, else the built-in "CS" vector
#   3. creates the release keystore + gradle.properties once (inside crackstack-android only)
#   4. runs ./gradlew assembleDebug assembleRelease
#   5. copies the signed release APK to ../CrackStack.apk
#
# Env overrides: ANDROID_PROJECT, JAVA_HOME, ANDROID_HOME, APK_OUT.
set -euo pipefail

SITE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(dirname "$SITE")"
PROJ="${ANDROID_PROJECT:-$WORK/crackstack-android}"
APK_OUT="${APK_OUT:-$WORK/CrackStack.apk}"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"

[ -x "$PROJ/gradlew" ] || { echo "Android project not found at $PROJ" >&2; exit 1; }
[ -f "$PROJ/local.properties" ] || echo "sdk.dir=$ANDROID_HOME" > "$PROJ/local.properties"

# ---------- 1. site -> assets ----------
DEST="$PROJ/app/src/main/assets/site"
mkdir -p "$DEST"
echo "==> Copying site to $DEST"
rsync -a --delete --delete-excluded \
  --exclude '.git/' --exclude '.github/' --exclude 'node_modules/' --exclude '/tools/' \
  --exclude '*.md' --exclude '.DS_Store' --exclude '.claude/' --exclude '.nojekyll' \
  --exclude '/sw.js' --exclude '*.apk' \
  "$SITE/" "$DEST/"
# sw.js is left out on purpose: the app serves every file locally, app.js swallows the
# failed registration (.catch) and the app answers service-worker requests with 404.
[ -f "$DEST/index.html" ] || { echo "index.html missing after copy" >&2; exit 1; }

# ---------- 2. launcher icon ----------
RES="$PROJ/app/src/main/res"
ICONS="$SITE/assets/icons"
ICON_PNG=""; MASK_PNG=""
[ -f "$ICONS/icon-512.png" ] && ICON_PNG="$ICONS/icon-512.png"
for f in "$ICONS"/*maskable*.png; do [ -f "$f" ] && MASK_PNG="$f" && break; done
rm -f "$RES"/mipmap-*dpi/ic_launcher*.png "$RES/mipmap/ic_launcher.xml" "$RES/mipmap-anydpi-v26/ic_launcher.xml"
if [ -n "$ICON_PNG" ]; then
  echo "==> Launcher icon from $ICON_PNG${MASK_PNG:+ + $MASK_PNG}"
  for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
    IFS=: read -r name px adapt <<<"$d"
    mkdir -p "$RES/mipmap-$name"
    sips -s format png -z "$px" "$px" "$ICON_PNG" --out "$RES/mipmap-$name/ic_launcher.png" >/dev/null
    if [ -n "$MASK_PNG" ]; then
      sips -s format png -z "$adapt" "$adapt" "$MASK_PNG" --out "$RES/mipmap-$name/ic_launcher_maskable.png" >/dev/null
    fi
  done
  if [ -n "$MASK_PNG" ]; then
    mkdir -p "$RES/mipmap-anydpi-v26"
    cp "$PROJ/icon-templates/png/mipmap-anydpi-v26/ic_launcher.xml" "$RES/mipmap-anydpi-v26/"
  fi
else
  echo "==> No assets/icons/icon-512.png yet: using the vector CS monogram"
  cp -R "$PROJ/icon-templates/vector/." "$RES/"
fi

# ---------- 3. release keystore (once, outside the site repo) ----------
KS="$PROJ/keystore/crackstack-release.jks"
PROPS="$PROJ/gradle.properties"
if [ ! -f "$KS" ] || ! grep -q '^CS_STORE_PASSWORD=' "$PROPS" 2>/dev/null; then
  echo "==> Generating release keystore $KS"
  mkdir -p "$PROJ/keystore"
  PASS="$(openssl rand -hex 16)"
  rm -f "$KS"
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KS" -storetype PKCS12 \
    -alias crackstack -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=CrackStack, OU=Handbook, O=CrackStack, C=US" >/dev/null
  cat > "$PROPS" <<EOF
# Local only. Never commit. Back up keystore/ + this file: updates must be signed with the same key.
org.gradle.jvmargs=-Xmx2g -Dfile.encoding=UTF-8
android.useAndroidX=true
CS_STORE_FILE=$KS
CS_STORE_PASSWORD=$PASS
CS_KEY_ALIAS=crackstack
CS_KEY_PASSWORD=$PASS
EOF
  chmod 600 "$PROPS" "$KS"
fi

# ---------- 4. build ----------
# versionCode grows with time so a newer APK always installs over an older one (adb install -r / sideload).
VCODE=$(( $(date +%s) / 60 - 29000000 ))
VNAME="1.0.$(date +%Y%m%d.%H%M)"
echo "==> Gradle assembleDebug assembleRelease (version $VNAME / $VCODE)"
(cd "$PROJ" && ./gradlew --no-daemon -q assembleDebug assembleRelease \
  -PCS_VERSION_CODE="$VCODE" -PCS_VERSION_NAME="$VNAME")

# ---------- 5. output ----------
REL="$PROJ/app/build/outputs/apk/release/app-release.apk"
DBG="$PROJ/app/build/outputs/apk/debug/app-debug.apk"
[ -f "$REL" ] || { echo "release APK not produced" >&2; exit 1; }
cp "$REL" "$APK_OUT"
echo "==> Done"
echo "    $APK_OUT ($(du -h "$APK_OUT" | cut -f1), signed release)"
echo "    debug build: $DBG"
echo "    install: adb install -r \"$APK_OUT\""
