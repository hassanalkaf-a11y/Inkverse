#!/bin/bash
mkdir -p out; echo "sdk $ANDROID_HOME"; ls $ANDROID_HOME; nproc; free -m | head -2
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; ls -l /dev/kvm
SM=$(ls -d $ANDROID_HOME/cmdline-tools/*/bin/sdkmanager | tail -1); BIN=$(dirname $SM); export PATH=$BIN:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
yes | sdkmanager --licenses >/dev/null 2>&1
sdkmanager --list 2>/dev/null | grep -oE "system-images;android-3[4-9][^ ]*google_apis;x86_64" | sort -u
IMG=$(sdkmanager --list 2>/dev/null | grep -oE "system-images;android-3[5-6];google_apis;x86_64" | sort -u | tail -1); echo "using $IMG"
time sdkmanager --install emulator platform-tools "$IMG" >/dev/null
echo no | avdmanager create avd -n plume -k "$IMG" -d pixel_7 --force
(emulator -avd plume -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -no-snapshot -memory 4096 -cores 4 > out/emulator.log 2>&1 &)
time adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done'
adb root; sleep 3; adb wait-for-device
adb shell 'echo "chrome --disable-fre --no-first-run --no-default-browser-check --disable-notifications" > /data/local/tmp/chrome-command-line'; adb shell am set-debug-app --persistent com.android.chrome
adb shell dumpsys package com.android.chrome | grep -m1 versionName; adb shell wm size; adb shell wm density
adb shell am start -a android.intent.action.VIEW -d "'https://plumestories.pages.dev/?story=maataf-mulattakh'" com.android.chrome; sleep 25
adb exec-out screencap -p > out/first.png; adb shell cat /proc/net/unix | grep devtools; adb forward tcp:9222 localabstract:chrome_devtools_remote; curl -s http://127.0.0.1:9222/json/version; curl -s http://127.0.0.1:9222/json/list | head -30
tail -5 out/emulator.log
