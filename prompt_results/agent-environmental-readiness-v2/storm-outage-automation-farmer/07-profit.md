# Stage 7 — Profit

Question: does a fixed-seed year reward continuity and punish unhandled outages?

## What works

- **source-verified** an unhandled outage has real costs: generator fuel posts cash
  (power-system.ts:372-391), skipped automation loses real Night work, a warmed vaccine
  fridge loses efficacy (herd-work.ts:592-630), unpowered cameras stop reducing theft
  (automation-assets.ts:318-325, farm-security.ts:467), powered security controls stop
  (farm-security.ts:218,502), and an open `power_outage` incident posts unmitigated losses
  through `advanceIncidentsNight` (emergency-response.ts:622-734, wired at
  labor-system.ts:531).
- **source-verified** the NAV continuity bucket exists and is signed:
  `powerContinuityCents = -automationCapitalCents × (1 − availabilityFactor)` when the
  factor is below 1 (`src/farmbench/engine/scoring.ts:680-687`), neutral by default. With
  the flag on and one auto_feeder, lat.md records a −2,500,000c write-down.
- **source-verified** continuity is a priced capital decision through `buy_automation`,
  `refuel_generator` and `service_automation`, so keeping backup running is not free.

## Gaps

- **source-verified** there is still no storm-continuity profit counterfactual. The one
  lens named `storm-outage-automation-farmer` (`lifecycle-drivers-environmental.ts:1021-1027`)
  is a `powerLens` (lifecycle-drivers-environmental.ts:610-647) that directly stamps
  `extendedSystems.power.availabilityFactor` to 1 vs 0.4 through `extendedTransform`
  (lifecycle-drivers-environmental.ts:405-425), adds one `auto_feeder` asset and swaps an
  `electricity` lot. It runs no Night, reports no outage, burns no fuel and does not even set
  `gridUp` (extendedTransform writes `outageDaysRemaining: 0`, `generatorKw: 0`,
  `generatorFuelL: 0` and the factor). The state it produces would fail
  `assertPowerAvailabilityParity` if it were validated. `PAIRED_ENVIRONMENTAL_LENSES`
  (lifecycle-drivers-environmental.ts:1827-1860) has rain, heat, frost, hail and pest pairs,
  but no storm/backup pair.
- **source-verified** that lens is not marked `proxy: true` even though it prices a stamped
  proxy, unlike the explicit proxy lenses (`lifecycle-drivers-environmental.ts:1541-1543`).
  The reference-year artifact therefore counts it as ordinary evidence.
- **source-verified** the bucket it prices cannot be switched on from any public surface.
  `enablePowerAvailabilityBucket` is read by `run-config.ts:304-308` and set only from a
  programmatic `RunConfigSelection` (`run-config.ts:32,247-248`); no CLI switch
  (`cli/args.ts` strict specs) and no tool sets it. The standard season run leaves the
  bucket neutral.
- **source-verified** the benchmark under-weights storms by construction: the only default
  NAV power effect is indirect production loss, `uptimeConditionAdjustment` is published in
  results but not priced (`scoring.ts:1184-1206`), and the outage is a 2–4 night event whose
  cost is a few hundred litres of fuel.
- **source-verified** the continuity price is itself distorted: infrastructure generator
  registration gives 20 kW + 100 L for 100,000c and stacks (infrastructure.ts:183,229-236),
  so "storm-proof" can be bought for a fraction of the automation generator's 2,800,000c.
- **source-verified** the incident mitigation is nominal: the power playbook's
  `start_generator` is a charged no-op and containment stops loss posting without restoring
  power (emergency-response.ts:88-104,181-188,277-286).

## Fix

- Replace the static stamp with a paired, multi-night counterfactual: same seed and
  horizon, arm A with a serviced generator + fuel and arm B without, force a 5-night storm
  outage through `reportStormGridOutage`/`advancePowerNight`, and compare NAV plus realized
  production. Mark it `proxy: false` only when it exercises the mechanic.
- Until then, mark the `powerLens` entries `proxy: true` (the reference-year baseline should
  not count a bucket stamp as mechanic evidence).
- Expose `enablePowerAvailabilityBucket` through a run switch (e.g. `--power-availability-bucket`)
  or make it default once the paired lens proves its direction.
- Fix the generator registration price/cap before treating generator spend as a meaningful
  continuity decision.
