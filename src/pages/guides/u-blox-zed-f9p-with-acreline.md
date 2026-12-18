---
title: u-blox ZED-F9P RTK Receivers with Acreline (Bluetooth LE or Wi-Fi)
description: Connect a u-blox ZED-F9P RTK board (ArduSimple, SparkFun or DIY) to Acreline: Bluetooth LE serial or Wi-Fi TCP bridges, NMEA output and RTCM 3 corrections.
h1: Using a u-blox ZED-F9P receiver with Acreline
nav: u-blox ZED-F9P setup
answer: A u-blox ZED-F9P board has no radio of its own, so it reaches Acreline through a bridge: a Bluetooth LE serial module (Nordic UART, HM-10 style FFE0 or Microchip transparent UART) or a Wi-Fi bridge that serves the receiver's data as a TCP server. Set the UART that feeds the bridge to output NMEA (GGA plus RMC or VTG) and accept RTCM 3 input, then Acreline shows the position and relays your NTRIP corrections back to the board. External receivers are part of Acreline Pro.
updated: 2026-12-18
related: rtk-and-ntrip-for-farmers, emlid-reach-with-acreline, bad-elf-and-apple-certified-receivers
---
## How a ZED-F9P reaches an iPhone

The ZED-F9P is u-blox's multi-band RTK module, sold on boards by ArduSimple, SparkFun and others and used in many home-built tractor GPS setups. The module speaks over UART, USB, I2C or SPI, none of which an iPhone or iPad can use directly, so something has to carry its data over the air:

- **A Bluetooth LE serial bridge.** Acreline looks for the three common "serial over Bluetooth LE" profiles: **Nordic UART** (service `6E400001-…`), the **FFE0/FFE1** profile of HM-10-style modules, and **Microchip's transparent UART** (RN4870/71 modules). A bridge using one of these shows up in Acreline's list. A bridge that only does Bluetooth Classic (SPP) won't appear: Acreline talks to Bluetooth LE devices only.
- **A Wi-Fi bridge** (an ESP32 board, for example) that serves the receiver's serial data as a **TCP server** on your cab's Wi-Fi or its own hotspot. Acreline connects to its address and port.

Either way, Acreline reads NMEA from the bridge and, when you turn on NTRIP, writes RTCM 3 corrections back through the same link to the board.

**Honest status:** Acreline's Bluetooth and Wi-Fi receiver code is tested against recorded NMEA, and its NTRIP client against a live public caster, but we haven't tested a ZED-F9P board in a tractor ourselves. The Receiver screen shows what's arriving and lets you share a report with us.

## 1. Set up the receiver's port

Which UART the bridge is wired to depends on the board: check its documentation. Then, in u-center or your board's configuration tool:

- **Output NMEA on that port**, with GGA and RMC or VTG. u-blox's integration manual lists the module's defaults: UART1 outputs NMEA (GGA, GLL, GSA, GSV, RMC, VTG and TXT) at 38400 baud and accepts RTCM 3.3 input; UART2's default is RTCM 3.3 in and out, with NMEA disabled. So a bridge on UART2 needs NMEA output turned on.
- **Accept RTCM 3 input on the same port**, so corrections from Acreline reach the module (on by default on both UARTs, per the manual).
- **Match the baud rate** to the bridge's, and keep it high enough for the update rate. The manual warns that the default NMEA output includes satellite data for every band received, a heavy load each second, and that the baud rate must be sufficient for it. Acreline reads GGA, RMC, VTG and GST, so the other sentences can be turned off.
- **Update rate:** Acreline works best with 5 to 10 positions a second; it warns when fewer than 4 arrive. On the ZED-F9P that's the measurement rate (CFG-RATE-MEAS, in milliseconds).

## 2. Connect in Acreline

**Bluetooth LE bridge:** open **Receiver › Bluetooth receiver (RTK)** and pick the bridge from the list. The screen counts bytes and NMEA sentences received and corrections sent.

**Wi-Fi bridge:** open **Receiver › Wi-Fi receiver (RTK)**, enter the bridge's IP address and TCP port, and tap **Connect**.

The diagnostics list each sentence type received and say what's wrong in plain words: nothing arriving, binary data but no NMEA, sentences damaged (often a baud-rate mismatch between the module and its radio), no GGA, no fix yet, too few updates a second, or no RMC or VTG.

## 3. Turn on corrections

In **Receiver › RTK corrections**, enter your caster, port, user name and password, choose a mountpoint near you (**List mountpoints** sorts them by distance), and turn on **Send my position** for network (VRS) services. Acreline relays the corrections to the board and shows which satellite systems they cover and how far away the base is. The ZED-F9P is multi-band, so a mountpoint with multi-band, multi-system RTCM 3 corrections suits it. See [RTK and NTRIP explained](rtk-and-ntrip-for-farmers.html).

## Frequently asked questions

### My bridge doesn't appear in Acreline's Bluetooth list

It probably uses Bluetooth Classic (SPP) only, or a Bluetooth LE profile other than the three above. Some bridges can switch modes in their firmware; check its documentation. A Wi-Fi bridge is the other route.

### Positions arrive but the fix never reaches RTK fixed

Check that corrections are being sent (the byte count for corrections goes up), that the board's port accepts RTCM 3 input, that the mountpoint is near and sends the systems and signals your module tracks, and that the antenna sees the sky.

### Does SparkFun's RTK range work?

SparkFun says its RTK products send NMEA over Bluetooth and also support Bluetooth LE in place of Bluetooth SPP. Use Bluetooth LE mode with Acreline. Several current SparkFun RTK products aren't ZED-F9P based; the connection steps are the same, the configuration tool differs.

### Do I need Acreline Pro?

Yes: Bluetooth and Wi-Fi receivers, with NTRIP, are part of Pro.

## Sources

- [u-blox: ZED-F9P Integration manual (UBX-18010802), section 3.1.3 Default interface settings](https://content.u-blox.com/sites/default/files/ZED-F9P_IntegrationManual_UBX-18010802.pdf)
- [u-blox: ZED-F9P module](https://www.u-blox.com/en/product/zed-f9p-module)
- [SparkFun RTK Everywhere product manual: Connecting Bluetooth (SPP and BLE)](https://docs.sparkfun.com/SparkFun_RTK_Everywhere_Firmware/connecting_bluetooth/)
- [BKG: About Ntrip](https://igs.bkg.bund.de/ntrip/about)
