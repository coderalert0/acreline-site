---
title: RTK and NTRIP for Farmers, Explained in Plain Words (2026)
description: What RTK fix and float mean, what an NTRIP caster, mountpoint and port are, where US farmers get corrections, and how far from a base station is too far.
h1: RTK and NTRIP for farmers, explained
nav: RTK and NTRIP explained
answer: RTK gives centimetre-level positions by correcting your GPS receiver with data from a base station at a known spot. NTRIP is how those corrections reach the receiver over the internet: you enter a caster's address and port, a mountpoint (the name of one correction stream), and a user name and password. Many states run a real-time network, some free and some paid; RTK2go is a free community caster. The farther the base, the larger the error, so pick the nearest mountpoint.
updated: 2026-12-18
related: emlid-reach-with-acreline, u-blox-zed-f9p-with-acreline, bad-elf-and-apple-certified-receivers, sprayer-calibration-calculator
---
## What RTK does

A GPS receiver working on its own is off by a metre or more, and a phone by more than that. RTK (real-time kinematic) positioning fixes most of that error by comparing your receiver's satellite measurements with those of a **base station** whose position is known, a few miles away, every second. Both receivers see nearly the same errors, so the differences cancel and the receiver can work out its position to about a centimetre.

Receivers report how far they got. Emlid's documentation describes the three states most receivers use:

- **Single:** no corrections are being applied; accuracy is typically several metres.
- **Float:** corrections are arriving but the receiver hasn't resolved its solution yet; accuracy is usually between a few centimetres and about a metre.
- **Fix:** centimetre-level. This is what row work needs.

A receiver normally starts at Single, goes to Float when corrections arrive, and reaches Fix after a short while with a clear view of the sky. Trees, buildings and the cab roof can knock it back to Float.

## What NTRIP is

NTRIP stands for "Networked Transport of RTCM via Internet Protocol". It's the RTCM standard for sending correction data over the internet: version 1.0 became an RTCM standard in 2004, and version 2.0, completed in 2009, is described by Germany's BKG as fully downward compatible with 1.0. There are three parts:

- The **caster** is the server: an address such as `rtk2go.com` and a **port**, usually 2101.
- A **mountpoint** is the name of one correction stream on that caster, usually one base station or one network solution. A caster can carry hundreds; its **source table** lists them with their locations.
- Your **NTRIP client** (in the receiver, its app, or an app like Acreline) logs in with a **user name and password** and passes the corrections to the receiver.

The corrections themselves are in **RTCM 3** messages. Network services that compute corrections for where you are (often called VRS) need your position first, so the client sends it to the caster every few seconds as an NMEA "GGA" sentence. That's the "send my position" switch you'll see in setup screens.

## Where US farmers get corrections

- **A state real-time network.** Many states run one, often through the department of transportation. NOAA's National Geodetic Survey doesn't stream corrections itself (its CORS network is for post-processing), but its CORS FAQ lists public real-time networks run by its partners, state by state; NGS notes the list was last checked in May 2023. Terms differ: North Carolina, for example, charges a $500 one-time access cost for a port on its network.
- **A dealer, co-op or commercial network**, usually a yearly subscription.
- **RTK2go**, a free community caster at `rtk2go.com`, port 2101, where people share their own base stations. Its rules require a valid email address as your NTRIP user name. Its bases are run by volunteers, so check how far away a mountpoint is and whether its corrections arrive before you rely on it.
- **Your own base**: a second RTK receiver on a fixed spot on the farm, sending corrections to RTK2go or directly to your rover.

## How far from the base is too far

The error grows with distance from the base. NGS's guidelines for single-base RTK note that most manufacturers specify an extra 1 part per million: about 1 mm for every kilometre between base and rover, on top of the receiver's own error. For survey work NGS recommends keeping single-base distances short (20 km, 12 miles, or less) so that the atmosphere is about the same over both receivers. Network (VRS) services model the atmosphere across several bases, which is why they ask for your position.

For guidance, that means: pick the nearest mountpoint, and expect fixes to take longer and passes to drift more as the base gets farther away. Acreline warns when the base it's receiving is more than about 30 miles (50 km) away.

## Setting up corrections in Acreline

Acreline Pro connects to an RTK receiver over Bluetooth LE or Wi-Fi and runs the NTRIP client itself, relaying the corrections to the receiver over the same connection:

1. Open **Receiver**, choose your receiver, and connect it.
2. Turn on **Use RTK corrections (NTRIP)** and enter the caster, port, user name and password from your provider.
3. Tap **List mountpoints (nearest first)**, pick one, and turn on **Send my position (network/VRS)** if your provider needs it (Acreline turns it on for mountpoints whose listing asks for it).
4. Watch the corrections line: Acreline checks every correction message as it passes (a damaged one is counted), shows which satellite systems the corrections cover and how far away the base is, and the fix badge shows what the receiver reports: GPS, DGPS, RTK float or RTK fixed.

Receivers that get their corrections from their own app (Emlid Flow, Bad Elf's app) don't need Acreline's NTRIP client at all: see the receiver pages below. Acreline doesn't sell corrections.

## Frequently asked questions

### Do I need internet in the field for RTK?

For NTRIP, yes: the corrections come over the internet, usually through the phone's cellular data. A receiver getting corrections from your own base by radio doesn't need internet. Guidance itself (lines, lightbar, records) works offline in Acreline.

### What's the difference between RTK fix and float?

Fix is the centimetre-level solution. Float means corrections are arriving but the receiver hasn't resolved its solution, so the position can be off by anything from a few centimetres to about a metre. Check sky view, the distance to the base, and that corrections are arriving.

### What port do NTRIP casters use?

Usually 2101, but use whatever your provider gives you. If your provider offers a secure connection, turn on Secure connection (TLS) in Acreline.

### Is RTK2go free?

Yes. RTK2go describes itself as a free community caster. You need a valid email address as your user name, and the quality of each base depends on whoever runs it.

### Does a phone's own GPS do RTK?

Not in Acreline. A phone's GPS is good to about 10 feet, which is fine for spreading, mowing and wide-boom pasture spraying. For row work you need an RTK receiver.

## Sources

- [BKG: About Ntrip (Networked Transport of RTCM via Internet Protocol)](https://igs.bkg.bund.de/ntrip/about)
- [Emlid: How to set up RTK over NTRIP service (Reach RS4): mountpoints, port 2101, Single, Float and Fix](https://docs.emlid.com/reachrs4/rtk-quickstart/reachrs4-as-rover/rtk-over-ntrip-service/)
- [NOAA NGS: User Guidelines for Single Base Real Time GNSS Positioning, version 2.1 (2011)](https://geodesy.noaa.gov/PUBS_LIB/NGSRealTimeUserGuidelines.v2.1.pdf)
- [NOAA NGS: CORS frequently asked questions (real-time networks by state)](https://geodesy.noaa.gov/CORS/cors_faqs.shtml)
- [North Carolina Geodetic Survey: CORS and the NC GNSS Real Time Network](https://ncgs.state.nc.us/pages/CORS-and-GNSS.htm)
- [RTK2go: the free community NTRIP caster](http://rtk2go.com/)
