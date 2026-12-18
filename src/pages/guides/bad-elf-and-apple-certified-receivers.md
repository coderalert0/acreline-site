---
title: Bad Elf and Apple-Certified GPS Receivers with Acreline
description: How Bad Elf and other Apple-certified (MFi) GPS receivers work with Acreline: pair in iOS, choose This device's GPS, get RTK through the maker's app.
h1: Bad Elf and other Apple-certified receivers with Acreline
nav: Bad Elf and certified receivers
answer: Apple-certified (MFi) GPS receivers such as Bad Elf feed their position into iOS itself, so every app on the iPhone or iPad uses it, Acreline included. Pair the receiver as its maker describes, then in Acreline choose Receiver › This device's GPS. Acreline sees that the position comes from an accessory. RTK corrections go through the receiver maker's app (Bad Elf's Flex app has a built-in NTRIP client). This works on Acreline's free plan.
updated: 2026-12-18
related: rtk-and-ntrip-for-farmers, emlid-reach-with-acreline, u-blox-zed-f9p-with-acreline
---
## How certified receivers work on iPhone and iPad

GPS receivers made under Apple's MFi program can supply the iPhone's or iPad's location, so every location app uses them; Bad Elf says its Flex "works great with any location-based app in the App Store". iOS (15 and later) tells apps whether a location came from an external accessory, and Acreline reads that flag. Acreline's code names Bad Elf, Garmin GLO, Dual, EOS Arrow and Trimble R-series receivers as examples; any receiver that provides location to iOS works the same way.

Because the receiver feeds iOS, Acreline uses it through **This device's GPS**, the same setting as the phone's own GPS. That's part of the free plan. (Bluetooth LE and Wi-Fi receivers that Acreline talks to directly are part of Pro.)

**Honest status:** we haven't tested Acreline with a Bad Elf or another certified receiver in our hands yet. iOS does the connecting, so Acreline doesn't need anything from the receiver beyond what iOS passes on.

## 1. Pair the receiver

Follow the maker's instructions; for most certified receivers that's pairing in the iPhone's **Settings › Bluetooth**, sometimes with the maker's own app. Once paired, the receiver's position replaces the phone's for every app.

## 2. Use it in Acreline

1. Open **Receiver** and choose **This device's GPS**.
2. The badge shows the fix. iOS passes on each position and its accuracy, but not the receiver's own fix type, so for accessory positions Acreline works the fix out from the accuracy iOS reports: better than 0.5 m shows as RTK fixed, better than 1.5 m as DGPS, anything else as GPS.
3. Park and run **Receiver › Check the GPS**: in 30 seconds Acreline measures how much the position actually wanders and drifts, and says what it's good for on your implement's width.

## 3. RTK corrections

Acreline's own NTRIP client sends corrections to receivers it talks to over Bluetooth LE or Wi-Fi. A certified receiver is connected to iOS, not to Acreline, so its corrections come through the maker's app instead. Bad Elf says Flex does RTK with the Bad Elf Flex app's built-in NTRIP client, once RTK is unlocked with an Extreme activation or a Flex token. Keep that app running with corrections flowing, and Acreline gets the corrected positions through iOS.

For casters, mountpoints and distance to the base, see [RTK and NTRIP explained](rtk-and-ntrip-for-farmers.html).

## What Bad Elf says Flex can do

From Bad Elf's Flex specifications (checked December 18, 2026), horizontal accuracy: 1.2 m on its own, 0.3 m with SBAS (WAAS), 4 cm with L-band corrections via Atlas, and 8 mm + 1 ppm with RTK. Connectivity: Bluetooth SPP and USB serial. Bad Elf says Flex "meets all requirements under Apple's MFi program". Prices and modes are on Bad Elf's site.

## Frequently asked questions

### Does a certified receiver need Acreline Pro?

No. It arrives as the device's own location, which every plan uses. Jobs on the free plan are up to 5 acres each; Pro removes the limit.

### Acreline still shows GPS, not RTK fixed

The accuracy iOS reports is above 0.5 m, so corrections probably aren't arriving. Check the maker's app: that it's connected to the caster, the mountpoint is near, and the receiver shows a fix there.

### Can I use Acreline's NTRIP settings with a Bad Elf?

No. Those settings relay corrections to a receiver Acreline talks to directly. Set up NTRIP in the maker's app instead.

## Sources

- [Bad Elf: Bad Elf Flex (specifications, MFi, NTRIP client in the Flex app)](https://bad-elf.com/pages/flex)
- [Apple Developer: CLLocationSourceInformation.isProducedByAccessory (iOS 15 and later)](https://developer.apple.com/documentation/corelocation/cllocationsourceinformation/isproducedbyaccessory)
- [Apple: MFi Program](https://mfi.apple.com/)
