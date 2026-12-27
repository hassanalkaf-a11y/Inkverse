#!/bin/bash
# what is on this machine, and can Safari be driven on an iPhone / iPad simulator and on the Mac itself
mkdir -p out; sw_vers; xcodebuild -version; python3 --version; node --version
xcrun simctl list devices available | grep -E "^--|iPhone|iPad" | head -60
man safaridriver 2>/dev/null | col -b | sed -n '1,140p'
sudo safaridriver --enable; echo "enable: $?"
sudo sh -c 'echo "127.0.0.1 cloud.umami.is" >> /etc/hosts'      # these visits are not readers: keep them out of the statistics
python3 .github/devices/look.py
