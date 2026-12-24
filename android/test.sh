#!/bin/bash
# Эмулятор: ўрнатиш, очиш, ишчи ҳаволаси, орқага, қайта очиш
cd "$(dirname "$0")/out"; mkdir -p shots; BT=$(ls -d $ANDROID_HOME/build-tools/3[45].* | sort -V | tail -1)
keytool -genkeypair -keystore t.jks -storepass android -alias a -keyalg RSA -validity 99 -dname CN=t
$BT/apksigner sign --ks t.jks --ks-pass pass:android --out t.apk unsigned.apk
adb install t.apk; adb logcat -c; s(){ adb exec-out screencap -p > shots/$1.png; }
adb shell am start -W -n tj.bh.bilyard/.MainActivity; sleep 25; s 1
adb shell am start -W -a android.intent.action.VIEW -d bhbilyard://w/992900000001.kabc12345 -p tj.bh.bilyard; sleep 15; s 2
adb shell input keyevent BACK; sleep 3; s 3
adb shell cmd uimode night yes; sleep 12; adb shell am force-stop tj.bh.bilyard; adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell am start -W -n tj.bh.bilyard/.MainActivity; sleep 12; s 4
adb shell svc wifi enable; adb shell svc data enable; sleep 12; adb shell input keyevent HOME; sleep 2; adb shell am start -W -n tj.bh.bilyard/.MainActivity; sleep 15; s 5
adb shell pm clear tj.bh.bilyard; adb shell cmd uimode night no; sleep 10; adb shell am start -W -n tj.bh.bilyard/.MainActivity; adb shell svc wifi disable; adb shell svc data disable; adb shell am force-stop tj.bh.bilyard; adb shell pm clear tj.bh.bilyard; sleep 4; adb shell am start -W -n tj.bh.bilyard/.MainActivity; sleep 10; s 6
adb logcat -d | grep -iE "AndroidRuntime|chromium|bilyard" | tail -80 > shots/log.txt
