# Findings and fixes — Tile drainage system (`DEFAULT_TILE_SYSTEM`)

Re-audited 2026-11-28 against current `src/` at **HEAD `b170effb`**. Every gap below was re-derived from source; prior reports and published baselines are `committed-artifact` / `historical`. No `runtime-probed` claim is made. The previous pack was written at `b22a8a34` and described a different (water-rights) stage set; it is superseded.

Scope: all 12 section-3 stages of the assigned tile prompt.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 3 | 2 | 1 |

## TD-01 — Medium: drainage status publishes a blowout probability from hardcoded slope, not the settlement inputs

- **Status:** OPEN — reproducible in current source.
- **Evidence (`source-verified`):** `tools/registry/infrastructure.ts#get_drainage_status:866-873` calls `stormTileBlowoutProbability({ rainMm, windMs, slopePct: 2, tileCondition })`, hardcoding slope and omitting `outletBlocked`, `outletControl` and `yearsSinceInstall`. `tools/registry/observability.ts#get_drainage_risk:2237-2247` likewise hardcodes `slopePct: 0`. The live settlement roll at `engine/agronomy-field-weather.ts:139-154` uses the field-derived `slopePct` plus `outletBlocked`, `outletControl`, `outletSetDay` and `yearsSinceInstall`. A status read and the subsequent Night roll for one field/weather can therefore disagree; `enablingTool:'repair_tile'` is published from the wrong probability.
- **Exact fix:** In `get_drainage_status` and `get_drainage_risk`, derive `slopePct` from the same field-state accessor used by `agronomy-field-weather.ts` and forward `outletBlocked`/`outletControl`/`yearsSinceInstall`; share one probability helper so observation and settlement cannot diverge.
- **Positive regression:** A field with 8% slope and a blocked outlet reports the same blowout probability the Night roll uses.
- **Negative regression:** A status read and the Night roll for the same field/weather no longer differ.

## TD-02 — Medium: the setback gate is live at order and settlement but its distance inputs have no producer

- **Status:** OPEN — reproducible in current source.
- **Evidence (`source-verified`):** `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1071` checks well <30 m & >15 mm, water <10 m & >20 mm, house <15 m & >25 mm and returns `efficacyFactor: 0.7` on breach. It is consumed at settlement (`water-rights.ts:1186-1199`) and at order time (`tools/registry/field-work-irrigation-gates.ts`). The three inputs are optional on `FieldState`; a sweep of `engine/scenario.ts`, `engine/facade.ts` and `catalog/` finds no assignment to `field.distanceToWellM/WaterM/HouseM` (only pass-throughs in grazing/manure modules). Every live check receives `undefined`, so `breach` is always false and efficacy always 1. The order-time path emits `setback_unknown`, so the gap is visible but inert.
- **Exact fix:** Seed the three distances from the parcel catalog in the opening-state builder (`engine/scenario.ts` / `engine/facade.ts#createRun`) or expose a bounded `set_field_setbacks` tool; retain the `setback_unknown` warning until present.
- **Positive regression:** A field 8 m from a ditch with a 25 mm pass returns `setbackBreach:true` and settled soil water scaled by 0.7.
- **Negative regression:** With all distances absent the readout returns `setbackUnknown:true` and no silent efficacy-1 pass.

## TD-03 — Medium: a missing or expired right at irrigation completion silently no-ops

- **Status:** OPEN — reproducible in current source.
- **Evidence (`source-verified`):** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(...)`; when it resolves `undefined` (expired/absent right) line 1117 returns state unchanged — no notice, ledger posting or work-order flag. The adjacent burst branch (`:1094-1109`) instead writes a durable notice with an enabling tool. A queued order completing after expiry consumes its slot with zero effect and no recovery hint.
- **Exact fix:** In `applyIrrigateCompletion`, when `resolved === undefined`, emit a typed `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` notice with `enablingTool:'buy_water_right'` and mark the work order failed, mirroring the burst branch.
- **Positive regression:** A right expiring in year 3 completing an order in year 4 produces a durable expiry notice and posts no cash.
- **Negative regression:** A live right completes normally with the usual energy debit and no spurious notice.

## TD-04 — Low: several documented 'dead helper' claims are stale in current source

- **Status:** OPEN (documentation drift) — prompt premise refuted.
- **Evidence (`source-verified`):** `lat.md/plan-prompts.md` and the prompt describe `water-rights.ts#frostGuardActiveOn` and `#fieldWaterBudgetView` as having no production caller. Current grep finds live callers: `frostGuardActiveOn` at `engine/water-operations.ts:339` and `tools/registry/water-operations.ts:215`; `fieldWaterBudgetView` at `tools/registry/observability.ts:566` (read-only). By contrast `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` really are advisory-only (`lat.md/crops.md:31` confirms), so those prompt labels are correct. `source-verified`; the 'no caller' premise is `historical`.
- **Exact fix:** Correct the prompt/plan prose to state that `frostGuardActiveOn` is the canonical live guard and `fieldWaterBudgetView` a live read-only reader; keep the two genuine advisory labels.
- **Positive regression:** An auditor following corrected docs finds the exact live call sites and does not file a false dead-helper finding.
- **Negative regression:** A doc test requires each named helper to have a non-definition caller or an explicit `advisory` tag.

## TD-05 — Low: the projected advisory alias `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` remain uncallable by settlement

- **Status:** OPEN — confirmed limitation matching the prompt's advisory label, not a defect.
- **Evidence (`source-verified`):** `engine/yield.ts:89` defines `waterStressFactor`, exported at `:175` and only re-exported through `public/engine.ts:905` / `public/engine-production.ts:117`. Live water stress is `engine/soil.ts#waterStress` reached from agronomy. `engine/timing-curves.ts#lodgingLossFactor` has no production caller; live lodging loss is `yield.ts#lodgingStressFactor`. `source-verified`.
- **Exact fix:** Rename or tag the aliases as `Advisory` and document the single settlement authority; no wiring is implied.
- **Positive regression:** A grep for production `waterStress` resolves uniquely to `soil.ts#waterStress`.
- **Negative regression:** No settlement code imports either advisory alias.

## TD-06 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. Root `README.md`/`CHANGELOG.md` publish a whole-farm scripted-year baseline that is a `committed-artifact`, not a per-entity margin. Source arithmetic proves prices, capacities, decay floors, guard behavior and single-posting structure but not that a 365-day path reaches terminal state.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day public-dispatcher season with and without the proposed fixes, recording NAV/cash/energy/tile deltas; repeat a second season for grid state, blowout history and decay persistence.
- **Positive regression:** A reproducible per-entity season shows balanced postings and a measurable drainage-attributable cash/NAV delta.
- **Negative regression:** An identical seed diverges, or a defect-driven margin appears (inert setback, divergent blowout notice, silent no-op).

## Now-fixed items (previously reported gaps resolved at HEAD `b170effb`)

These are **not** open findings; each was re-verified so a stale report cannot re-raise it.

- **Tile grid identity and bounds** — `tile-drainage.ts#DEFAULT_TILE_SYSTEM:68-73` (15/1.1/12/95,000) and `#TILE_DESIGN_BOUNDS`/`#validateTileSystem:82-138` reject out-of-range spacing, depth and coefficient. *(source-verified)*
- **Installation charges once and refuses duplicates** — `tools/registry/field-work.ts#install_tile:1045-1150` rejects `field is already tiled`, prices `acres × 95,000` through `tileInstallationCostCents`, posts one ledger entry and writes the grid via `installTile`. *(source-verified)*
- **Drainage coefficient penalties are live** — `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-195` applies condition × blowout 0.15 × blocked outlet 0.25 × control × asset-service derate. *(source-verified)*
- **Tile drainage reaches persisted soil water** — `engine/agronomy-field-weather.ts:257-272` calls `tileDrainageForSoilWater` and `updateSoilWithFlux`; the Night seam publishes `drainedMm` only as advice (`tile-drainage.ts:710-724`). *(source-verified)*
- **Waterlogging / trafficability relief and frost gate** — `drainedWaterloggingFactor:286-323` (WFPS 0.55→0.8), `drainageTrafficabilityGain:361-373` (cap 0.25), `tileReopensField:380-421` requires soil temperature ≥2 °C; all called from `agronomy.ts:936,1232`. *(source-verified)*
- **Decay and annual maintenance are live at Night** — `decayTileCondition:592-605` (0.015/yr, floor 0.35); `engine/automation.ts#advanceDrainageNight:201-274` calls `drainageNightEffects` and posts one `DRAINAGE_MAINTENANCE` ledger entry on day 1. *(source-verified)*
- **Blowout, repair and waterway are settled** — `agronomy-field-weather.ts:139-154` rolls seeded `stormTileBlowoutProbability` and calls `applyTileBlowout`; `tileBlowoutRepairCostCents:552-559` is 8% of install; `repair_tile` at `tools/registry/infrastructure.ts:885-934` posts once and restores; `waterwaySedimentLossKgHa:608-626` caps at 5,000. *(source-verified)*
- **Burst pipe physically gates irrigation and is observable** — `water-rights.ts:1094-1109` blocks with a durable notice; `repair_burst_pipe` is registered. *(source-verified)*
- **Drought severity is applied at irrigation order time** — `field-work-irrigation-gates.ts#assertIrrigationOrderGates` passes `droughtSeverityForState`. *(source-verified)*
- **Capacity clamp and tariff/capacity regression are disclosed** — `water-rights.ts:1135-1158` posts `IRRIGATION_CAPACITY_CLAMPED`; `tools/registry/water.ts` echoes caller tariffs in `ignoredArgs` and guards regression. *(source-verified)*
- **Water-right capital is counted in NAV once** — `engine/scoring.ts#waterRightCapitalCents`. *(source-verified)*

## Verdict-level limitation

No operator authorization was given for a live dispatcher run, `bun test`, the full check chain or a model provider. Source reads establish mechanics, non-destructive gates and single-posting structure, but cannot prove a 365-day path reaches terminal state or that the entity is profitable. The whole-farm scripted-year baseline is a `committed-artifact`, not a per-entity margin.
