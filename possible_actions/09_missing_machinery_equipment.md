# 09_missing — Gap audit: machinery & equipment operation

Companion to `09_machinery_equipment.md`. Same method and verdict scale as
`01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Lease-vs-buy-vs-hire.** All three exist — `lease_machine` (flat
  `lease_cents_per_month` × 12, month-1 now + 11 scheduled,
  `tools/registry/machinery.ts:508-632`), scarcity-curved `hire_contractor`
  with 2.5× ceiling (`engine/contractor-capacity.ts:55`) — but catalog lease
  terms differ from the doc's 2.25%/mo + fee, and no comparison tool exists.
  The own-vs-hire judgment is executable but unaided.
- **Used market.** `used_price_cents` ≈ 52.5% of new sits in the catalog, but
  `buy_machine` always mints `condition:100`
  (`tools/registry/machinery.ts:164`) — no used-condition path. Buying used is
  cosmetically supported, mechanically new.
- **Breakdown curve.** A breakdown probability exists but differs from the doc:
  `min(0.25, 0.01+0.15×(100-cond)/100×min(1,h/10))`
  (`engine/machinery.ts:52-62`) vs. the doc's (40−cond)/40×0.02 cap 0.08; and
  the cond<40 grounded rule is NOT enforced (activation blocks only
  `condition<=0`/out-of-service,
  `tools/registry-work-order-activation.ts:64`). Running at cond 34 through
  harvest is committable and risky, but less risky than spec'd.
- **Service intervals.** 100 engine-hours tracked
  (`MACHINE_SERVICE_INTERVAL_HOURS`, `engine/machinery.ts:10`,
  `hoursUntilService` in `get_machinery_status`); no 500 km element.
- **Calibration executable, unrewarded.** `calibrate_equipment` = +1 condition,
  kind-free (`tools/registry/machinery.ts:634-657`); `CALIBRATION_KINDS` and
  intervals for planter/sprayer/combine/tyres (`engine/calibration.ts:33-62`)
  are marked unwired; `seedRateError`, `sprayerAppliedRateError`,
  `gpsOverlapReductionPct` (`engine/calibration.ts:85-141`) are public-export
  only and never touch field outcomes. Never-calibrate is committable with
  zero penalty — the B9.3 ritual is pure cost.
- **Guidance subscriptions.** Overlap helpers exist; subscriptions cut
  observation noise via `get_advice` fidelity (`tools/registry/info-advice.ts:
  157-160`), but no 5–10% input-overlap penalty applies to planting. Lapsed
  RTK costs nothing where it should cost seed.
- **Fuel.** A 2000 L `fuel_tank` structure exists (`engine/scenario.ts:51-58`)
  but `refuel` ignores tanks — it mints diesel lots at flat 120¢/L with no
  capacity/delivery check (`tools/registry/machinery.ts:896-963`) — and
  `applyMachineWear` draws no fuel. The "forgot diesel" idle day is
  unmodellable; fuel is a cash line, not a logistics constraint.
- **Safety split.** Uncertified spray is hard-blocked (`NOT_CERTIFIED`,
  owner exempt); but `RUP_UNCERTIFIED` label cuts are warnings + inspection-
  lottery only. `evaluateWorkSafety` (`ROAD_RESTRICTED`/`REGULATORY_BLOCK`,
  `engine/safety.ts:55-117`) and the bin-entry guard
  (`engine/drying.ts:365-378`) exist yet are never called by any dispatcher
  tool (public-export only). No PTO/guard/PPE/lock-up/key/second-person/
  night-lights tools; the `nightLights` flag (`scheduler/capacity.ts:9,48`)
  has no setter. Rest days are voluntary (`timeOffDays`,
  `engine/labor-system.ts:160-173`; owner `restDayRecommended`,
  `engine/wellbeing-system.ts:239-256`), never mandated; solo bin entry is
  assignable.
- **Upkeep ledger.** Engine has categories/defer/debt
  (`engine/upkeep.ts:33-48,148-178`) and `overheadReserveHours` with 1.5× peak
  multiplier (`engine/upkeep.ts:77-96`), but `get_upkeep` returns only
  `{reserveCents}` (`tools/registry/finance.ts:368-386`); no defer tool exists
  in the dispatcher and the reserve is never deducted from capacity. The
  overhead-deny failure cannot be committed *or* avoided — it does not exist.

## Missing

- **Lead-time gate.** `buy_machine`/`lease_machine` inject instantly
  (`tools/registry/machinery.ts:189-192,615-620`); `equipment.json` carries no
  lead-time field (all `lead=None`); only `order_input` is next-morning
  (`tools/registry/inputs.ts:23`). Ordering the class-9 / beet lifter / SP
  sprayer in-season delivers it the same tick — the doc's central capital-
  timing cliff is absent.
- **Power and header hard gates.** `required_power_hp` / `crop_scope` are
  validated at catalog load only (`catalog/equipment.ts:92-110,198-233`);
  never checked by `buy_machine` or activation. A 16-row planter (150 hp req)
  behind the 75 hp utility buys and books fine; any header cuts any crop.
  `IMPLEMENT_INCOMPATIBLE` is dead code (see also `06_missing`).
- **`configure_machine` / attachments.** No such tool (whole-tools grep:
  absent). Lime-capable spreaders are separate machines; no plates, headers,
  ballast or attachment switching exists.
- **Parts / dealer queue / express.** `partsLeadDays` (2/7/14 d,
  `engine/calibration.ts:143-153`) is `@intentional-unwired`; `repair_machine`
  is instant with no express parameter (`tools/registry/machinery.ts:301-383`);
  no parts-inventory or workshop tool. Peak-week breakdowns cost no calendar
  time beyond the pause.
- **Combine settings + loss/crack.** No cylinder/concave/fan/sieve/ground-speed
  parameters; `harvest.ts` grades on moisture/test-weight only. Settings skill
  is unscored.
- **Ballast / tyre pressure.** No pressure inputs; only generic wet-tillage
  compaction +0.15. The gauge nobody reads does not exist.
- **Winter diesel gelling, wash/clean, fire kit, lay-up, key control.** No
  fuel-grade/cold-start mechanic, no clean/extinguisher/lay-up/key tools; no
  chaff/fire/battery events (generic safety notices only).
- **Auction economics.** No 3% commission / transport maths on sale — profit
  counting in the yard is systematically optimistic.

## Implementation contract (verified gaps only)

Do not reimplement: buy/lease machinery, hire contractors, repair scheduling with cost estimates, `calibrate_equipment`, fuel billing, upkeep reserves and the existing capability checks already exist. Plans 09 and 03 already require `configure_machine`, lead times, power/header compatibility, service windows, calibration debits and overhead reserves; treat those plans as the spec.

Build this next, in this order:

1. **Lead times and acquisition gate:** model catalogue lead times for new/large/specialist kit and enforce delivery dates at purchase time; make used listings immediate by rule. Test that October combines do not arrive in October, while used/small implements do.
2. **Attach/change implements:** add `configure_machine` with machine/implement/header validation, power compatibility, crop_scope header checks and field-edge time cost; raise the existing `IMPLEMENT_INCOMPATIBLE` code at activation when the bound combination is wrong. Test 16-row planter behind 75 hp and corn header on corn vs grain header errors.
3. **Repair as time, not just cash:** turn instant repair into scheduled downtime with `ready_tick`, dealer queue, parts availability and optional express service. Keep the cost model; add calendar consequence and breakdown chaining.
4. **Calibration that bites:** consume the existing calibration debit so uncalibrated planter/sprayer/combine/tyre work changes seeding error, applied rate, overlap and fuel burn. Test never-calibrated vs calibrated seasons, not just the +1 condition button.
5. **Fuel as logistics:** bind fuel purchases to yard-tank capacity/deliveries, track machine tanks, and make run-dry refuel trips cost time. Add winter-grade fuel and cold-start reliability without creating a parallel fuel ledger.
6. **Combine and safety setup:** add bounded combine settings (concave/cylinder/fan/sieve/ground speed) that drive rotor loss and cracked-grain dockage at the existing settlement path; wire road/weight/width, PTO/safety and bin-entry rules through work-order activation instead of leaving them as exported-only helpers.
7. **Auction economics:** apply commission and transport math to equipment sales and test that yard-counted profit matches settled proceeds.
