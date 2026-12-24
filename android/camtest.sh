#!/bin/bash
# Камера синови: худди шу илова, фақат сайт ўрнига битта расм тугмаси бор саҳифа
cd "$(dirname "$0")"; mkdir -p shots0; cp -r out/* shots0/ 2>/dev/null
rm -rf /tmp/cam; cp -r . /tmp/cam; cd /tmp/cam
python3 - <<'P'
import re
p='src/tj/bh/bilyard/MainActivity.java';s=open(p).read()
h="<meta name=viewport content='width=device-width'><body style='font:26px sans-serif'><label style='display:block;height:300px;background:#cde'>TAP<input type=file accept='image/*' capture=environment style='opacity:0' onchange='createImageBitmap(this.files[0]).then(b=>{let f=new FileReader;f.onload=()=>r.textContent=`OK ${b.width}x${b.height} save ${BHA.savePic(f.result,`BH_2026-12-24_2039_1.jpg`)} bad ${BHA.savePic(f.result,`x.apk`)}`;f.readAsDataURL(this.files[0])},e=>r.textContent=`BAD ${e} ${this.files[0].size}`)'></label><div id=r>none</div>"
s=re.sub(r'void go\(String k\)\{.*?\}',lambda m:'void go(String k){w.loadDataWithBaseURL(SITE,"'+h+'","text/html","utf-8",null);}',s,count=1);open(p,'w').write(s)
P
bash build.sh >/dev/null 2>&1; cd out; BT=$(ls -d $ANDROID_HOME/build-tools/3[45].* | sort -V | tail -1)
keytool -genkeypair -keystore t.jks -storepass android -alias a -keyalg RSA -validity 99 -dname CN=t
$BT/apksigner sign --ks t.jks --ks-pass pass:android --out t.apk unsigned.apk
S=$GITHUB_WORKSPACE/android/out/shots; mkdir -p $S; s(){ adb exec-out screencap -p > $S/$1.png; }
t(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull -q /sdcard/u.xml u.xml >/dev/null; cp u.xml $S/$2.xml; python3 - "$1" <<'P'
import re,sys
for n in re.findall(r'<node [^>]*>',open('u.xml').read()):
    if re.search(sys.argv[1],n,re.I):
        a=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n)[1])));print((a[0]+a[2])//2,(a[1]+a[3])//2);break
P
}
tap(){ P=$(t "$1" $2); echo "$1 -> $P" >> $S/cam.txt; [ -n "$P" ] && adb shell input tap $P; sleep 4; }
adb uninstall tj.bh.bilyard; adb install t.apk; for p in CAMERA ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION RECORD_AUDIO; do adb shell pm grant com.android.camera2 android.permission.$p; done
adb shell am start -W -n tj.bh.bilyard/.MainActivity; sleep 6; s c1; adb shell input tap 160 150; sleep 10; s c2
tap 'text="(NEXT|OK|DENY|No thanks|Got it)"' u1; tap 'shutter_button|content-desc="Shutter"' u2; sleep 4; s c3
tap 'done_button|content-desc="Done"|text="OK"' u3; sleep 5; s c4; t 'text="(OK|BAD|none)' u4 >> $S/cam.txt; grep -o 'text="\(OK\|BAD\|none\)[^"]*"' u.xml >> $S/cam.txt; cat $S/cam.txt
adb shell ls -la "'/sdcard/Pictures/BH Bilyard'" >> $S/cam.txt; adb shell content query --uri content://media/external/images/media --projection _display_name:_size:relative_path >> $S/cam.txt; cat $S/cam.txt
