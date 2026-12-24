#!/bin/bash
# Gradle'сиз, фақат Android SDK билан. Натижа: out/unsigned.apk
set -eux; cd "$(dirname "$0")"; rm -rf out; mkdir -p out/c out/d
BT=$(ls -d $ANDROID_HOME/build-tools/3[45].* | sort -V | tail -1); P=$ANDROID_HOME/platforms/android-35/android.jar; [ -f $P ] || P=$ANDROID_HOME/platforms/android-34/android.jar
$BT/aapt2 compile --dir res -o out/r.zip
$BT/aapt2 link -I $P --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 --version-code ${VC:-1} --version-name ${VN:-1.0} --java out/g -o out/a.apk out/r.zip
javac -encoding UTF-8 -source 11 -target 11 -classpath $P -d out/c $(find src out/g -name '*.java')
$BT/d8 --release --min-api 24 --lib $P --output out/d $(find out/c -name '*.class')
(cd out/d && zip -q ../a.apk classes.dex); $BT/zipalign -f 4 out/a.apk out/unsigned.apk
cp $BT/lib/apksigner.jar out/
