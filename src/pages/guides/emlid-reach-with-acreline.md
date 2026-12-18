---
title: Emlid Reach as Tractor GPS with Acreline on iPhone or iPad
description: How to connect an Emlid Reach RTK receiver to Acreline over Wi-Fi: position streaming as a TCP server in NMEA, the IP address and port, and where to set up NTRIP corrections.
h1: Using an Emlid Reach with Acreline
nav: Emlid Reach setup
answer: Acreline reads an Emlid Reach over Wi-Fi. In Emlid Flow, set Position streaming to TCP server with the NMEA format (Emlid's default port is 9001), put the iPhone or iPad on the same Wi-Fi network as the Reach, then in Acreline choose Receiver › Wi-Fi receiver (RTK) and enter the Reach's IP address and port. Set up RTK corrections in Emlid Flow's Correction input, which is how Emlid documents it. External receivers are part of Acreline Pro.
updated: 2026-12-18
related: rtk-and-ntrip-for-farmers, u-blox-zed-f9p-with-acreline, bad-elf-and-apple-certified-receivers
---
## Before you start

- **What Acreline needs from any receiver:** NMEA position sentences (GGA, plus RMC or VTG for speed and heading), ideally 5 to 10 a second. Acreline also reads GST for the receiver's own accuracy estimate.
- **How it connects to a Reach:** over Wi-Fi, as a network (TCP) connection to the receiver's IP address and port. Acreline doesn't use Emlid's Bluetooth link: on iPhone and iPad, Acreline talks to Bluetooth LE serial devices (see the [u-blox page](u-blox-zed-f9p-with-acreline.html)), and Emlid Flow's own Bluetooth connection is for Emlid's app.
- **Plan:** external GPS and RTK receivers are part of Acreline Pro.
- **Honest status:** we haven't tested Acreline with a Reach in our hands yet. Acreline's Wi-Fi receiver code is tested against recorded NMEA, and the steps below follow Emlid's documentation. The Receiver screen shows exactly what's arriving, and **Share receiver report** sends it to us if something looks wrong.

## 1. Stream the position from the Reach

Emlid documents this for its RS2, RS3 and RS4 receivers in Emlid Flow:

1. Connect to the Reach in Emlid Flow and open **Settings › Position streaming 1**.
2. Choose **TCP server** and set the format to **NMEA**. Save.
3. Note the port. Emlid's RS3 guide says the receiver is set to TCP port **9001** by default.
4. Note the Reach's **IP address**: Emlid Flow shows it under the receiver's name on the Settings screen.

## 2. Put both on the same Wi-Fi

Emlid's guide asks for the phone or tablet and the Reach to be on the same Wi-Fi network. That can be the Reach's own hotspot (named `reach:XX:XX`, password `emlidreach` by Emlid's default) or another network both join.

If you want the Reach to fetch its own RTK corrections, it needs internet access of its own: Emlid lists its built-in modem (on models that have one), a Wi-Fi network, or a mobile hotspot. A Reach on its own hotspot has no internet.

## 3. Connect in Acreline

1. Open **Receiver** and choose **Wi-Fi receiver (RTK)**.
2. Enter the Reach's IP address and the port (9001 unless you changed it), then tap **Connect**.
3. The screen shows how many updates a second arrive and the fix (GPS, DGPS, RTK float, RTK fixed). The diagnostics list each NMEA sentence type received and the last lines, so you can see whether GGA and RMC or VTG are coming.

## 4. RTK corrections

Set up NTRIP in Emlid Flow: open **Correction input**, add a profile with your provider's address, port (usually 2101), user name, password and mountpoint, and turn on sending the receiver's position if the provider is a network (VRS) service. Emlid's guide says the mountpoint must provide RTCM3. With the Reach doing its own corrections, leave **Use RTK corrections (NTRIP)** off in Acreline; Acreline shows the Reach's fix from its GGA sentences.

Acreline can also run NTRIP itself and send the corrections back down the same Wi-Fi connection. Emlid doesn't document a Reach accepting corrections on its position streaming port, so we suggest Emlid's own Correction input. See [RTK and NTRIP explained](rtk-and-ntrip-for-farmers.html) for casters and mountpoints.

## 5. Where to mount it

Put the receiver's antenna on the cab roof with a clear view of the sky. In Acreline's implement settings, enter how far the implement works behind the antenna (and any off-centre distance), measured from the receiver antenna, so the painted ground lines up with what the implement covers. On side hills, Settings › Slope correction takes the antenna's height into account.

## Frequently asked questions

### Which Reach models does this cover?

Any Reach that can stream NMEA as a TCP server over Wi-Fi. Emlid documents this in Emlid Flow for the Reach RS2/RS2+, RS3 and RS4. We haven't tested a particular model with Acreline yet.

### Acreline connects but shows no position

Check that Position streaming is set to NMEA (not another format) and that GGA is among the messages. The Receiver diagnostics show what's arriving; if the lines aren't NMEA, the format is wrong.

### The fix stays at GPS or float

The Reach isn't getting corrections, or can't resolve them yet. Check Correction input in Emlid Flow, that the Reach has internet, the distance to the base, and its view of the sky.

### Do I need Acreline Pro?

Yes, for any external receiver over Wi-Fi or Bluetooth. The free plan uses the phone's own GPS and Apple-certified receivers that feed the phone's location.

## Sources

- [Emlid: ArcGIS Survey123 integration (Reach RS3): Position streaming, TCP server, NMEA, port 9001, IP address](https://docs.emlid.com/reachrs3/integration/arcgis-survey123)
- [Emlid: Connecting to Reach (RS2): hotspot name and password, client mode](https://docs.emlid.com/reachrs2/before-you-start/connecting-to-reach/)
- [Emlid: How to set up RTK over NTRIP service (Reach RS4): Correction input, internet access, RTCM3](https://docs.emlid.com/reachrs4/rtk-quickstart/reachrs4-as-rover/rtk-over-ntrip-service/)
- [Emlid: NMEA format (Reach RS2): supported messages](https://docs.emlid.com/reachrs2/specifications/nmea-format/)
