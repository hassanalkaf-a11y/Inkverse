#!/bin/bash
# a phone with Android and its own Chrome
export PYTHONPATH=.github/devices PYTHONDONTWRITEBYTECODE=1; mkdir -p out; pip install -q pillow websocket-client --break-system-packages 2>&1 | tail -1
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; sleep 1; ls -l /dev/kvm
SM=$(ls -d $ANDROID_HOME/cmdline-tools/*/bin/sdkmanager | tail -1); export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p $ANDROID_AVD_HOME; export PATH=$(dirname $SM):$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
yes 2>/dev/null | timeout 60 sdkmanager --licenses >/dev/null 2>&1
timeout 90 sdkmanager --list 2>/dev/null | grep -oE "system-images;android-3[4-9][^ ]*;google_apis;x86_64" | sort -u | tr '\n' ' '
IMG="system-images;android-35;google_apis;x86_64"; date +%T; timeout 600 sdkmanager --install emulator platform-tools "$IMG" 2>&1 | tail -1; date +%T
echo no | timeout 60 avdmanager create avd -n plume -k "$IMG" -d pixel_7 --force 2>&1 | tail -1
(emulator -avd plume -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -no-snapshot -no-metrics -memory 4096 -cores 4 > out/emulator.log 2>&1 &)
timeout 60 adb wait-for-device; for i in $(seq 1 150); do [ "$(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done; date +%T; echo "booted: $(timeout 5 adb shell getprop sys.boot_completed)"
[ "$(timeout 5 adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || { tail -25 out/emulator.log; exit 0; }
timeout 20 adb root; sleep 4; timeout 30 adb wait-for-device; timeout 10 adb shell settings put global window_animation_scale 1
timeout 10 adb shell 'echo "chrome --disable-fre --no-first-run --no-default-browser-check --disable-notifications --disable-translate --disable-features=Translate,TranslateMessageUI --host-resolver-rules=\"MAP cloud.umami.is 127.0.0.1\"" > /data/local/tmp/chrome-command-line'; timeout 10 adb shell am set-debug-app --persistent com.android.chrome
timeout 1500 python3 .github/devices/android.py "$1"
tail -3 out/emulator.log
