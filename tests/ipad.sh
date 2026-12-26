set -euo pipefail
version=$(node -p "require('fs').readFileSync('index.html','utf8').match(/FLIGHT SIMULATOR · ([0-9.]+)/)[1]")
device=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
devices=[d for runtime,items in sorted(json.load(sys.stdin)["devices"].items(),reverse=True) if ".iOS-" in runtime for d in items if d["name"].startswith("iPad")]
d=next((d for d in devices if "11-inch" in d["name"]),devices[0])
print(d["name"],file=sys.stderr)
print(d["udid"])')
xcrun simctl boot "$device"
mkdir -p FlightTest.app
cat > FlightTest.app/Info.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>flight.skyline.test</string>
<key>CFBundleExecutable</key><string>FlightTest</string>
<key>CFBundleName</key><string>FlightTest</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>MinimumOSVersion</key><string>17.0</string>
<key>UIDeviceFamily</key><array><integer>2</integer></array>
<key>UILaunchScreen</key><dict/>
<key>UIRequiresFullScreen</key><true/>
<key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array>
</dict></plist>
PLIST
xcrun --sdk iphonesimulator swiftc -parse-as-library -target "$(uname -m)-apple-ios17.0-simulator" -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" tests/IPad.swift -o FlightTest.app/FlightTest
codesign -s - FlightTest.app
xcrun simctl bootstatus "$device"
xcrun simctl install "$device" FlightTest.app
xcrun simctl launch "$device" flight.skyline.test "$version"
dir="$(xcrun simctl get_app_container "$device" flight.skyline.test data)/Documents"
for i in {1..100}; do
  sleep 6
  if [ -f "$dir/status" ]; then cat "$dir/status"; echo; fi
  if [ -f "$dir/result" ] || [ -f "$dir/error" ]; then break; fi
  if [ "$i" = 15 ] || [ "$i" = 21 ]; then xcrun simctl io "$device" screenshot "ipad-$i.png" || true; fi
done
xcrun simctl io "$device" screenshot ipad-final.png || true
if [ -f "$dir/error" ]; then cat "$dir/error"; exit 1; fi
cat "$dir/result" >> "$GITHUB_STEP_SUMMARY"
python3 - "$dir/result" <<'PY'
import re,sys
r=open(sys.argv[1]).read()
assert 'Stopped' in r and 'landing' in r and r.endswith(' 16'),r
assert '· 0 missing tiles · 0 new resources' in r
assert float(re.search(r'([\d.]+) FPS',r)[1])>=35,r
PY
