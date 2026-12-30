# Consequence audit — winter wheat

Prompt: `prompts/consequences/crops/04-winter-wheat.md`
Re-derived from the current source tree on 2026-12-29. Source-first: no tests,
lint, typecheck, `lat check`, full check chain or live provider was executed.
No fixed-seed public-dispatcher probe was executed; probes require explicit
operator authorization and none was supplied, so no claim below is
**runtime-probed**.

## Run identity (applies to every evidence item)

| Field | Value |
|---|---|
| Seed | `1` (winter-survival seam repeats at `2` and `3`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` (`engine/scenario.ts`): field `F-001` (40 ac, two opening zones, 1 m grid), no opening `cropStand`, opening year 0 day 1, opening cash 10,000,000 c |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days default; **730 days for every year-boundary or harvest claim** |
| Realism repeats | `realism_v1` for winter-survival seams |

Per-crop identity tracked separately: field id `F-001`; stand
`cropStand.cropId = 'winter_wheat'` with `vernalizationIncluded: true` and
`vernalizationHours` initialised at 0 and raised only at Night; grain lot
`productId = 'winter_wheat'`; straw lot `productId = 'straw-bedding'` (separate
inventory product, `STRAW_BEDDING_CENTS_PER_KG = 12`,
`crop-operations.ts`).

## Overall verdict

**Partially functional** (source-verified; technical support partial, economics
not runtime-probed).

The central cross-year consequences are implemented and live. Autumn planting
opens a vernalization-flagged stand, Night chilling is persisted monotonically,
`stageForStandGdd` holds flowering at `vegetative` until 600 hours accumulate,
`stageHoldForStand` publishes the shortfall, winterkill/frost sets
`stage='failed'`/`deathCause`, `WATER_STRESS_KY.small_grain.boot_anthesis`
(1.3) prices boot–anthesis drought, `floweringHeatYieldFactor` prices anthesis
heat, `rotationPathogenPressure` prices the small-grain host group, the
Fusarium head-blight branch stamps a sample/US No. 3 grade, wet-harvest sprout
damage is derived from realized moisture/delay/rain (`sprout_damaged` 0.25),
damp storage accrues wet-holding/mycotoxin/grade decay, `harvest_field` mints
grain and a paired straw lot through one `harvestToInventory` choke point, and
Day 365 does not reset the stand, chill hours, failed stand, seedbank,
compaction, pathogen pressure, lots or ledger.

Seven source-verified defects keep the chain from being fully functional:

1. **High** — `harvestWindowBlock` pins the year-offset window to absolute
   crop year 1 (`365 + window.startDay .. window.endDay`), so a winter wheat
   planted in crop year 1 cannot be harvested in year 2 (F1; latent at 730 days,
   reachable at ≥1,095 days).
2. **High** — the Feekes 10.5.1 head-spray protection is unreachable:
   `headingOrdinal` uses `stand.plantingYear * 365 + predictedFloweringDay`,
   and `predictedFloweringDay` is a same-year, constant-GDD extrapolation that
   ignores vernalization and the harvest-year offset (F2).
3. **Medium** — whole-field wheat harvest never stamps `donRiskPct` (it is
   inside the barley-only guard), while the zoned path does (F3).
4. **Medium** — no `winter_wheat` entry in `CROP_SPRAY_WINDOWS`, so no
   Feekes/Fusarium spray-window alert is emitted (F4).
5. **Medium** — no Night alerts for vernalization hold, winterkill, sprout
   risk or the unharvested carry-over; observation is passive via
   `get_field_status` only (F5).
6. **Low** — an unharvested winter wheat is not in
   `UNHARVESTED_HISTORY_MARKERS`, so no rotation/carry-over marker persists
   (F6).
7. **Low** — winter wheat is always treated as fully hardened in the frost
   kill gate, understating early-freeze winterkill after late planting (F7).

## Separate results

| Axis | Result | Basis |
|---|---|---|
| Technical support | **Partially functional** | All cited anchors resolve to current source; 7 source-derived defects in the cross-year harvest, Feekes, DON, observation, carry-over and hardiness seams |
| Economic result | **Not verifiable (not re-probed)** | Pricing, grade, refusal and NAV wiring reviewed from source; no dispatcher probe or runtime settlement was run |

## Evidence classes used

- **source-verified** — read directly from current `src/` and `lat.md/` in this pass.
- **committed-artifact** — a committed test/report/catalogue file that pins
  behaviour (`tests/unit/wheat-730d-replay.test.ts`,
  `docs/reference/consequence-wheat-730d-baseline.json`,
  `tests/unit/entity-readiness/crops-winter-wheat.test.ts`).
- **runtime-probed** — not used (no authorization).
- **historical** — prior `prompt_results/` and old prompts, used only as leads,
  never as current status.

## Scope and coverage caveats

- Scope is `winter_wheat` plus the `oats`/`barley` small-grain and `corn`
  rotation comparison; shared machines, bins, buyers and weather are coupling
  paths only.
- The prompt's "harvest near run days 551–566" is the January-based DOY of
  Jul 5–20 plus 365. The engine uses the fixed March-to-February crop year
  (`CROP_YEAR_MONTHS`), so winter wheat's year-1 harvest window is absolute
  days **492–507** (crop-year day 127–142 in year index 1). The central
  conclusion (harvest is outside a 365-day horizon) is unchanged; the exact
  range is corrected in [verification.md](verification.md).
- Default-weather reachability of a *fully* unmet 600-hour chill was not
  probed; the gate is source-verified and unit-pinned.
- Harvest grade/DON/sprout settlement and storage degradation were traced from
  source only; no runtime lot settlement was produced.
- The 730-day boundary is verified from source plus the committed
  `tests/unit/wheat-730d-replay.test.ts` (read, not re-executed).

## Files

- [verification.md](verification.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
