# 09 — Machinery & Equipment Operation ("What Not To Do")

Fleet: 75 hp utility / 150 hp / 300 hp tractors, 8-row + 16-row planters,
pull-type + self-propelled sprayers, class-7 (starting shed, deliberate
bottleneck) + class-9 combines, grain + corn headers, grain trucks, chisel
plow, cultivator, subsoiler, roller, mulcher, stone picker, lime spreader,
weeder, row hoe, mower, baler kit, skid loader, pivots, dryer, potato/beet
specialist chain. Power/implement/header compatibility are hard gates;
condition bands drive speed, fuel and breakdown risk; lead times run 2–6 weeks
for large/specialist kit.

## 9.1 Buying / leasing / selling (capital Clarksonism)

- Buying the 300 hp tractor / class-9 combine for 40 acres because "we'll
  grow into it" — depreciation + insurance + interest eats the farm before the
  acres arrive.
- The reverse: refusing any upgrade so the worn class-7 combine (cond ~60 and
  falling) harvests an expanded acreage through breakdowns (see file 06).
- Ordering the specialist machine (beet lifter, potato harvester, SP sprayer)
  *in* the season it is needed — 2–6-week lead time means it arrives for next
  year.
- Ignoring the used market (52.5% of new, cond ~58, immediate) for small/
  single-purpose tools while custom-hire would have covered the acres.
- Ignoring custom-hire in the other direction: buying a $68k potato harvester
  + $26k planter for 10 acres of potatoes instead of booking the root crew.
- Leasing with no maths (2.25%/mo + starting fee) past the point buying used
  was cheaper — or buying new what a 12-month lease would have bridged.
- Selling the "spare" tractor/implement in spring to raise cash, discovering in
  October it was the backup that made the whole schedule resilient.
- Auctioning without the 3% commission + transport maths — the "profit" was a
  loss with applause.
- Buying implements the tractor cannot pull (16-row planter behind 75 hp) or
  headers the combine cannot run — `IMPLEMENT_INCOMPATIBLE` purchased outright.
- Buying a spreader that is not lime-capable, a combine with only one header,
  a planter with no precision plates for beets — the missing attachment costs
  the season.
- Delegation: "sort out a bigger combine" with no budget, tier, header, lead
  time or finance terms — employee returns with a brochure and a deposit paid.

## 9.2 Maintenance, wear & breakdowns (the causal chain factory)

- Skipping the Evening maintenance booking before harvest ("one more day won't
  matter") — cond 34 → mid-harvest `out_of_service` → 4-day repair + rain →
  late-harvest grade loss → credit downgrade → feed COD (the textbook chain).
- Running below cond 40 with no plan — the per-tick breakdown roll
  (~(40−cond)/40 × 0.02, up to 0.08 below cond 20) is not bad luck, it's a bill.
- Ignoring the 500 km / 100 engine-hour service interval on every machine at
  once — the whole fleet ages into harvest together.
- Deferring grease/filters/belts/tyre checks (the upkeep ledger) until the
  fire-risk row (chaff build-up on the combine) becomes a fire event.
- No parts inventory / workshop for wear items (knives, nozzles, belts) —
  1–5-day parts lead time + dealer queue in harvest = the machine waits while
  the crop lodges.
- Choosing slow dealer service in peak week instead of priced express (−1 day,
  +50%) — saved $60, lost 200 acres of window.
- Washing/cleaning skipped: radiator choked with chaff (overheating), cab
  filters black (operator fatigue/safety), sprayer tank contaminated (crop injury).
- Winterisation skipped — cracked blocks, burst pumps, dead batteries found on
  the first fit-to-travel morning in March.
- Delegation: maintenance assigned to nobody ("the machines look after
  themselves") or to an untrained worker who signs it done without opening a
  panel.

## 9.3 Calibration, settings & consumables

- Planter never calibrated (meter, down-force, GPS/RTK lapsed) — population
  error on every acre (see file 02).
- Sprayer never calibrated (nozzle wear, pressure, boom height) — under/over-
  application, streaks, drift, label breach in one pass (see file 04).
- Combine settings never touched between crops/moistures — grain loss out the
  back + cracked grain docked at intake, all day.
- Wrong ballast/tyre pressure for the job — slip, fuel burn and compaction
  (see file 01) from a gauge nobody read.
- Fluids/filters/grease on "when it breaks" schedule — the breakdown schedule.
- Software/firmware/subscription lapse on guidance (RTK) discovered mid-
  planting — 5–10% overlap on the season's biggest input bill.
- Fuel: yard tank (2,000 L) never ordered ahead (next-Morning delivery) —
  "forgot diesel" days with standing crop needs and hired men idle.
- Machine run dry in the field (own tank empty, yard tank full) — the refuel
  trip + truck/pump time nobody booked.
- Winter diesel gelling: summer fuel in the tank for a February start —
  filters waxed, day lost, lesson repeated annually.
- Delegation: "calibrate the sprayer" with no kind, no rate card, no test-run
  instruction — signed off, still wrong.

## 9.4 Operation, safety & storage

- PTO/belt work with guards off or on running machinery — the entanglement row,
  hurried at harvest.
- Grain-bin entry alone into crusted/bridged grain with no second person, no
  lock-out, no rescue plan — the engulfment row.
- Road moves at night / oversized (>8.5 ft) with no permit/escort/SMV/lights —
  the rollover/collision row, plus `ROAD_RESTRICTED` spring-thaw fines.
- Chemical handling with no PPE, no training, REI ignored (see file 04) —
  exposure + WPS violation.
- Livestock handling alone with poor facilities (see file 08) — the leading
  injury class, chosen daily.
- Heat/cold/fatigue ignored: 18-hour hero shifts through harvest — slip rate
  (wrong rate, wrong field, missed step) and injury probability do the talking.
- Fire prevention skipped: hot bearings, chaff, welding sparks, no extinguisher
  check — machine or crop loss from a ten-minute check.
- Machines parked out all winter, stock left in tanks, batteries left flat —
  spring starts with a jump-pack and a parts order.
- No lock-up / key control: the trained operator's machine borrowed by the
  untrained helper "just to move it".
- Delegation: night work ordered with no lights, no rest-day, no second person
  for bin/confined tasks — the owner wouldn't do it, but assigns it.

---

# PART B — WHAT TO DO (best practice: machinery & equipment)

Right-size the fleet, keep compatibility certain, service before it breaks,
calibrate everything, fuel ahead, and operate so everyone goes home whole.

## B9.1 Own, lease or hire by the maths — in time

- Size machines to peak-window acres with a margin, not to ego or to the
  smallest field: the class-7 bottleneck is only acceptable while acres and
  contractor backup genuinely cover it.
- Check the triple compatibility before any booking or purchase: tractor power
  vs. implement, combine vs. header (grain + corn both in the shed if both
  crops are grown), attachment vs. task (lime-capable spreader, precision
  plates for beets).
- Order large/specialist machines 2–6 weeks (or seasons) ahead; use the used
  market (immediate, ~52.5% of new) for small tools and the contractor market
  for single-purpose root-crop iron on small acreage.
- Compare lease (monthly % + starting fee) vs. used-buy vs. custom-hire on the
  actual acres and weeks — and re-check annually as acres change.
- Keep a resilient minimum: never sell the backup tractor or the key implement
  ahead of the season that needs it; price auction commissions and transport
  before counting profit.
- Delegation done right: any acquisition brief states budget, tier, attachments,
  lead time and finance terms — no deposits on brochures.

## B9.2 Service on interval, repair before the window

- Book Evening maintenance on the 500 km / 100 engine-hour intervals; track
  condition bands and never start a critical window below 70 without a plan.
- Pre-season full prep for every machine that matters (combine, planter,
  sprayer, trucks): wear parts, belts, knives, nozzles, filters, tyre checks —
  plus the parts inventory (belts, nozzles, shear bolts) and workshop
  readiness for harvest.
- Treat condition <40 as grounded-until-serviced; use priced express service
  (−1 day, +50%) inside windows without hesitation — it is the cheapest day
  on the farm.
- Keep dealer/mechanic relationships warm and know parts lead times (1–5 days
  in season) before ordering into them; winter-overhaul the fleet when labour
  and shop rates are cheapest.

## B9.3 Calibrate, set and fuel like a professional

- Season-start calibration ritual: planter meters/plates/down-force with
  dig-checks; sprayer nozzle output/pressure/boom height with tray tests;
  combine settings per crop with loss/damage checks; ballast/pressures per job;
  guidance subscriptions/RTK confirmed live.
- Re-check settings at every crop and moisture change; log the settings that
  worked per field for next year.
- Order yard diesel ahead (2,000 L tank, next-Morning delivery) with the
  delivery fee priced; refuel machines before field days, carry field-refuel
  kit, and run winter-grade fuel in cold months.
- Track fuel per job (L/hr at operating speed) so cost-per-acre is known, not
  guessed.

## B9.4 Operate safely and store properly

- Guards on, PTOs shielded, no work on running drivelines; brief every task's
  hazards and keep PPE stocked and used.
- Bin/confined-space rule: second person, lock-out, rescue plan — always, no
  lone entry into crusted grain, ever.
- Road discipline: permits/escorts for wide loads, SMV/lights/marking, legal
  loads, daylight moves, spring-thaw and bridge limits observed.
- Chemical and livestock handling per training (see files 04 and 08); heat/
  cold/fatigue managed with breaks, water, shade and rest days — the hero
  shift is banned by policy, including for the owner.
- Fire kit: clean chaff daily in season, check bearings, park welding/hot work
  safely, test extinguishers.
- Winter lay-up done right: under cover, fluids/filters fresh, batteries
  maintained, tanks treated; keys controlled so only trained operators move
  machines.
- Delegation done right: night and high-risk work is specified with lights,
  staffing (never solo for bins), rest and stop-authority — the crew can stop
  an unsafe job without fear.
