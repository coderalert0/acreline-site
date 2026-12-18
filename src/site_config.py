"""Everything about Acreline that the site builder writes into pages: names, addresses, prices and the facts list.
Facts come from the app itself (code, StoreKit configuration, Info.plist): change them here when the app changes."""
from datetime import date

BASE = "https://coderalert0.github.io/acreline-site/"
PREFIX = "/acreline-site/"
APP_ID = "6845326436"   # the App Store Connect Apple ID (digits): live Dec 10 2026
APP = f"https://apps.apple.com/us/app/id{APP_ID}" if APP_ID else ""
NAME = "Acreline"
APP_NAME = "Tractor GPS: Acreline"
ACCENT = (31, 120, 46)   # #1F782E, the app's accent green (readable on the card's pale background)
THEME = ("#f5f7f2", "#0b140e")   # browser bar colors, light and dark (style.css --bg)
CARD_BG = (245, 247, 242)
TERMS = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
UPDATED = "2026-12-06"
UPDATED_LONG = date.fromisoformat(UPDATED).strftime("%B %-d, %Y")
DEVICES = "For iPhone and iPad, iOS 17 or later"
TAGLINE = "Tractor GPS guidance for iPhone and iPad."
TAGLINE_LOWER = "tractor GPS guidance for iPhone and iPad."
DISCLAIMER = ("Acreline is a guidance aid: the driver stays in charge of the machine. Spray records are kept for you to check "
              "against the rules that apply to you. Acreline isn't affiliated with Apple, John Deere, Climate FieldView or the USDA.")
HOME_TITLE = "Acreline: Tractor GPS Guidance for iPhone and iPad"
HOME_DESCRIPTION = ("Tractor GPS on your phone: A-B, heading and curve lines, a lightbar, worked ground and overlap, "
                    "spray records and RTK receivers. Free for jobs up to 5 acres, no account.")
SUMMARY = ("Acreline turns an iPhone or iPad in the cab into tractor GPS guidance: A-B, heading, curve and pivot lines, a lightbar "
           "that shows how far off the line you are, worked ground and overlap painted on the map, warnings before field edges "
           "and flagged rocks, and job records with products and rates. It works with the phone's own GPS and with RTK "
           "receivers over Bluetooth or Wi-Fi with NTRIP corrections. There's no account, and fields and records stay on the device.")
STATUS = (f"On the App Store: {APP}" if APP else
          "Coming soon to the App Store (not yet available). This site describes the app and its planned prices.")
NAV = [("Features", "how"), ("Accuracy", "accuracy"), ("Free tools", "tools"), ("Pricing", "pricing")]
OG_ALT = "Acreline, tractor GPS guidance for iPhone and iPad: straight passes, less overlap"
CARD_LINES = ("Straight passes,", "less overlap.")
CARD_SUB = ("Tractor GPS guidance for iPhone and iPad.", "Free up to 5 acres a job. No account.")
CTA = ("Guidance on the phone you already have", "A-B and curve lines, a lightbar, worked ground and overlap, and spray records. Free for jobs up to 5 acres, no account.")
GUIDE_ORDER = ["rtk-and-ntrip-for-farmers", "emlid-reach-with-acreline", "u-blox-zed-f9p-with-acreline", "bad-elf-and-apple-certified-receivers"]
TOOL_ORDER = ["acreage-calculator", "sprayer-calibration-calculator"]
GUIDE_NOTE = "Guides summarize public sources. Check the rules that apply to you."
CATEGORY = "UtilitiesApplication"
FEATURE_LIST = ["A-B and heading lines", "Lines along a field edge", "Lightbar with distance off the line", "Spoken guidance",
                "Worked ground and overlap on the map", "Field-edge and flag warnings", "Field boundaries: draw, drive or import KML, Shapefile, GeoJSON",
                "Job records with products, rates, applicator and weather", "What overlap cost in product",
                "Stand-still GPS check", "Line up the GPS with a known spot", "Offline aerial photos (lower 48 states)", "iPhone-to-iPad relay",
                "Curves and pivot circles (Pro)", "Bluetooth and Wi-Fi RTK receivers with NTRIP (Pro)",
                "PDF, CSV, GPX and KML export (Pro)", "Unlimited acres (Pro)"]
OFFERS = [("Acreline (free, jobs up to 5 acres)", "0"), ("Acreline Pro, monthly", "12.99"), ("Acreline Pro, yearly", "79.99")]
FACTS = [
    "Free, with no account: A-B and heading lines and lines along a field's edge, the lightbar and spoken guidance, worked ground and overlap on the map, field-edge and flag warnings, unlimited fields (drawn, driven or imported), job records with products, rates, applicator and weather, the stand-still GPS check, offline aerial photos, the iPhone-to-iPad relay and the demo tractor, for jobs up to 5 acres each.",
    "Acreline Pro costs $12.99 a month or $79.99 a year (new subscribers get a 1-week free trial on the yearly plan), in the US. It adds unlimited acres, curves and pivot circles, external GPS and RTK receivers over Bluetooth or Wi-Fi with NTRIP corrections, and PDF, CSV, GPX and KML export of records, fields and lines.",
    "Accuracy: a phone's own GPS is good to about 10 ft (3 m), fine for spreading, mowing and pasture spraying. RTK receivers with corrections give about 1 inch. The fix badge and Receiver › Check the GPS (30 seconds parked: how far the position wanders and drifts) say what the position is good for on the implement's width. Line up GPS (parked on a flag at a known spot) takes the day's GPS error off every position, so fields, lines and flags from another day line up again.",
    "Records: each job keeps the map of worked ground, covered and overlap area, distance, working time, products with EPA registration numbers and rates, the applicator and the weather. With a product's price entered, the record shows what the product put down twice on overlap cost.",
    "Field files: imports KML, KMZ, Shapefile, GeoJSON and GPX boundaries (including exports from John Deere Operations Center and Climate FieldView), and Shapefile and ISOXML prescriptions.",
    "Offline: guidance, recording and records work with no signal. In the lower 48 states a field's USDA aerial photo (NAIP, about 60 cm a pixel) can be saved for offline use.",
    "Privacy: no account, no server of ours, no analytics, no advertising and no third-party code. Positions, fields and records are processed and stored on the device. The map and place search are Apple Maps; a saved aerial photo is requested from the US Geological Survey for the field's area; a correction service you set up receives your position when it needs it to send corrections.",
    "Hands-free: Siri, Shortcuts and the Action button can start and pause work and drop a flag. A Live Activity shows the job on the Lock Screen.",
    "Runs on iPhone and iPad with iOS 17 or later, in English, Spanish, Brazilian Portuguese, French, German, Italian, Polish, Ukrainian, Romanian, Turkish and Hungarian. " + STATUS,
    "Support: email, answered by a person. Email support in Settings fills in the app version, the device and the position source.",
]
DOCS = {
    "support": ("Acreline Support: Help and Troubleshooting", "Help with Acreline: accuracy and receivers, lines, records and exports, moving to a new device, and Pro billing. A person answers by email."),
    "privacy": ("Privacy Policy · Acreline", "Acreline has no account, no server and no analytics: positions, fields and records are processed and stored on your device."),
    "terms": ("Terms of Use · Acreline", "Acreline's terms: what's free, Acreline Pro subscriptions, trials, auto-renewal and cancelling, and the limits of a guidance aid."),
}
NOT_FOUND = ('<div class="doc"><h1>Page not found</h1><p>That page has moved or never existed.</p><p><a href="/acreline-site/">Go to '
             'Acreline\'s home page</a> or <a href="/acreline-site/support.html">get support</a>.</p></div>')
LLMS_APP = f"""- [Home page]({BASE}): What Acreline does, accuracy, free and Pro, questions
- [Support]({BASE}support.html): Accuracy and receivers, lines, records and exports, a new device, billing
- [Privacy Policy]({BASE}privacy.html): No account, no server, no analytics; positions, fields and records stay on the device
- [Terms of Use]({BASE}terms.html): What's free, Pro subscriptions and trials, a guidance aid; on top of Apple's standard license agreement ({TERMS})"""
