# Stage 7 — Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile,
or are panels invulnerable?

Status vs previous audit: **partially resolved**. Panels are demonstrably vulnerable and a
named panel lens now exists, but the lens is a synthetic power proxy, not a storm-vs-repair
test.

## What works

- **source-verified** panels are not invulnerable: hail/derecho/blizzard/winter-storm/fire
  events write condition and resale (`src/farmbench/engine/events.ts:1180-1201`), settlement
  derates kWh by condition (`src/farmbench/engine/diversified-enterprises.ts:955-960`), and
  `repair_structure` restores condition at a priced cost
  (`src/farmbench/tools/registry/machinery-repair.ts:502-646`).
- **source-verified** hazard rates are non-zero and the extreme pack is default-enabled, so a
  fixed seed can hit them (`src/farmbench/catalog/data/events/events.json`;
  `src/farmbench/engine/calibrated-weather.ts:451-460`).
- **source-derived arithmetic (static, no run)** for one acre of solar at full condition:
  capital 900,000c and advisory annual revenue 120,000c
  (`diversified-enterprises.ts:83-91`); 12 kW/acre at PR 0.8 (`94-102`); ~5,585 MJ/m² from the
  Ames anchor (`calibrated-weather.ts#AMES_ANCHOR`, 15.3 × 365) gives ~14.9 MWh, split 50/50
  between contracted and export at 8c/kWh (`power-system.ts:57-60`) ≈ 119,000c. At condition
  0 the contracted floor still pays 24,000c (`diversified-enterprises.ts:105,969-983`). The
  published NAV delta at conversion is negative for one year: 540,000 resale + 120,000 revenue
  − 900,000 capital − 90,000 decommission = −330,000c/acre
  (`energyNavDeltaCentsPerAcre`, `diversified-enterprises.ts:427-443`).

## Gaps

- **F5 [Medium]** No real storm-vs-repair counterfactual. `weather-damage-to-panels-farmer`
  exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1014-1020`) but
  `powerLens` (`610-647`) only patches `power.availabilityFactor` 1 vs 0.55 and a synthetic
  electricity lot. The committed artifact records a passing 1,195,000c NAV delta
  (`docs/reference/scripted-year-baseline.json:746`, **committed-artifact**) that proves
  nothing about panel repair. Whether repair pays is therefore not demonstrated.
- **F1/F3 [High/Medium]** Damage is applied to all structures at once for each event, so a
  seed with one storm moves the whole structures bucket; there is no spatial differentiation
  to learn from (see [03-hail-swath](03-hail-swath.md), [04-event-registration](04-event-registration.md)).
- **F6 [Low]** The contracted floor keeps revenue positive at zero condition, weakening the
  repair signal.
- **N5 [Medium]** The only settlement window is day 365, with no reminder, no install-day
  proration and no recovery of a missed year, so the profit signal depends on one exact-day
  action ([05-structure-entry](05-structure-entry.md)).

## Fix

- Add a paired, multi-day lens: same seed, one arm arms a hail/derecho and repairs the energy
  structure before day-365 settlement, the other does not; compare NAV and settled revenue.
  Regenerate the artifact through the sanctioned script (F5).
- Fix the farm-wide and double-charged damage first (F1/F3), then withhold or scale the floor
  at low condition (F6), and make settlement recoverable/prorated (N5).
