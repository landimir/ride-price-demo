/* Ride Price Portal — seed data & catalogs (demo data only) */
"use strict";

/* the seed's funded contract is 15 days old on whatever day the demo runs
   (owner, 2026-09-26, KA-031): the Team Lead's "Last 30 days" with funded
   included must always show it, and a fixed date aged out of that window.
   11:05 AM on that day, the hour the seed has always named. */
const SEED_FUNDED_AT = (() => { const d = new Date(); d.setDate(d.getDate() - 15); d.setHours(11, 5, 0, 0); return d.toISOString(); })();

/* the incentive runs through the end of the month the demo runs in (Desking's DK-040), as the funded contract's
   date rolls (KA-031): your kit's box names Sep 30, 2026, which ages out, and a deadline shown to a customer
   has to be a real one (chrome rule §15). A local date, so the evening never moves it a day. */
const INCENTIVE_THROUGH = (() => { const d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 1, 0), p = /** @param {number} n */ (n) => String(n).padStart(2, "0"); return `${end.getFullYear()}-${p(end.getMonth() + 1)}-${p(end.getDate())}`; })();

const RIDE_PRICE_DATA = {

  /* read by the funded contract's own records in app.js, so all of them
     carry the one instant */
  seedFundedAt: SEED_FUNDED_AT,

  dealership: {
    name: "Ride Price Motors",
    advisor: "Ashley Collins",
    teamLead: "Jordan Reyes",
    address: "321 Northern Blvd, Long Island City, NY 11101",
    /* 555 is the reserved range for fiction; the number here before it was a
       real, assignable line and this is a fictional dealership (no-PII rule) */
    phone: "(718) 555-0188",
    /* the city's used car dealer licence, which the cancellation option prints. Patently fictional, like the
       phone: seven zeros cannot be a licence the city issued */
    dcwpLicense: "0000000-DCWP",
    /* when the showroom closes on a weekday, 24-hour "HH:MM". The cancellation option's deadline is the close of
       business on a weekday, so the form needs it; fictional, like the rest of the dealership */
    weekdayClose: "21:00",
    /* how a stock number says the car is used: it starts with this letter (U19834; the certified cars too). The
       owner, 2026-11-10: "A used car buyers guide is only for a car that is used, not a new vehicle. The best way is
       to find out if it has a used car stock number." A form marked usedOnly in dealForms is offered only then */
    usedStockPrefix: "U"
  },

  /* New York's legal holidays (General Construction Law §24), which a weekday count skips: the cancellation option's
     deadline is "the second weekday, not counting legal holidays". A date holiday that falls on a Sunday moves to the
     Monday (§24); Flag Day is always a Sunday, so it never lands on a weekday and is left out. `nth: -1` is the last
     such weekday of the month. Weekdays are 0 Sunday to 6 Saturday; months are 1 to 12 */
  nyLegalHolidays: [
    { name: "New Year's Day", month: 1, day: 1 },
    { name: "Martin Luther King Jr. Day", month: 1, weekday: 1, nth: 3 },
    { name: "Lincoln's Birthday", month: 2, day: 12 },
    { name: "Washington's Birthday", month: 2, weekday: 1, nth: 3 },
    { name: "Memorial Day", month: 5, weekday: 1, nth: -1 },
    { name: "Juneteenth", month: 6, day: 19 },
    { name: "Independence Day", month: 7, day: 4 },
    { name: "Labor Day", month: 9, weekday: 1, nth: 1 },
    { name: "Columbus Day", month: 10, weekday: 1, nth: 2 },
    { name: "Election Day", month: 11, election: true },
    { name: "Veterans Day", month: 11, day: 11 },
    { name: "Thanksgiving Day", month: 11, weekday: 4, nth: 4 },
    { name: "Christmas Day", month: 12, day: 25 }
  ],

  /* other advisors — they appear in vehicle-contention states only (seed
     v025); names chosen not to collide with customers or props */
  otherAdvisors: ["Nadia R.", "Omar D."],
  /* the seed's contention example (vehicle selection, screen 08): a later
     moment than the rest of the seed — Nadia R.'s buyer's order on 7H21313
     is signed at 2:14 — so the demo enters it on purpose, through
     #/demo/vehicle-reserved, and Reset clears it */
  contentionExample: { stock: "7H21313", by: "Nadia R.", time: "14:14" },

  /* New York City tax + fee structure. Total 8.875% — the combined rate for
     all five boroughs, which is why the ZIP directory below is NYC-only:
     one table can only be correct for one jurisdiction. */
  taxes: [
    /* Labels follow the owner's reference lease summary (2026-08-20), which
       breaks the 8.875% out as "New York", "Queens County" and "Transit":
       the 4.5% is the NYC local rate shown by county convention — correct
       for every deal here because tax follows the dealership's locality
       (Long Island City, Queens) — and the 0.375% is the MCTD. */
    { label: "New York State Tax", rate: 0.04 },
    { label: "Queens County Tax", rate: 0.045 },
    { label: "Transit Tax", rate: 0.00375 }
  ],
  fees: [
    /* The New York fee set from the owner's reference lease summary
       (2026-08-20), replacing two Colorado-era leftovers. The four sum to
       $432.50 — the sample's own "Estimated Up-Front Registration & Fees",
       which is the cross-check. NY caps dealer documentation fees at $175;
       the tire tax is the state's $2.50-per-tire waste fee × 5. */
    { label: "Documentation Fee", amount: 175.00 },
    { label: "Inspection Fee", amount: 10.00 },
    { label: "Registration and Plates", amount: 235.00 },
    { label: "Tire Tax", amount: 12.50 }
  ],

  /* the incentivized finance rate the desking screens quote, with the date it
     actually ends. A deadline shown to a customer has to be a real one, so the
     date lives here and the screen formats it — never a phrase typed into a
     template (chrome rule §15). */
  financeIncentive: { apr: 3.5, through: INCENTIVE_THROUGH },

  /* the owner's rules for the desk, 2026-09-28 (Desking's DK-031 and the note on its first question): the highest
     rate the desk takes, "NY highest interest rate is 24.99%"; and a loan under $10,000 is "subject to bank
     approval", since "each bank sets a minimum financing amount based on the specific term and total loan value" */
  maxApr: 24.99,
  bankApprovalUnder: 10000,

  financeTerms: [36, 48, 60, 72, 84],
  leaseTerms: [24, 36, 39, 48],
  milesOptions: [10000, 12000, 15000],

  /* residual % of MSRP by lease term */
  residuals: { 24: 0.68, 36: 0.64, 39: 0.61, 48: 0.54 },

  /* acquisition and disposition from the owner's reference lease summary
     (2026-08-20) — the captive-lender numbers its quote carries. The
     disposition fee is charged at lease END, so it never enters the payment
     math; it is disclosed on the desking screen's lease terms. */
  leaseFees: { acquisition: 595.00, securityDeposit: 0, disposition: 350.00 },

  /* credit tiers: agreed rate is presented at desking; qualified comes back from the "lender" */
  creditTiers: [
    { min: 740, label: "Excellent", agreedApr: 3.5, qualifiedApr: 2.49, leaseFactor: 0.00117 },
    { min: 700, label: "Very Good", agreedApr: 4.5, qualifiedApr: 3.49, leaseFactor: 0.00150 },
    { min: 660, label: "Good", agreedApr: 5.9, qualifiedApr: 4.99, leaseFactor: 0.00190 },
    { min: 600, label: "Fair", agreedApr: 8.9, qualifiedApr: 7.49, leaseFactor: 0.00260 },
    { min: 0,   label: "Building", agreedApr: 12.9, qualifiedApr: 10.99, leaseFactor: 0.00340 }
  ],


  /* The lender's answer in the demo. It is SEEDED rather than derived from the
     customer's credit tier, because a lender's decision is not something this
     tool can compute — and because the whole point of the approval screen is
     that the rate MOVED from the one the customer agreed to (3.5%). A tier
     lookup would answer 2.49% for an Excellent file and quietly contradict the
     seed, the boards, and the finance menu that prices off this figure. */
  approvalOutcome: { lender: "Ride Price Financial", apr: 3.9 },

  /* Demo ZIP directory — NYC codes covering the personas plus nearby
     neighborhoods, so typing a ZIP fills city/state. Not a real ZIP database.
     County rides along because the registration forms ask for it. */
  zipLookup: {
    "11106": { city: "Astoria", state: "NY", county: "Queens" },
    "11103": { city: "Astoria", state: "NY", county: "Queens" },
    "11101": { city: "Long Island City", state: "NY", county: "Queens" },
    "11361": { city: "Bayside", state: "NY", county: "Queens" },
    "11375": { city: "Forest Hills", state: "NY", county: "Queens" },
    "11215": { city: "Brooklyn", state: "NY", county: "Kings" },
    "11238": { city: "Brooklyn", state: "NY", county: "Kings" },
    "11201": { city: "Brooklyn", state: "NY", county: "Kings" },
    "10001": { city: "New York", state: "NY", county: "New York" },
    "10461": { city: "Bronx", state: "NY", county: "Bronx" },
    "10301": { city: "Staten Island", state: "NY", county: "Richmond" }
  },

  accessories: [
    { id: "mats", name: "All-Season Floor Mats", price: 195 },
    { id: "tint", name: "Window Tint", price: 399 },
    { id: "charger", name: "Wireless Charger", price: 349 },
    { id: "ppf", name: "Clear Mask Paint Film", price: 899 },
    { id: "crossbars", name: "Roof Cross Bars", price: 289 },
    { id: "cargo", name: "Cargo Organizer", price: 149 },
    { id: "edge", name: "Door Edge Guards", price: 99 },
    { id: "locks", name: "Wheel Locks", price: 79 }
  ],

  /* F&I product catalog */
  products: [
    { id: "vsc10", name: "Vehicle Service Contract", detail: "10 yr / 120,000 mi / $100 ded.", price: 3404, monthlyHint: null, types: ["finance", "cash", "lease-limited"] },
    { id: "vsc7", name: "Vehicle Service Contract", detail: "7 yr / 100,000 mi / $100 ded.", price: 2750, types: ["finance", "cash"] },
    { id: "ppm8", name: "Pre-Paid Maintenance", detail: "8 yr / 96,000 mi", price: 2064, types: ["finance", "cash"] },
    { id: "ppm3", name: "Pre-Paid Maintenance", detail: "3 yr / 36,000 mi", price: 649, types: ["finance", "cash", "lease"] },
    /* the v034 seed names this price: GAP is $895 on the finance menu board */
    { id: "gap", name: "GAP Coverage", detail: "Full loan term", price: 895, types: ["finance"] },
    /* the kit's seed (v022.25): Tire and Wheel 5 yr, $1,188 — one of the four
       products its Preferred package holds */
    { id: "tw5", name: "Tire and Wheel", detail: "5 yr — tires & wheels", price: 1188, types: ["finance"] },
    { id: "multi", name: "Multi-Protect Bundle", detail: "7 yr — tire & wheel, dent, key, windshield", price: 2059, types: ["finance", "cash", "lease"] },
    { id: "appear", name: "Appearance Protection", detail: "5 yr — paint & interior", price: 1295, types: ["finance", "cash", "lease"] },
    { id: "lep", name: "Lease-End Protection", detail: "Waives up to $5,000 excess wear & tear", price: 1095, types: ["lease"] },
    { id: "wind", name: "Windshield Protection", detail: "3 yr", price: 495, types: ["lease-limited"] },
    { id: "roadhaz", name: "Road Hazard Protection", detail: "5 yr — tires & wheels", price: 899, types: ["finance", "cash", "lease"] },
    { id: "keyrep", name: "Key Replacement", detail: "3 yr — lost or damaged remotes", price: 399, types: ["finance", "cash", "lease"] },
    { id: "tlp", name: "Total Loss Protection", detail: "5 yr", price: 795, types: ["finance", "cash"] },
    { id: "recovery", name: "Theft Recovery System", detail: "3 yr", price: 699, types: ["finance", "cash"] }
  ],

  /* product presentation copy — the Preferred walkthrough page */
  presentations: {
    rate: { icon: "📊", label: "Rate", short: "Rate",
      headline: "A rate you actually qualified for.",
      body: "The rate on this menu comes from the lender's real approval of your credit application — not an estimate. We submitted to the lender you preferred and went to work to earn you a competitive rate.",
      benefits: ["Based on your actual lender approval", "Compared across lenders for competitiveness", "Locked to the structure you agreed to"] },
    term: { icon: "📅", label: "Term", short: "Term",
      headline: "A term that matches how you own.",
      body: "Your term is set to mirror how long you actually keep and drive your vehicles — so your coverage, payment, and equity all line up with real life instead of a generic contract.",
      benefits: ["Matched to your driving habits from discovery", "Shorter terms build equity faster", "Extended options available for payment relief"] },
    vsc10: { icon: "🛡️", label: "Vehicle Service Contract", short: "VSC",
      headline: "Coverage that outlasts the factory warranty.",
      body: "Your manufacturer's comprehensive coverage ends long before most owners are done with the vehicle. A service contract keeps the mechanical, electrical, and technology components covered after the factory walks away — with parts and labor at today's rates, not tomorrow's.",
      benefits: ["10 years / 120,000 miles of protection", "Covers parts and labor with a $100 deductible", "Rental and roadside benefits while in the shop", "Cancelable anytime for a prorated amount"] },
    vsc7: { icon: "🛡️", label: "Vehicle Service Contract", short: "VSC",
      headline: "Coverage that outlasts the factory warranty.",
      body: "Keeps the mechanical, electrical, and technology components covered after the factory coverage expires — parts and labor at today's rates.",
      benefits: ["7 years / 100,000 miles of protection", "$100 deductible per visit", "Rental and roadside benefits included"] },
    ppm8: { icon: "🔧", label: "Pre-Paid Maintenance", short: "Maintenance",
      headline: "Lock in today's maintenance prices.",
      body: "Every scheduled service for the life of the plan, prepaid at today's rates. How much was an oil change three years ago? Factory-trained technicians, OEM parts, and a documented service history that pays you back at trade-in.",
      benefits: ["8 years / 96,000 miles of scheduled service", "OEM parts and factory-trained technicians", "Inflation-proof — priced at today's rates", "Complete service records boost resale value"] },
    ppm3: { icon: "🔧", label: "Pre-Paid Maintenance", short: "Maintenance",
      headline: "Lock in today's maintenance prices.",
      body: "Every scheduled service in the plan, prepaid at today's rates with factory-trained technicians and OEM parts.",
      benefits: ["3 years / 36,000 miles of scheduled service", "OEM parts and multi-point inspections", "Service history documented for resale"] },
    gap: { icon: "🌉", label: "GAP Coverage", short: "GAP",
      headline: "Protection for the loan, not just the car.",
      body: "If the vehicle is ever totaled or stolen, insurance pays what the car is worth — not what you owe. GAP covers the difference so a total loss doesn't leave you making payments on a car you no longer have.",
      benefits: ["Covers the gap between payoff and insurance settlement", "Protects through the full loan term", "Deductible assistance included"] },
    multi: { icon: "📦", label: "Multi-Protect Bundle", short: "Bundle",
      headline: "One bundle. Four everyday protections.",
      body: "The four most common out-of-pocket repairs — tires and wheels, dents and dings, keys, and windshield chips — bundled into one plan for less than they cost separately.",
      benefits: ["Tire & wheel road hazard repair or replacement", "Paintless dent and ding removal", "Key and remote replacement", "Windshield chip repair"] },
    appear: { icon: "✨", label: "Appearance Protection", short: "Appearance",
      headline: "Keep it showroom-new.",
      body: "Modern paint is thinner and more environmentally fragile than ever, and interiors live hard lives. Appearance protection treats and covers the surfaces the factory warranty explicitly excludes.",
      benefits: ["5 years of exterior paint protection", "Interior stain and fade coverage", "Protects the resale value your trade depends on"] },
    lep: { icon: "🔑", label: "Lease-End Protection", short: "Lease-End",
      headline: "Turn the lease in with confidence.",
      body: "At lease turn-in, the leasing company bills for every scratch, stain, chip, and worn tire. Lease-end protection waives those charges so the car comes back like you drove it — no checkbook required.",
      benefits: ["Waives up to $5,000 in excess wear & tear", "Covers dents, scratches, chips, stains, and tire wear", "Missing parts covered up to $150"] },
    wind: { icon: "🪟", label: "Windshield Protection", short: "Windshield",
      headline: "Chips happen. Bills don't have to.",
      body: "Highway debris doesn't care how new your car is. Windshield protection repairs chips and cracks fast, before they spread into a full replacement.",
      benefits: ["3 years of coverage", "Repairs before cracks spread", "No deductible on covered repairs"] },
    tw5: { icon: "🛞", label: "Tire and Wheel", short: "Tire & Wheel",
      headline: "The road doesn't care about your tires.",
      body: "Potholes, nails, and debris are the most common out-of-pocket surprise a new owner faces, and low-profile tires and alloy wheels make each one more expensive than the last.",
      benefits: ["5 years of tire and wheel coverage", "Repair or replacement after road hazard damage", "Mounting, balancing, and taxes included"] },
    roadhaz: { icon: "🛞", label: "Road Hazard Protection", short: "Road Hazard",
      headline: "The road doesn't care about your tires.",
      body: "Potholes, nails, and debris are the most common out-of-pocket surprise a new owner faces — and low-profile tires and alloy wheels make each incident more expensive than the last one you remember.",
      benefits: ["5 years of tire & wheel coverage", "Repair or replacement from road hazard damage", "Mounting, balancing, and taxes included"] },
    keyrep: { icon: "🗝️", label: "Key Replacement", short: "Key",
      headline: "Easy to misplace, yet costly to replace.",
      body: "Modern keys are as easy to lose as they ever were — but today's encrypted remotes and smart keys have made replacement dramatically more expensive. Key protection covers the cost of replacing your key and remote when they go missing.",
      benefits: ["Up to 84 months of coverage", "Up to $5,000 in total benefits", "Coverage for both key and remote", "Emergency roadside assistance included"] },
    tlp: { icon: "🚙", label: "Total Loss Protection", short: "Total Loss",
      headline: "If the worst happens, start fresh.",
      body: "A total loss shouldn't total your finances. Total loss protection provides a credit toward your replacement vehicle when insurance writes the car off — money that gets you back on the road here.",
      benefits: ["5 years of protection", "Replacement-vehicle credit on a covered total loss", "Works alongside your insurance settlement"] },
    recovery: { icon: "📡", label: "Theft Recovery", short: "Recovery",
      headline: "Stolen doesn't have to mean gone.",
      body: "A recovery system dramatically improves the odds your vehicle comes back — and pays a benefit if it doesn't. It also marks the vehicle as a harder target in the first place.",
      benefits: ["3 years of recovery service", "Benefit paid if the vehicle isn't recovered", "Theft deterrent registered to the VIN"] }
  },

  /* menu programs by deal type: product ids per column */
  programs: {
    finance: {
      /* the kit's seed (v022.25): Preferred holds its four products, $6,897.00
         (the seed's box says $7,551.00, which its own four do not add up to;
         for the kit's next revision). Standard and Budget step down from it,
         the usual menu ladder: Standard without the tire and wheel, Budget the
         service contract and GAP. Every package is priced over the deal's
         own term and rate (§22b, KA-013). */
      preferred: { label: "Preferred", products: ["vsc7", "ppm8", "tw5", "gap"] },
      standard:  { label: "Standard",  products: ["vsc7", "ppm8", "gap"] },
      budget:    { label: "Budget",    products: ["vsc7", "gap"] }
    },
    lease: {
      preferred: { label: "Full Service Lease", products: ["lep", "ppm3", "multi", "appear", "keyrep"] },
      standard:  { label: "Standard Lease",     products: ["lep", "ppm3"] },
      budget:    { label: "Limited Lease",      products: ["vsc10", "wind"] }
    },
    cash: {
      preferred: { label: "Preferred", products: ["vsc10", "ppm8", "multi", "appear", "roadhaz", "keyrep"] },
      standard:  { label: "Standard",  products: ["vsc7", "ppm3", "appear", "tlp"] }
    }
  },

  /* demo inventory (fictional stock; figures modeled on the binder examples) */
  /* colorCode / weight / seats / cyl / fuel are the registration-document
     specs the MV-82 recreation prints (2026-08-20): NY two-letter colour
     code (matches the training registrations), unladen weight, seating,
     cylinders, fuel G. Authored per vehicle rather than parsed from the
     engine string, so a Boxer cannot break a regex. All fictional-plausible,
     like every other spec in this catalog. */
  inventory: [
    { stock: "7H21313", colorCode: "BK", weight: 3890, seats: 5, cyl: 4, fuel: "G", vin: "5NMS4DAL4NH457995", year: 2022, make: "Hyundai", model: "Santa Fe", trim: "Limited", body: "SUV", type: "New",
      /* Fictional consultation fixture: what the guided Discovery can match on. Not equipment verification;
         a feature unspecified on any vehicle stays unknown, never inferred from trim names or blurbs. */
      consultationFeatures: { cargoRoom: true, blindSpot: true, heatedSeats: true, carPlay: true },
      /* the seed prices this unit at selling $41,431 against MSRP $42,910 with
         accessories as the only additions — the demo deal's every downstream
         figure (taxable base $26,700.00, amount financed $38,577.12) derives
         from those two numbers, so it carries no separately-priced factory
         options. Other units keep theirs. */
      msrp: 42910, selling: 41431, includedOptions: 0, miles: 5, ext: "Twilight Black", int: "Gray", drive: "AWD", engine: "2.5L Turbo I4", mpg: "22/28",
      emoji: "🚙", hue: 250,
      blurb: "Panoramic sunroof, heated & ventilated leather, Highway Drive Assist, 360° camera." },
    { stock: "7H21477", colorCode: "GY", weight: 4284, seats: 7, cyl: 6, fuel: "G", vin: "KM8R5DHE6NU334821", year: 2022, make: "Hyundai", model: "Palisade", trim: "Limited", body: "SUV", type: "New",
      msrp: 49605, selling: 52105, includedOptions: 495, miles: 5, ext: "Moonlight Cloud", int: "Beige", drive: "AWD", engine: "3.8L V6", mpg: "19/24",
      emoji: "🚐", hue: 215,
      blurb: "7-passenger captain's chairs, dual sunroofs, Harman Kardon audio, tow package." },
    { stock: "7H21482", colorCode: "WH", weight: 3946, seats: 5, cyl: 4, fuel: "G", vin: "5NMS3DAJ2NH409112", year: 2022, make: "Hyundai", model: "Santa Fe", trim: "Calligraphy", body: "SUV", type: "New",
      msrp: 45765, selling: 45765, includedOptions: 0, miles: 12, ext: "Serenity White", int: "Black", drive: "AWD", engine: "2.5L Turbo I4", mpg: "21/28",
      emoji: "🚙", hue: 0,
      blurb: "Quilted Nappa leather, premium paint, 20\" alloys, remote smart park." },
    { stock: "B220997", colorCode: "RD", weight: 3417, seats: 5, cyl: 4, fuel: "G", vin: "WBA73AK07N7K56863", year: 2022, make: "BMW", model: "2 Series", trim: "228i xDrive Gran Coupe", body: "Sedan", type: "New",
      msrp: 47645, selling: 45035, includedOptions: 1995, miles: 8, ext: "Melbourne Red", int: "Black", drive: "AWD", engine: "2.0L Turbo I4", mpg: "23/33",
      emoji: "🚗", hue: 8,
      blurb: "M Performance package, live cockpit pro, ambient lighting, heated sport seats." },
    { stock: "B220331", colorCode: "BK", weight: 4696, seats: 5, cyl: 6, fuel: "G", vin: "WBA7U2C09NCG55107", year: 2022, make: "BMW", model: "7 Series", trim: "740i xDrive Sedan", body: "Sedan", type: "New",
      msrp: 97615, selling: 91460, includedOptions: 1972, miles: 10, ext: "Carbon Black", int: "Cognac", drive: "AWD", engine: "3.0L Turbo I6", mpg: "20/28",
      emoji: "🚘", hue: 230,
      blurb: "Executive lounge seating, laser headlights, gesture control, sky lounge roof." },
    { stock: "6S20300", colorCode: "GR", weight: 3937, seats: 5, cyl: 4, fuel: "G", vin: "4S4BTGUD6N3123889", year: 2022, make: "Subaru", model: "Outback", trim: "Touring XT", body: "Wagon", type: "New",
      msrp: 41995, selling: 40780, includedOptions: 350, miles: 6, ext: "Autumn Green", int: "Java Brown", drive: "AWD", engine: "2.4L Turbo Boxer", mpg: "23/30",
      emoji: "🚙", hue: 130,
      blurb: "EyeSight driver assist, Nappa leather, 11.6\" touchscreen, hands-free power gate." },
    { stock: "6S20922", colorCode: "BL", weight: 3449, seats: 5, cyl: 4, fuel: "G", vin: "JF2SKAXC4NH477215", year: 2022, make: "Subaru", model: "Forester", trim: "Premium", body: "SUV", type: "New",
      msrp: 31745, selling: 30990, includedOptions: 245, miles: 4, ext: "Horizon Blue", int: "Gray", drive: "AWD", engine: "2.5L Boxer", mpg: "26/33",
      emoji: "🚙", hue: 205,
      blurb: "Panoramic moonroof, X-Mode, heated seats, wireless CarPlay." },
    { stock: "U19834", colorCode: "GY", weight: 3591, seats: 5, cyl: 4, fuel: "G", vin: "5NMS3CAD3LH204577", year: 2020, make: "Hyundai", model: "Santa Fe", trim: "SEL 2.4", body: "SUV", type: "Used",
      msrp: 24990, selling: 23990, includedOptions: 0, miles: 31240, ext: "Machine Gray", int: "Black", drive: "AWD", engine: "2.4L I4", mpg: "21/27",
      emoji: "🚙", hue: 270,
      blurb: "One owner, clean history, new tires, remaining powertrain warranty.",
      /* the Buyers Guide's "manufacturer's warranty still applies": its listing says the powertrain warranty remains.
         A used car without this field is not known to have one, and the box is left open */
      factoryWarranty: true },
    { stock: "U20641", colorCode: "WH", weight: 3582, seats: 5, cyl: 4, fuel: "G", vin: "WBA5R7C55KAJ81226", year: 2019, make: "BMW", model: "3 Series", trim: "330i xDrive", body: "Sedan", type: "CPO",
      msrp: 31490, selling: 30490, includedOptions: 0, miles: 27882, ext: "Alpine White", int: "Oyster", drive: "AWD", engine: "2.0L Turbo I4", mpg: "25/34",
      emoji: "🚗", hue: 195,
      blurb: "Certified pre-owned — 1 yr unlimited-mile CPO coverage, premium package." },
    { stock: "U21077", colorCode: "RD", weight: 4432, seats: 7, cyl: 4, fuel: "G", vin: "4S4WMAPD1L3428441", year: 2020, make: "Subaru", model: "Ascent", trim: "Limited", body: "SUV", type: "CPO",
      msrp: 33985, selling: 32985, includedOptions: 0, miles: 35120, ext: "Crimson Red", int: "Slate", drive: "AWD", engine: "2.4L Turbo Boxer", mpg: "20/26",
      emoji: "🚐", hue: 350,
      blurb: "3-row certified SUV, tow package, heated leather, fresh service." },
    { stock: "7H22208", colorCode: "WH", weight: 4127, seats: 8, cyl: 6, fuel: "G", vin: "KM8SRDHF2NU391004", year: 2022, make: "Hyundai", model: "Palisade", trim: "SEL", body: "SUV", type: "New",
      msrp: 37635, selling: 43134, includedOptions: 0, miles: 24, ext: "Hyper White", int: "Black", drive: "FWD", engine: "3.8L V6", mpg: "19/26",
      emoji: "🚐", hue: 45,
      blurb: "8-passenger, blind-spot collision avoidance, hands-free liftgate." },
    { stock: "6S21440", colorCode: "SL", weight: 3652, seats: 5, cyl: 4, fuel: "G", vin: "4S4BTACC7N3211856", year: 2022, make: "Subaru", model: "Outback", trim: "Premium", body: "Wagon", type: "New",
      msrp: 30070, selling: 29490, includedOptions: 190, miles: 9, ext: "Ice Silver", int: "Gray", drive: "AWD", engine: "2.5L Boxer", mpg: "26/32",
      emoji: "🚙", hue: 170,
      blurb: "All-weather package, 11.6\" touchscreen, adaptive cruise." }
  ],


  testDriveTerms: [
    "I have a valid driver's license to operate a motor vehicle in this state and I presently have in effect liability and property damage insurance that meets or exceeds the minimum state requirements.",
    "I understand that this Test Drive Agreement must be in the vehicle at all times and that I must present it to a law enforcement officer upon request. I am authorized to drive the vehicle up to 20 miles and must return the vehicle to the dealership at the agreed time.",
    "I cannot remove the vehicle from this state or use the vehicle negligently or contrary to law. I must immediately report any damage, accident, theft, or vandalism involving the vehicle to the police, the dealership, and my insurance company.",
    "I have personally inspected the vehicle and found it free from any visible damage and/or defects, except as otherwise noted. I must pay for any loss or damage to the vehicle that occurs while the vehicle is in my possession or control.",
    "If I am in breach of this Agreement or fail to return the vehicle as required, I will be required to pay all expenses incurred by the dealership to have the vehicle returned.",
    "Additional authorized drivers are subject to all of the obligations and responsibilities as set forth in this Agreement."
  ],

  /* Forms the app prints as they were published, pre-filled from the deal (owner, 2026-11-10: "The whole point is to use
     forms that have already been generated, not to recreate them, unless I tell you so"). Each page is the publisher's
     own PDF page, converted to a vector image (pdftocairo -svg) and kept under assets/forms/. `size` is the page in PDF
     points; each box is [x1, y1, x2, y2] in points from the bottom-left corner, read from the PDF's own fillable fields,
     so a value lands where the form's author put the field. Which boxes are filled follows the library's filled
     sample: a redacted box is filled, an open one is left for the pen (RULES.md §3). */
  /* New York's used car lemon law (General Business Law §198-b) as the Buyers Guide discloses it, every term from the
     knowledge library (the owner, 2026-11-10: "Search for the answers inside the knowledge library."). A dealer must
     give a written warranty on a used car bought primarily for personal or household use that costs $1,500 or more
     (the statute exempts a car "sold for less than one thousand five hundred dollars"; the Bill of Rights says "more
     than $1,500", and at exactly $1,500 the statute, the more protective reading, is followed),
     covering the engine, transmission, drive axle, brakes, radiator, steering and alternator (the city's Used Car Bill
     of Rights, right 5). Its length by the car's mileage, in the words of the sample New York sales contract
     (01_Combined_Sample_Transaction_Forms.pdf, page 2, "Used Vehicle Limited Warranty"): "36,000 miles or less, the
     warranty is for 90 days or 4,000 miles, whichever comes first. 36,001 to 79,999 miles, the warranty is for 60
     days or 3,000 miles, whichever comes first. 80,000 to 100,000 miles, the warranty is for 30 days or 1,000 miles,
     whichever comes first." The Bill of Rights says "fewer than 100,000 miles"; the contract covers 100,000 itself,
     and the Buyers Guide follows the contract it becomes part of ("Information on the window form overrides any
     contrary provisions in the contract of sale"), since a warranty beyond the law's is always allowed.
     RIDE_PRICE_CALC.nyUsedWarranty() reads this */
  nyUsedWarranty: {
    minPrice: 1500, maxMiles: 100000, labor: 100, parts: 100,
    /* the statute's own list, section 198-b(b)(2): the Bill of Rights names the first seven and stops; the statute
       goes on to the generator, the starter and the ignition system excluding the battery (CodeRabbit on #275; the
       owner, 2026-11-11: "Go with knowledge based on the New York law.") */
    systems: ["Engine", "Transmission", "Drive axle", "Brakes", "Radiator", "Steering", "Alternator", "Generator", "Starter", "Ignition system excluding the battery"],
    tiers: [{ upTo: 36000, days: 90, miles: 4000 }, { upTo: 79999, days: 60, miles: 3000 }, { upTo: 100000, days: 30, miles: 1000 }]
  },

  /* the words the app itself puts beside an official form while it is signed (the tags, the pad, the dock, the
     customer's finish), in each language the library publishes a form in. A form's own language entry (`t`) adds
     its title and anything only it says, and wins over these. Written for this app, not the city's: a native
     speaker should read them */
  formWords: {
    en: { sign: "Sign", clear: "Clear", done: "Done", finish: "Finish", fit: "Fit page", and: " and ", signOne: " signs on the line", signMany: " sign on the line", thanks: "Thank you, ", signsHere: " signs here", signatureOf: "Signature of " },
    es: { sign: "Firme", clear: "Borrar", done: "Listo", finish: "Finalizar", fit: "Ver página completa", and: " y ", signOne: " firma en la línea", signMany: " firman en la línea", thanks: "Gracias, ", signsHere: " firma aquí", signatureOf: "Firma de " },
    ar: { sign: "وقّع", clear: "مسح", done: "تم", finish: "إنهاء", fit: "عرض الصفحة كاملة", and: " و", signOne: " يوقّع على السطر", signMany: " يوقّعان على السطر", thanks: "شكرًا، ", signsHere: " يوقّع هنا", signatureOf: "توقيع " },
    bn: { sign: "স্বাক্ষর", clear: "মুছুন", done: "সম্পন্ন", finish: "শেষ করুন", fit: "পুরো পৃষ্ঠা দেখুন", and: " ও ", signOne: " লাইনে স্বাক্ষর করুন", signMany: " লাইনে স্বাক্ষর করুন", thanks: "ধন্যবাদ, ", signsHere: " এখানে স্বাক্ষর করুন", signatureOf: "স্বাক্ষর: " },
    zh: { sign: "簽名", clear: "清除", done: "完成", finish: "提交", fit: "查看整頁", and: "和", signOne: "，請在線上簽名", signMany: "，請在線上簽名", thanks: "謝謝，", signsHere: "在此簽名", signatureOf: "簽名：" },
    fr: { sign: "Signer", clear: "Effacer", done: "OK", finish: "Terminer", fit: "Voir la page entière", and: " et ", signOne: " signe sur la ligne", signMany: " signent sur la ligne", thanks: "Merci, ", signsHere: " signe ici", signatureOf: "Signature de " },
    ht: { sign: "Siyen", clear: "Efase", done: "Oke", finish: "Fini", fit: "Wè tout paj la", and: " ak ", signOne: " siyen sou liy lan", signMany: " siyen sou liy lan", thanks: "Mèsi, ", signsHere: " siyen la a", signatureOf: "Siyati " },
    ko: { sign: "서명", clear: "지우기", done: "완료", finish: "제출", fit: "전체 페이지 보기", and: ", ", signOne: " 님, 줄에 서명해 주세요", signMany: " 님, 줄에 서명해 주세요", thanks: "감사합니다, ", signsHere: " 님 서명", signatureOf: "서명: " },
    pl: { sign: "Podpisz", clear: "Wyczyść", done: "Gotowe", finish: "Zakończ", fit: "Pokaż całą stronę", and: " i ", signOne: " podpisuje na linii", signMany: " podpisują na linii", thanks: "Dziękujemy, ", signsHere: " podpisuje tutaj", signatureOf: "Podpis: " },
    ru: { sign: "Подписать", clear: "Очистить", done: "Готово", finish: "Завершить", fit: "Показать всю страницу", and: " и ", signOne: " подписывает на линии", signMany: " подписывают на линии", thanks: "Спасибо, ", signsHere: " подписывает здесь", signatureOf: "Подпись: " },
    ur: { sign: "دستخط", clear: "مٹائیں", done: "ہو گیا", finish: "مکمل کریں", fit: "پورا صفحہ دیکھیں", and: " اور ", signOne: " لائن پر دستخط کریں", signMany: " لائن پر دستخط کریں", thanks: "شکریہ، ", signsHere: " یہاں دستخط کریں", signatureOf: "دستخط: " }
  },

  officialForms: {
    /* the NYC Department of Consumer and Worker Protection's used car contract cancellation option, legal size, in
       every language the knowledge library holds it in (the release's zip: Used-Car-Contract-Cancellation-Option.pdf,
       numbered copy 38, and its -Spanish.pdf, numbered copy 37). The city requires the form in the language the
       contract was negotiated in, so the deal carries which one (deal.cancelOptLang), and every language is
       pre-filled, chosen and signed the same way (owner, 2026-11-10: "All the cancellation options in a different
       language need to be pre-filled as well, with the same functions"). A language is its pages, its own boxes and
       zones (each translation is laid out differently), the locale its dates are written in, and the few words the
       app itself puts beside the form while it is signed (`t`). The filled sample (library 01, pages 6 and 7) fills
       the parties, the vehicle, the date of sale and the deadline, and leaves every choice, signature, notice and
       the trade-in and dealer sections open. No deal number and no customer number are put on a form (the owner,
       the same day: "Do not add a customer number or a deal number to the forms").
       boxes: where a value or mark lands. The two check boxes are the form's own fields; it has no fields on the
       signature lines, so those boxes sit on the lines above the printed labels, read from the page's text.
       zones: where a finger lands while it is signed on screen, wider than the mark it sets: a choice's zone covers
       its check box, its heading and its paragraph; a signature's zone covers its line and the label under it. */
    cancelopt: {
      size: [612, 1008],
      langs: {
        en: {
          label: "English", locale: "en-US",
          pages: ["assets/forms/nyc-cancel-option-p1.svg", "assets/forms/nyc-cancel-option-p2.svg"],
          boxes: {
            buyer: [10, 864, 305, 886], cobuyer: [307, 864, 603, 886],
            dealer: [10, 823, 463, 845], license: [466, 823, 602, 851],
            year: [10, 764, 59, 785], make: [63, 763, 149, 785], model: [155, 764, 249, 783], vin: [257, 763, 449, 781],
            sold: [466, 765, 602, 813], deadline: [13, 733, 599, 752],
            accept: [15, 400, 33, 418], decline: [313, 400, 331, 418],
            acceptBuyer: [59, 351, 300, 371], acceptCo: [59, 321, 300, 341],
            declineBuyer: [355, 351, 596, 371], declineCo: [355, 321, 596, 341]
          },
          zones: {
            accept: [10, 370, 306, 426], decline: [306, 370, 602, 426],
            acceptBuyer: [59, 337, 300, 370], acceptCo: [59, 304, 300, 337],
            declineBuyer: [355, 337, 596, 370], declineCo: [355, 304, 596, 337]
          },
          t: {
            title: "Cancellation option", sign: "Sign", clear: "Clear", done: "Done", finish: "Finish", fit: "Fit page",
            choose: "Choose accept or decline on the form", and: " and ", signOne: " signs on the line", signMany: " sign on the line",
            accepting: "Accepting the option", declining: "Declining the option",
            acceptLabel: "Accept the option", declineLabel: "Decline the option", signsHere: " signs here", signatureOf: "Signature of ",
            thanks: "Thank you, ", youAccepted: "You accepted the cancellation option", youDeclined: "You declined the cancellation option"
          }
        },
        es: {
          label: "Español", locale: "es-US",
          /* this translation's last line sits 26 points from the foot of page 1: the marker is drawn shorter */
          pages: ["assets/forms/nyc-cancel-option-es-p1.svg", "assets/forms/nyc-cancel-option-es-p2.svg"],
          boxes: {
            buyer: [15, 842, 305, 862], cobuyer: [308, 842, 598, 862],
            dealer: [15, 802, 461, 823], license: [463, 802, 597, 822],
            year: [15, 746, 65, 766], make: [66, 748, 152, 766], model: [154, 748, 226, 765], vin: [231, 748, 458, 763],
            sold: [463, 748, 597, 792], deadline: [13, 719, 599, 736],
            accept: [20, 358, 38, 376], decline: [341, 358, 359, 376],
            acceptBuyer: [51, 310, 273, 327], acceptCo: [51, 283, 273, 300],
            declineBuyer: [370, 310, 592, 327], declineCo: [370, 283, 592, 300]
          },
          zones: {
            accept: [18, 332, 322, 384], decline: [322, 332, 600, 384],
            acceptBuyer: [51, 299, 273, 332], acceptCo: [51, 266, 273, 299],
            declineBuyer: [370, 299, 592, 332], declineCo: [370, 266, 592, 299]
          },
          t: {
            title: "Opción de cancelación", sign: "Firme", clear: "Borrar", done: "Listo", finish: "Finalizar", fit: "Ver página completa",
            choose: "Elija aceptar o rechazar en el formulario", and: " y ", signOne: " firma en la línea", signMany: " firman en la línea",
            accepting: "Acepta la opción", declining: "Rechaza la opción",
            acceptLabel: "Aceptar la opción", declineLabel: "Rechazar la opción", signsHere: " firma aquí", signatureOf: "Firma de ",
            thanks: "Gracias, ", youAccepted: "Aceptó la opción de cancelación", youDeclined: "Rechazó la opción de cancelación"
          }
        }
      }
    },
    /* the city's Used Car Consumer Bill of Rights (DCWP, 07/2022), legal size, in all 11 languages the knowledge
       library holds (the release's zip, Consumer-Bill-of-Rights-Used-Car-<Language>.pdf; numbered copies 05 to 15).
       The owner, 2026-11-10: "Pre-fill it, all 11 languages". It carries no box for the deal, so pre-filling it is
       giving the customer the city's own pages in the deal's language; the one thing written on it is the line at
       the foot of page 2, "Consumer Initials or Signature", which the buyer signs with a finger. The label is a heading
       over a drawn line some 38 points below it: `sign` stands on that line and reaches up to the label, both read per
       language from its PDF (in Arabic and Urdu they sit on the left); its zone takes in the line, the label and 10
       points each side, so the pad that opens over the line still fits a phone's screen when zoomed. Each page 1
       carries the city's photo banner, re-saved as JPEG inside the vector page (the text stays vector). The title (`t.title`) is the
       city's own heading in that language. */
    billrights: {
      size: [612, 1008],
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/nyc-bill-of-rights-en-p1.svg", "assets/forms/nyc-bill-of-rights-en-p2.svg"],
          boxes: { sign: [286, 742, 556, 768] }, zones: { sign: [276, 727, 566, 778] }, t: { title: "Used Car Consumer Bill of Rights" } },
        es: { label: "Español", locale: "es-US",
          pages: ["assets/forms/nyc-bill-of-rights-es-p1.svg", "assets/forms/nyc-bill-of-rights-es-p2.svg"],
          boxes: { sign: [286, 625, 556, 651] }, zones: { sign: [276, 610, 566, 662] }, t: { title: "Declaración de derechos del consumidor en relación con carros usados" } },
        ar: { label: "العربية", locale: "ar", rtl: true,
          pages: ["assets/forms/nyc-bill-of-rights-ar-p1.svg", "assets/forms/nyc-bill-of-rights-ar-p2.svg"],
          boxes: { sign: [56, 784, 326, 810] }, zones: { sign: [46, 769, 336, 819] }, t: { title: "لائحة حقوق المستهلكين للسيارات المستعملة" } },
        bn: { label: "বাংলা", locale: "bn",
          pages: ["assets/forms/nyc-bill-of-rights-bn-p1.svg", "assets/forms/nyc-bill-of-rights-bn-p2.svg"],
          boxes: { sign: [282, 728, 553, 754] }, zones: { sign: [272, 713, 563, 763] }, t: { title: "ব্যবহৃত গাড়ির ক্রেতাদের অধিকারের বিল" } },
        zh: { label: "繁體中文", locale: "zh-Hant",
          pages: ["assets/forms/nyc-bill-of-rights-zh-p1.svg", "assets/forms/nyc-bill-of-rights-zh-p2.svg"],
          boxes: { sign: [286, 791, 556, 817] }, zones: { sign: [276, 776, 566, 828] }, t: { title: "二手汽車消費者權利法案" } },
        fr: { label: "Français", locale: "fr",
          pages: ["assets/forms/nyc-bill-of-rights-fr-p1.svg", "assets/forms/nyc-bill-of-rights-fr-p2.svg"],
          boxes: { sign: [286, 605, 556, 631] }, zones: { sign: [276, 590, 566, 642] }, t: { title: "Véhicules d’occasion : Déclaration des droits du consommateur" } },
        ht: { label: "Kreyòl Ayisyen", locale: "ht",
          pages: ["assets/forms/nyc-bill-of-rights-ht-p1.svg", "assets/forms/nyc-bill-of-rights-ht-p2.svg"],
          boxes: { sign: [286, 734, 556, 760] }, zones: { sign: [276, 719, 566, 771] }, t: { title: "Deklarasyon Dwa Konsomatè pou Machin Dezyèm Men" } },
        ko: { label: "한국어", locale: "ko",
          pages: ["assets/forms/nyc-bill-of-rights-ko-p1.svg", "assets/forms/nyc-bill-of-rights-ko-p2.svg"],
          boxes: { sign: [286, 763, 556, 789] }, zones: { sign: [276, 748, 566, 797] }, t: { title: "중고차 소비자의 권리" } },
        pl: { label: "Polski", locale: "pl",
          pages: ["assets/forms/nyc-bill-of-rights-pl-p1.svg", "assets/forms/nyc-bill-of-rights-pl-p2.svg"],
          boxes: { sign: [286, 601, 556, 627] }, zones: { sign: [276, 586, 566, 636] }, t: { title: "Karta praw konsumenta nabywającego używany samochód" } },
        ru: { label: "Русский", locale: "ru",
          pages: ["assets/forms/nyc-bill-of-rights-ru-p1.svg", "assets/forms/nyc-bill-of-rights-ru-p2.svg"],
          boxes: { sign: [286, 483, 556, 509] }, zones: { sign: [276, 468, 566, 519] }, t: { title: "Билль о правах потребителей при покупке подержанного автомобиля" } },
        ur: { label: "اردو", locale: "ur", rtl: true,
          pages: ["assets/forms/nyc-bill-of-rights-ur-p1.svg", "assets/forms/nyc-bill-of-rights-ur-p2.svg"],
          boxes: { sign: [56, 622, 326, 648] }, zones: { sign: [46, 607, 336, 656] }, t: { title: "پرانی کار صارفین کے حقوق کا بل" } }
      }
    },
    /* the FTC Buyers Guide (16 C.F.R. 455), letter size: the FTC's own blank fillable form, from the knowledge library
       (cfr_buyers_guides_english.pdf). The owner, 2026-11-10: "I updated a better form than that one in the releases
       the knowledge library. Check the new form that I uploaded. CFR buyers guide English." It replaced a car maker's
       certified sticker that had boxes printed with an X and the maker's name at its foot; this one is blank and
       unbranded, so nothing is covered. Its three pages are the "As Is" front, the "Implied Warranties Only" front (for
       a state that bars As Is sales; New York does not, so it is not used) and the back: the app prints the As Is
       front and the back. Every box below is the form's own field (VehicleMake, Model, Year, VIN, Warranty, Labor,
       Parts, SystemsCovered1 to 5, Duration1 to 5, NonDealerWarranty, ServiceContract, DealerName, DealerAddress,
       DealerPhone), in PDF points from the bottom-left. The first request: "Let's work on the buyer's guide. Make sure
       that you know what needs to be pre-filled based on the deal." What the deal fills, by the federal rule and the
       FTC's dealer guide in the library (NIADA-Dealer-Guide-Used-Cars.pdf, pages 2 to 8): the vehicle on the front; the
       warranty section, which New York fills with the warranty its law requires (the owner's answer: "Fill it from
       the deal"; nyUsedWarranty below); the non-dealer warranties from the vehicle; and on the back the dealership's
       name, address and telephone. Left open: DealerEmail (the dealership keeps none) and ComplaintContact (the owner:
       "We'll come back to this. Depending on the dealership, they're going to have an assigned rep"). The rule's
       optional receipt line ("I hereby acknowledge receipt of the Buyers Guide at the closing of this sale"), which the
       owner chose, is printed in the back's open space above the dealer box and signed by finger. */
    buyersguide: {
      size: [612, 792], paper: "letter",
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/ftc-buyers-guide-en-front.svg", "assets/forms/ftc-buyers-guide-en-back.svg"],
          boxes: {
            make: [75.7, 642.3, 198.2, 660.3], model: [198.9, 642.3, 289.6, 660.3], year: [290.6, 642.3, 381.4, 660.3], vin: [382.7, 642.3, 537.6, 660.3],
            asIs: [81.2, 573.9, 103.2, 595.9], dealer: [81.2, 523.8, 103.2, 545.8], full: [95.0, 506.1, 103.0, 514.1], limited: [95.0, 488.1, 103.0, 496.1],
            labor: [272.5, 484.0, 299.5, 497.2], parts: [361.0, 484.0, 388.0, 497.2],
            systemsLines: [[79.2, 417.6, 295.2, 432.0], [79.2, 402.5, 295.2, 416.9], [79.2, 387.5, 295.2, 401.9], [79.2, 372.4, 295.2, 386.8], [79.2, 357.3, 295.2, 371.7]],
            durationLines: [[309.6, 417.6, 525.6, 432.0], [309.6, 402.5, 525.6, 416.9], [309.6, 387.5, 525.6, 401.9], [309.6, 372.4, 525.6, 386.8], [309.6, 357.3, 525.6, 371.7]],
            mfr: [81.3, 320.7, 89.3, 328.7], mfrUsed: [81.3, 297.2, 89.3, 305.2], other: [81.3, 280.8, 89.3, 288.8], service: [81.3, 230.9, 89.3, 238.9],
            /* the back's three fields, set on their printed lines (194, 169 and 144 points) under their labels: the
               PDF's own field boxes hang 3 points below those lines, so the values would sit on the line */
            dealerName: [90.0, 195.0, 522.0, 208.4], address: [90.0, 170.0, 522.0, 183.4], phone: [90.0, 145.0, 288.8, 158.4],
            /* the receipt line goes in the complaints-contact space, as the FTC's dealer guide in the library says it
               must (NIADA-Dealer-Guide-Used-Cars.pdf, page 2: "The signature line and the required disclosure must
               appear in the space provided for the name of the individual to be contacted in the event of complaints
               after the sale"; the owner, 2026-11-11: "Follow the FTC guide at all times."). That space is the band
               on the form's line at 119 points, under its label: the rule's sentence on the left, the buyer's
               signature on the right, standing on that printed line, "Buyer signature" under it. The label's row
               keeps its right side (complaints, below) for the assigned rep's name, still to come */
            ack: [90, 119.8, 312, 133.4], ackLabel: [318, 109.5, 522, 118.5],
            sign: [318, 119.8, 522, 133.4],
            complaints: [258, 134, 522, 144]
          },
          /* the tap target and the phone's zoom take the whole complaints-contact space, so the buyer reads the
             sentence while signing; the pad opens over that width, taller than the line, as its own size would be
             too small to draw in */
          zones: { sign: [78, 104, 530, 147] },
          pads: { sign: [80, 8, 526, 290] },
          t: { title: "Buyers Guide" } }
      }
    },
    /* the New York DMV's Odometer and Damage Disclosure Statement, MV-103 (5/25), letter size, one page: the DMV's
       own fillable form from the knowledge library (mv103.pdf; the numbered copy 44 is a scan of the same form).
       The owner, 2026-11-11: "Odometer & Damage Disclosure", "Pre-fill it". This entry is the statement for the car
       the customer buys: the dealership is the seller and the buyer the new owner. (The trade-in's statement, where
       the customer is the seller, is its own step, on the owner's word: "Sold car first, trade-in after".)
       Every box is the form's own field, in PDF points from the bottom-left. The deal fills the odometer reading in
       its six cells, the vehicle, the seller (the dealership) and the new owner (the buyer). The seller's check
       boxes (how many digits the odometer has; actual mileage, over its limits, or not the actual mileage; wrecked or
       not) are set from the car's record and the advisor can change them on the form before the customer signs (the
       owner: "From the car's record, changeable"). The seller's signature and its date are left for the pen (the
       owner: "Leave it for the pen"). The buyer signs the New Owner's Signature line with a finger; the date beside
       it is the day signed. The two blanks before "has five digits" and "has six digits" are left open.
       zones: where a finger lands. A check box's zone takes in its words; the signature's is the whole new owner
       block, so a phone zooms to it, and `pads` gives the pad room the 15-point line does not. */
    mv103: {
      size: [612, 792], paper: "letter",
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/nys-mv103-en.svg"],
          boxes: {
            reading: [49.1, 529.0, 153.6, 550.9],
            /* the check boxes as they are drawn: the form's own fields reach past the printed squares, up and right */
            five: [210.5, 536.0, 221.0, 546.5], six: [210.2, 508.0, 220.7, 518.5],
            actual: [53.4, 478.4, 63.9, 488.9], exceeds: [53.4, 440.5, 63.9, 451.0], notActual: [53.4, 398.5, 63.9, 409.0],
            damaged: [333.0, 297.8, 352.6, 317.2], notDamaged: [430.8, 297.8, 450.4, 317.2],
            year: [36.8, 197.9, 108.8, 212.4], make: [110.3, 197.9, 190.4, 213.1], model: [191.2, 197.9, 267.2, 212.4],
            body: [267.8, 197.9, 329.2, 211.6], vin: [329.7, 197.9, 575.7, 212.0],
            sellerName: [297.4, 173.2, 575.6, 186.3], sellerStreet: [36.7, 148.7, 575.3, 162.3], sellerCity: [36.5, 124.4, 330.1, 138.3],
            sellerState: [330.7, 124.4, 384.8, 138.6], sellerZip: [385.3, 124.4, 482.0, 138.5],
            ownerName: [297.3, 99.7, 575.3, 114.3], ownerStreet: [36.7, 75.2, 575.3, 88.9], ownerCity: [36.6, 51.2, 330.1, 65.7],
            ownerState: [330.7, 51.3, 386.1, 65.5], ownerZip: [386.8, 51.2, 483.2, 65.7], ownerDate: [484.1, 51.2, 575.6, 67.0],
            sign: [52, 99.7, 294, 114.3]
          },
          zones: {
            five: [204, 527, 420, 559], six: [204, 495, 420, 527],
            actual: [46, 462, 580, 496], exceeds: [46, 424, 580, 459], notActual: [46, 384, 580, 418],
            damaged: [326, 292, 424, 326], notDamaged: [425, 292, 580, 326],
            sign: [30, 86, 300, 128]
          },
          pads: { sign: [34, 8, 296, 196] },
          t: { title: "Odometer and Damage Disclosure Statement" } }
      }
    },
    /* the same DMV form, MV-103, for the trade-in (the owner, 2026-11-11: "Go, build the trade-in version"): the
       customer is the seller and the dealership the new owner, so everything swaps sides. The deal fills the
       trade-in's reading and vehicle, the customer as seller and the dealership as new owner. The statements are the
       seller's, and here the seller is the customer: the customer taps them on the form (the six-digit box comes
       checked, as nearly every odometer has six; the mileage and the wrecked statements are the customer's to make,
       so they come open and tagged), then signs the Seller's Signature line with a finger; the date beside it is the
       day signed. The new owner's signature and date, the dealership's, are left for the pen, as the dealership's
       line is on the sold car's statement. Same page and the same fields as mv103; only the signature line, its
       zone and its pad move up to the seller's block. */
    odometer: {
      size: [612, 792], paper: "letter",
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/nys-mv103-en.svg"],
          boxes: {
            reading: [49.1, 529.0, 153.6, 550.9],
            five: [210.5, 536.0, 221.0, 546.5], six: [210.2, 508.0, 220.7, 518.5],
            actual: [53.4, 478.4, 63.9, 488.9], exceeds: [53.4, 440.5, 63.9, 451.0], notActual: [53.4, 398.5, 63.9, 409.0],
            damaged: [333.0, 297.8, 352.6, 317.2], notDamaged: [430.8, 297.8, 450.4, 317.2],
            year: [36.8, 197.9, 108.8, 212.4], make: [110.3, 197.9, 190.4, 213.1], model: [191.2, 197.9, 267.2, 212.4],
            body: [267.8, 197.9, 329.2, 211.6], vin: [329.7, 197.9, 575.7, 212.0],
            sellerName: [297.4, 173.2, 575.6, 186.3], sellerStreet: [36.7, 148.7, 575.3, 162.3], sellerCity: [36.5, 124.4, 330.1, 138.3],
            sellerState: [330.7, 124.4, 384.8, 138.6], sellerZip: [385.3, 124.4, 482.0, 138.5], sellerDate: [482.9, 124.4, 575.3, 138.9],
            ownerName: [297.3, 99.7, 575.3, 114.3], ownerStreet: [36.7, 75.2, 575.3, 88.9], ownerCity: [36.6, 51.2, 330.1, 65.7],
            ownerState: [330.7, 51.3, 386.1, 65.5], ownerZip: [386.8, 51.2, 483.2, 65.7],
            sign: [52, 173.2, 294, 187.8]
          },
          zones: {
            five: [204, 527, 420, 559], six: [204, 495, 420, 527],
            actual: [46, 462, 580, 496], exceeds: [46, 424, 580, 459], notActual: [46, 384, 580, 418],
            damaged: [326, 292, 424, 326], notDamaged: [425, 292, 580, 326],
            /* each group of statements, as a phone zooms to it before a box is chosen */
            group_digits: [200, 495, 420, 559], group_mileage: [40, 384, 330, 496], group_damage: [300, 286, 590, 330],
            sign: [30, 160, 300, 202]
          },
          pads: { sign: [34, 82, 296, 270] },
          t: { title: "Odometer and Damage Disclosure Statement", checkBoxes: "Check the boxes on the form" } }
      }
    },
    /* the New Car Lemon Law Bill of Rights, Ride Price's own page (the owner, 2026-11-11: "Let's work on the New Car
       Lemon Law Bill of Rights", "Create our own"). The library's copy (25) is a dealer's scan with nine of the ten
       rights, typing slips and a click-to-sign box, and the law says the notice's text "shall be identical" to its
       own: so the page is drawn by the app (`own`: no training-sample marks, it is no government form), with the
       notice of General Business Law 198-a(m)(2) word for word from the library's guide
       (new_car_lemon_law_guide.pdf, pages 22 and 23), in ten point bold type (the law asks eight at least). Under
       it, a line that the buyer received it, the buyer's name, the vehicle and its VIN from the deal, and the
       buyer's signature by finger with the day signed. New cars only (the owner): a stock number that is not a
       used one. Boxes are PDF points from the bottom-left, as the page was drawn. */
    lemonlaw: {
      size: [612, 792], paper: "letter", own: true,
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/rp-new-car-lemon-law-en.svg"],
          boxes: { buyer: [54, 106.5, 214, 121], vehicle: [226, 106.5, 392, 121], vin: [404, 106.5, 558, 121],
            sign: [54, 52.5, 392, 78], date: [404, 52.5, 558, 67] },
          zones: { sign: [44, 34, 402, 90] },
          pads: { sign: [58, 8, 388, 200] },
          t: { title: "New Car Lemon Law Bill of Rights" } }
      }
    },
    /* the Limited Power of Attorney, Ride Price's own page (the owner, 2026-11-11: "Limited Power Attorney",
       "Create our own"): the library holds two, both scans, one under an outside tag service's name (22) and one a
       dealer's with its header blacked out (28). The page is in the words of 22, with no company on it but Ride
       Price. The customer appoints the dealership (the owner: "Ride Price Motors") to apply for title and
       registration of the vehicle described. The deal fills the customer's name and address, the dealership's name
       and address as attorney-in-fact, and the vehicle's year, make and VIN; the date is the day signed. The
       customer's address line is added to 22's words because the DMV asks a power of attorney to carry it (library:
       NYS.DMV.CR-78.Regulations.pdf, MV-902's instructions: "name and address of person or company that gave POA").
       A notary must witness the signature, so it is signed by finger on the advisor's tablet in the store and
       never by text link (the owner: "Finger on the tablet, in the store"; SIGN_FORMS.lpoa.storeOnly); the notary's
       date and signature are left for the pen. Boxes are PDF points from the bottom-left, as the page was drawn. */
    lpoa: {
      size: [612, 792], paper: "letter", own: true,
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/rp-limited-poa-en.svg"],
          boxes: { date: [100, 654.5, 290, 669], giver: [112, 620.5, 540, 635], giverAddr: [90, 592.5, 540, 607],
            agent: [72, 526.5, 540, 541], agentAddr: [90, 486.5, 540, 501],
            year: [142, 248.5, 290, 263], make: [374, 248.5, 540, 263], vin: [222, 208.5, 540, 223],
            sign: [72, 148.5, 380, 174] },
          zones: { sign: [62, 130, 390, 186] },
          pads: { sign: [76, 60, 376, 250] },
          t: { title: "Limited Power of Attorney" } }
      }
    },
    /* the two privacy notices of the knowledge library, Reference 1 (29) and Reference 2 (30), each pre-filled as it
       is (the owner, 2026-11-11: "Privacy Notice is next"; "Please fill in both reference 1 and reference 2 there
       together."; "Where it says the dealership that's where we input the dealership name."). Both are scans of a
       dealer's notice in the federal "FACTS" layout with that dealer's name, logo and footer blacked out. Their pages
       are the scans with those bars made white (`own`: no government form, so no training-sample marks), and the
       dealership's name is written wherever a name was blacked out (`names`). Each notice keeps its own answers in
       the sharing table; they differ, and are not the app's to choose. "Our Website" stays open (the dealership
       keeps none). The customer signs by finger (the owner: "Finger signature").
       Reference 1 ends "Delivered & Acknowledged Electronically ____" and "Consumer Name: ____": the signature goes
       on the first line and the customer's name on the second.
       Reference 2 ends "Received this notice on ____" and two lines marked "Signed:": the day signed goes on the
       first; the buyer signs the left line and a co-buyer, when the deal has one, the right. */
    privacy1: {
      size: [612, 792], paper: "letter", own: true,
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/privacy-notice-1-en-p1.svg", "assets/forms/privacy-notice-1-en-p2.svg"],
          names: [{ page: 0, box: [229, 728, 470, 743] }],
          boxes: { consumer: [143, 55, 400, 70], sign: [256, 130, 400, 150] },
          zones: { sign: [40, 110, 410, 166] },
          pads: { sign: [60, 30, 400, 230] },
          t: { title: "Privacy Notice" } }
      }
    },
    privacy2: {
      size: [612, 792], paper: "letter", own: true,
      langs: {
        en: { label: "English", locale: "en-US",
          pages: ["assets/forms/privacy-notice-2-en-p1.svg", "assets/forms/privacy-notice-2-en-p2.svg"],
          names: [{ page: 0, box: [218, 717, 314.5, 732] }, { page: 0, box: [415, 407, 520.5, 426] },
            { page: 1, box: [100, 704, 191.5, 719] }, { page: 1, box: [100, 633, 191.5, 647] },
            { page: 1, box: [291, 315, 388.5, 333] }, { page: 1, box: [291, 258, 388.5, 276] }, { page: 1, box: [291, 186, 388.5, 205] }],
          boxes: { received: [164, 130, 452, 150], sign: [92, 53, 242, 79], coSign: [292, 53, 442, 79] },
          /* the two lines sit side by side: each zone is its own half of the foot, and each pad stays inside it,
             so a phone zoomed to one line shows that signer's pad whole */
          zones: { sign: [30, 36, 248, 92], coSign: [250, 36, 580, 92] },
          pads: { sign: [32, 8, 246, 196], coSign: [300, 8, 560, 196] },
          t: { title: "Privacy Notice" } }
      }
    }
  },

  /* `code` is the permanent wire number the deal-jacket marker prints on a
     document the app generated. Never renumber one and never reuse a retired
     code — old paper in a filing cabinet would start meaning something else. */
  dealForms: [
    { id: "privacy", label: "Privacy Policy", group: "Delivery Forms", code: 1 },
    { id: "settings", label: "Personalized Setting Sheet", group: "Delivery Forms", code: 2 },
    { id: "accsheet", label: "Accessory Sell Sheet", group: "Delivery Forms", code: 3 },
    { id: "tqi", label: "TQI Checklist", group: "Delivery Forms", code: 4 },
    { id: "poa", label: "Power of Attorney Forms", group: "Motor Vehicle Forms", code: 5 },
    { id: "reg", label: "Registration & Title Application", group: "Motor Vehicle Forms", code: 6 },
    { id: "license", label: "Driver's License", group: "Motor Vehicle Forms", code: 7 },
    { id: "plates", label: "Transfer Plates Registration", group: "Motor Vehicle Forms", code: 8 },
    { id: "contracts", label: "Signed Contracts", group: "Financing Forms", code: 9 },
    { id: "creditmatch", label: "Signed Matching Credit App", group: "Financing Forms", code: 10 },
    { id: "fimenu", label: "F&I Menu Forms", group: "Financing Forms", code: 11 },
    { id: "riskdisc", label: "Risk-Based Pricing Disclosure", group: "Financing Forms", code: 12 },
    { id: "insurance", label: "Auto Insurance Card (Binder)", group: "Financing Forms", code: 13 },
    { id: "title", label: "Sign Title / Duplicate Title Form", group: "Trade-In Forms", code: 14 },
    { id: "lienrel", label: "Lien Release Letter", group: "Trade-In Forms", code: 15 },
    { id: "appraisal", label: "Appraisal Sheet", group: "Trade-In Forms", code: 16 },
    /* added 2026-08-16 with the jacket redesign — codes are permanent wire
       numbers, so new entries always take the next unused number */
    { id: "paystub", label: "Proof of Income (Paystub)", group: "Financing Forms", code: 17 },
    /* since 2026-11-11 the DMV's MV-103 for the trade-in, pre-filled (officialForms.odometer); a deal has it only
       when it has a trade-in */
    { id: "odometer", label: "Odometer Disclosure Statement", group: "Trade-In Forms", code: 18, tradeOnly: true },
    { id: "tradetitle", label: "Trade Title", group: "Trade-In Forms", code: 20 },
    { id: "tradereg", label: "Trade Registration", group: "Trade-In Forms", code: 21 },
    { id: "payoff", label: "Payoff Statement", group: "Trade-In Forms", code: 22 },
    { id: "gapwaiver", label: "GAP Waiver / Addendum", group: "Financing Forms", code: 19 },
    /* added 2026-11-10: the city's own form, pre-filled (officialForms.cancelopt, above) */
    { id: "cancelopt", label: "Used Car Contract Cancellation Option", group: "Delivery Forms", code: 23, usedOnly: true },
    /* added 2026-11-10: the city's own Bill of Rights in 11 languages, pre-filled (officialForms.billrights) */
    { id: "billrights", label: "Used Car Consumer Bill of Rights", group: "Delivery Forms", code: 24, usedOnly: true },
    /* added 2026-11-10: the FTC Buyers Guide, pre-filled from the deal (officialForms.buyersguide) */
    { id: "buyersguide", label: "Buyers Guide", group: "Delivery Forms", code: 25, usedOnly: true },
    /* added 2026-11-11: the DMV's MV-103 for the car the customer buys, pre-filled (officialForms.mv103). It goes
       with any car, new or used. The older "odometer" entry above is the trade-in's statement, still to be built */
    { id: "mv103", label: "Odometer and Damage Disclosure Statement", group: "Delivery Forms", code: 26 },
    /* added 2026-11-11: Ride Price's own New Car Lemon Law Bill of Rights (officialForms.lemonlaw); new cars only */
    { id: "lemonlaw", label: "New Car Lemon Law Bill of Rights", group: "Delivery Forms", code: 27, newOnly: true },
    /* added 2026-11-11: Ride Price's own Limited Power of Attorney, the customer appointing the dealership for the
       title and registration of the car bought (officialForms.lpoa). The older "poa" entry is the trade-in's, for a
       trade titled to someone else */
    { id: "lpoa", label: "Limited Power of Attorney", group: "Motor Vehicle Forms", code: 28 },
    /* added 2026-11-11: the library's two privacy notices, each pre-filled as it is (officialForms.privacy1 and
       privacy2). The older "privacy" entry above is the app's own placeholder, left as it was */
    { id: "privacy1", label: "Privacy Notice (Reference 1)", group: "Delivery Forms", code: 29 },
    { id: "privacy2", label: "Privacy Notice (Reference 2)", group: "Delivery Forms", code: 30 }
  ],

  /* the three documents a client sends through the text-request link (owner's
     prototype, matched element-for-element 2026-08-18). Keyed by the dealForms
     id. The scripted verification beats live here: missingPage fires while the
     page count is under minPages; exception marks the first complete attempt
     accepted with its reason said (dates are computed at run time from the
     +days offsets). `checks`
     are the prototype's per-document review criteria, kept as reference data
     even though the current flow verifies instantly. */
  clientDocs: {
    insurance: {
      icon: "🛡", short: "Insurance Card", plainReason: "Needed for delivery",
      /* one plain line under the row title: what to bring, not why */
      sub: "Current binder or card",
      requirement: "Must show the vehicle by VIN or description, your name, the policy number, effective dates covering today, and comprehensive plus collision coverage. If the card runs to two pages, add both.",
      minPages: 1,
      multiNote: "May be multi-page. If your insurance card or binder has a second page, add both before you finish.",
      /* the kit's seed (docs/kit/SEED-DATA.md, "Insurance exception"): the card the customer has expires in 12 days,
         and the page names the reason and still allows sending it. The owner's answer A on KA-003 (2026-09-28): the
         card is taken the first time, and its row says why it needs attention. The prototype refused it as a scripted
         beat ("Expires within 45 days") and took the retake. A later card comes clean. */
      exception: { days: 12, reason: "Coverage must be in force at delivery" },
      checks: ["Vehicle matches or VIN matches", "Customer name and policy number are visible", "Effective dates include today", "Comprehensive and collision coverage are shown", "All pages are present if the card spans two pages"],
      sortDetail: "Active coverage",
      verifiedSummary: "VIN, customer name, and policy dates align with the active deal."
    },
    license: {
      icon: "🪪", short: "License", plainReason: "Needed for registration",
      /* one plain line under the row title: what to bring, not why */
      sub: "Front and back",
      requirement: "Front and back, unexpired, name matching the credit application. Not a photo of a photo, not a screenshot, not a temporary paper permit unless you also add the expired card.",
      minPages: 2,
      multiNote: "Two sides required. Capture the front and back — you can add the second side from the review screen.",
      missingPage: { title: "Back of Driver's License is missing", description: "Please capture both the front and back before submitting again.", action: "Add back" },
      checks: ["Front image is present and readable", "Back image is present and readable", "License is unexpired", "Name matches the credit application", "Image is an original capture, not a screenshot/photo of a photo"],
      sortDetail: "License unexpired",
      verifiedSummary: "Front and back are readable, the license is unexpired, and the customer name matches the credit application."
    },
    paystub: {
      icon: "📄", short: "Paystub", plainReason: "Bank requirement",
      /* one plain line under the row title: what to bring, not why */
      sub: "Two recent paystubs",
      requirement: "Your two most recent consecutive stubs, each showing employer name, pay period dates, and year-to-date gross. If you're self-employed, add “Other income type” instead.",
      minPages: 2,
      multiNote: "Two paystubs required. Add your two most recent consecutive stubs.",
      altIncome: true,
      missingPage: { title: "Second paystub is missing", description: "Please upload your two most recent consecutive paystubs.", action: "Add paystub" },
      checks: ["Two consecutive paystubs are present", "Employer name is visible", "Pay period dates are visible", "Year-to-date gross is visible", "Customer name matches the application"],
      sortDetail: "Two consecutive stubs",
      verifiedSummary: "Two consecutive paystubs were detected and the employer, pay dates, YTD gross, and customer name are readable."
    }
  },

  /* The demo deal opens part-way through, the way a real jacket is found
     mid-deal (owner, 2026-08-18). Only documents this deal has genuinely
     produced are listed — the drive is done, the trade is appraised — and
     each is recorded honestly as taken in by hand, never as a machine
     check. Empty this array to have the demo start with nothing collected. */
  seedJacket: [
    { id: "form-tradetitle", note: "read from the title John brought in" },
    { id: "form-tradereg", note: "read from the registration John brought in" },
    { id: "form-payoff", note: "read — expired 01/01/2025, override recorded" },
    { id: "idverify-primary", note: "photo captured against the license, then discarded" },
    { id: "testdrive", note: "signed before the drive — a record, not a funding requirement" }
  ],

  /* the documents the portal itself prints — the only ones it can ever
     recognise coming back, because it is the one that marked them */
  printedDocs: [
    { id: "cover", label: "Deal Cover Sheet", group: "Deal Packet", code: 41 },
    { id: "agreement", label: "Base Payment Agreement", group: "Deal Packet", code: 42 },
    { id: "repayment", label: "Repayment Options", group: "Deal Packet", code: 43 },
    { id: "testdrive", label: "Test Drive Agreement", group: "Deal Packet", code: 44 },
    { id: "delivery", label: "Delivery Checklist", group: "Deal Packet", code: 45 },
    { id: "rebates", label: "Applied Rebates", group: "Deal Packet", code: 46 },
    { id: "quote", label: "Saved Quote", group: "Deal Packet", code: 47 },
    /* the lending lane's own records (owner's package v032, 2026-09-04). They
       are documents, not milestones: an identity verification record belongs
       to ONE person and files on its own, a joint application is a SINGLE
       document that cannot file until both halves exist, and the approval is
       the lender's answer — which is why the count moves 11 · 12 · 13 · 14
       through the flow and does not move when an advisor merely finishes
       their own side (chrome rule §19a). Codes are permanent wire numbers, so
       new entries take the next unused ones. */
    { id: "idverify-primary", label: "Identity Verification — Buyer", group: "Deal Packet", code: 48 },
    { id: "idverify-cobuyer", label: "Identity Verification — Co-Buyer", group: "Deal Packet", code: 49 },
    { id: "creditapp", label: "Submitted Credit Application", group: "Deal Packet", code: 50 },
    { id: "approval", label: "Lender Approval", group: "Deal Packet", code: 51 }
  ],

  seedCustomers: [
    { id: "c-demo1", first: "John", last: "Smith", middle: "", email: "jsmithtest@testing.com", phone: "(718) 555-0134",
      address: "31-14 Broadway", city: "Astoria", state: "NY", zip: "11106", creditScore: 740, createdAt: "2026-07-10T16:00:00Z" },
    /* Cheri carries the licence from prop 2 — a customer scanned on an earlier
       visit. Cheri is what the manual licence-number search and a confident
       LICENSE MATCH have to find; John deliberately has neither licence nor
       date of birth, so a prop-1 scan still exercises the weaker name match
       and its side-by-side comparison. */
    { id: "c-demo2", first: "Cheri", last: "Bridwell", middle: "", email: "cbridwell@testing.com", phone: "(347) 555-1212",
      dob: "1990-11-02", license: { number: "T-0000102", state: "NY", expires: "2028-11-02" },
      address: "1 Grand Army Plaza", city: "Brooklyn", state: "NY", zip: "11238", creditScore: 705, createdAt: "2026-07-08T19:30:00Z" },
    /* Priya Patel funded a contract 15 days ago (chrome rule v022 seed; the
       contract's date moves with today, KA-031; this record keeps the Aug 14
       first visit, so New visit's Recent customers keeps its order): Priya
       exists so the Team Lead's history has one funded deal to show behind
       the date control. Not present on the
       floor. The record is COMPLETE — phone and email are both required on
       every customer record (owner, 2026-08-23), and a contract does not fund
       without a registration address. All fictional, like every other
       identity here. */
    { id: "c-demo3", first: "Priya", last: "Patel", middle: "", email: "ppatel@testing.com", phone: "(917) 555-0164",
      address: "41-15 Bell Blvd", city: "Bayside", state: "NY", zip: "11361", creditScore: 720, createdAt: "2026-08-14T15:05:00Z" },
    /* Marcus exists BEFORE any scan (scan-license seed v023): the profile Marcus's
       secure upload link created — phone and email on record, no licence, no
       date of birth, and no address until a licence supplies one. createdVia
       says so, and the scanner reads it: Marcus's name is claimed, not verified,
       so prop 3 finds no match, the typed number reaches the conflict sheet,
       and the verified code links the scanned licence onto this very record.
       Today's link — sent by Text at 11:38, so the Customers list reads Remote
       (KA-008) — is stamped by the store (fresh() and load(), seedMarcusLink),
       on the clock like John's arrival. It is not written here: a fixed field
       would reach load()'s migration without its time and never be stamped. */
    { id: "c-demo4", first: "Marcus", last: "Alvarez", middle: "", email: "malvarez@testing.com", phone: "(646) 555-0900",
      createdVia: "link", creditScore: 700, createdAt: "2026-09-04T15:38:00Z" }
  ],

  /* license-scan prop personas — ALL FICTIONAL, printed as training props.
     prop 1 & 2 mirror the seed customers so a fresh demo shows "existing
     customer found"; 3–5 demo "new customer created". The barcode on each
     printed prop back encodes only the prop number — the scanner can never
     read anything else. */
  licenseProps: [
    { prop: 1, first: "John", middle: "A", last: "Smith", dob: "1987-03-14",
      license: { number: "T-0000101", state: "NY", expires: "2029-03-14" },
      address: "31-14 Broadway", city: "Astoria", state: "NY", zip: "11106",
      issued: "2025-03-14", cls: "D", sex: "M", eyes: "BRO", hgt: "5'-11\"" },
    { prop: 2, first: "Cheri", middle: "L", last: "Bridwell", dob: "1990-11-02",
      license: { number: "T-0000102", state: "NY", expires: "2031-11-02" },
      address: "1 Grand Army Plaza", city: "Brooklyn", state: "NY", zip: "11238",
      issued: "2024-11-02", cls: "D", sex: "F", eyes: "GRN", hgt: "5'-06\"" },
    { prop: 3, first: "Marcus", middle: "", last: "Alvarez", dob: "1995-06-21",
      license: { number: "T-0000103", state: "NY", expires: "2030-06-21" },
      address: "4102 Bell Blvd", city: "Bayside", state: "NY", zip: "11361",
      issued: "2025-06-21", cls: "D", sex: "M", eyes: "BRO", hgt: "5'-09\"" },
    { prop: 4, first: "Dana", middle: "K", last: "Whitfield", dob: "1983-09-08",
      license: { number: "T-0000104", state: "NY", expires: "2029-09-08" },
      address: "210 Clinton St", city: "Brooklyn", state: "NY", zip: "11201",
      issued: "2024-09-08", cls: "D", sex: "F", eyes: "BLU", hgt: "5'-04\"" },
    { prop: 5, first: "Priya", middle: "", last: "Natarajan", dob: "1999-01-27",
      license: { number: "T-0000105", state: "NY", expires: "2031-01-27" },
      address: "77 Bay St", city: "Staten Island", state: "NY", zip: "10301",
      issued: "2026-01-27", cls: "D", sex: "F", eyes: "BRO", hgt: "5'-05\"" },
    /* LS-037 and LS-039 (the owner's answers of 2026-09-24, B): four more to train on. An expired license, a
       learner permit and a non-driver ID each identify the person, and none can take a test drive; the scanner
       says so on the spot. The Ontario license carries no training barcode, so the scanner cannot read it and
       the advisor types it. Prop 6 is the owner's approved picture's guest (decision-scanner-expired.png).
       code: the barcode's number when it is not the prop's own. The reader reads a barcode both ways round, and
       a payload read backwards is another valid payload (1 reads back as 7, 8 as 14), so a card never carries a
       code whose reverse is another card's: 7 and 9 stay unprinted, and props 7 and 8 carry codes 8 and 10. */
    { prop: 6, kind: "license", first: "Nadia", middle: "", last: "R.", dob: "1994-05-06",
      license: { number: "T-7000001", state: "NY", expires: "2025-05-06" },
      address: "12 Sample Ave", city: "Astoria", state: "NY", zip: "11106",
      issued: "2017-05-06", cls: "D", sex: "X", eyes: "BRO", hgt: "5'-06\"" },
    { prop: 7, code: 8, kind: "permit", first: "Alex", middle: "M", last: "Rivera", dob: "2009-02-17",
      license: { number: "T-7000002", state: "NY", expires: "2031-02-17" },
      address: "7 Sample Ave", city: "Astoria", state: "NY", zip: "11106",
      issued: "2026-02-17", cls: "LP", sex: "X", eyes: "BRO", hgt: "5'-08\"" },
    { prop: 8, code: 10, kind: "id", first: "Rosa", middle: "E", last: "Delgado", dob: "1951-08-30",
      license: { number: "T-7000003", state: "NY", expires: "2032-08-30" },
      address: "30 Sample St", city: "Flushing", state: "NY", zip: "11354",
      issued: "2024-08-30", cls: "ID", sex: "X", eyes: "BRO", hgt: "5'-03\"" },
    { prop: 9, kind: "foreign", first: "Morgan", middle: "L", last: "Tremblay", dob: "1988-12-04",
      license: { number: "T7000-00004-81204", state: "ON", expires: "2030-12-04" },
      address: "15 Sample Rd", city: "Toronto", state: "ON", zip: "M5V 1A1",
      issued: "2025-12-04", cls: "G", sex: "X", eyes: "GRN", hgt: "5'-10\"" }
  ],

  /* Printable training registrations — the trade-in counterpart to the prop
     licences, laid out like a New York State registration document so the
     rehearsal looks like the real conversation.

     The LAYOUT is taken from the owner's sample registrations (2026-08-19;
     the second, higher-fidelity sample set the portrait template); none of
     their DATA is. `prop` points at the licenceProp of the same number, so a
     trainee handed prop 1's licence and prop 1's registration is holding one
     consistent person — one registration per licence persona, props 1 to 5.
     The four cards added for LS-037/039 (props 6 to 9) carry none: a
     registration is not what they are there to teach.
     Vehicles are trade-ins, deliberately older than anything in `inventory` —
     a registration is something the customer brings in, not something the
     dealership issues.

     Everything here is fictional and self-evidently so: plates all start TSP
     (training sample prop), document numbers all start TS, VINs spell it out,
     office codes start TRN — and the printed card carries a SAMPLE overprint
     plus the standing TRAINING SAMPLE / NOT A GOVERNMENT DOCUMENT marks. */
  registrationProps: [
    { prop: 1, cls: "PAS", plateType: "G", plate: "TSP1001",
      year: 2016, make: "Toyota", body: "SUBN", color: "BK",
      vin: "4T1TRAININGSAMP01", transferable: "TRANSFERABLE",
      weight: "003820", fuel: "G", cyl: "4", docNo: "TS100001",
      office: "TRN OGTS01",
      issued: "2025-04-18", expires: "2027-04-18",
      region: "NYMA", annualChg: "32.50", amtPaid: "146.75" },
    { prop: 2, cls: "PAS", plateType: "G", plate: "TSP1002",
      year: 2014, make: "Honda", body: "4DSD", color: "GY",
      vin: "1HGTRAININGSAMP02", transferable: "TRANSFERABLE",
      weight: "003115", fuel: "G", cyl: "4", docNo: "TS100002",
      office: "TRN OGTS02",
      issued: "2025-09-02", expires: "2027-09-02",
      region: "NYMA", annualChg: "26.25", amtPaid: "118.50" },
    { prop: 3, cls: "PAS", plateType: "G", plate: "TSP1003",
      year: 2018, make: "Ford", body: "PICK", color: "WH",
      vin: "1FTTRAININGSAMP03", transferable: "NONTRANSFERABLE",
      weight: "005140", fuel: "G", cyl: "6", docNo: "TS100003",
      office: "TRN OGTS03",
      issued: "2026-01-11", expires: "2028-01-11",
      region: "NYMA", annualChg: "44.00", amtPaid: "198.25" },
    { prop: 4, cls: "PAS", plateType: "G", plate: "TSP1004",
      year: 2015, make: "Nissan", body: "4DSD", color: "RD",
      vin: "1N4TRAININGSAMP04", transferable: "TRANSFERABLE",
      weight: "003210", fuel: "G", cyl: "4", docNo: "TS100004",
      office: "TRN OGTS04",
      issued: "2025-06-27", expires: "2027-06-27",
      region: "NYMA", annualChg: "28.75", amtPaid: "131.00" },
    { prop: 5, cls: "PAS", plateType: "G", plate: "TSP1005",
      year: 2017, make: "Subaru", body: "SUBN", color: "BL",
      vin: "JF2TRAININGSAMP05", transferable: "TRANSFERABLE",
      weight: "003420", fuel: "G", cyl: "4", docNo: "TS100005",
      office: "TRN OGTS05",
      issued: "2026-03-05", expires: "2028-03-05",
      region: "NYMA", annualChg: "30.00", amtPaid: "152.25" }
  ],

  /* payoff-statement props (the owner's payoff scanner, 2026-09-26) — ALL FICTIONAL, printed as training props for
     the training titles that carry a lien (the kit's 01 Smith, Ride Price Auto Finance, and 03 Alvarez, Ride Price
     Auto Credit). The marker on each carries a code reserved for them and the prop number, nothing else, and no
     real lender's letter can ever be read. The good-through date is goodDays after the day the prop is printed or
     read, so a prop is never stale on the day of a demo. */
  payoffProps: [
    { prop: 1, lender: "Ride Price Auto Finance", account: "4417", amount: 10750, vehicle: "2016 Toyota RAV4", vin: "4T1TRAININGSAMP01", goodDays: 30 },
    { prop: 3, lender: "Ride Price Auto Credit", account: "2208", amount: 14200, vehicle: "2018 Ford", vin: "1FTTRAININGSAMP03", goodDays: 30 }
  ]
};
