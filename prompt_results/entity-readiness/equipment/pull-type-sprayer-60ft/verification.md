# Verification - Pull-type sprayer (60 ft)

## Method

Source-first audit: prompt + brief -> lat.md intent -> direct source reads tracing each stage tool -> schema -> handler -> engine mutation -> Night/tick -> observation -> ledger/NAV -> invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-operations.ts`, `application-constraints.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `agronomy-spray-efficacy.ts`, `bees.ts`, `scenario.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `field-work.ts`, `work-order-label-checks.ts`, `registry-work-order-activation.ts`, `registry-work-order-planting.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol. No runtime-probed or historical claims.

## Claims not verified

- Fixed-seed profitability including over-application/overlap cost.
- Second-year persistence of calibration and residue (reasoned, not run).
- The exact meaning of the RTK-OVERLAP caveat: I could not reproduce "charged unconditionally"; current source charges it inside the overdue branch and only without the RTK kit. Recorded as S60-03 with that uncertainty.

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 / COMMON-08 / invariants / F-EQ-02 | Resolved (see bulk-tank verification). |
| Spray calibration/inventory/label seam | Resolved: over-application consumes persisted chemical, efficacy is haircut, label/PHI/REI/plant-back/pollinator gates are live. |
| RTK-OVERLAP | Remains open; see S60-03. |
| DRAIN-ID | Remains open: drain keyed to an id substring (S60-02). |

## Uncertainties

- Line numbers are from this checkout.
- I did not exhaustively read every sprayer-hygiene path; the drain and label seams were the priority.

## Enhancement pass

Re-verified source-first against the current tree. No runtime probe was run; fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

**Re-verified claims**

- Catalog row `sprayer_pull_60ft`: `equipment.json:142-167` - 2,200,000 / 1,155,000 / 49,500, lead 7, required power 75 hp, 18.3 m, 7 ac/h, `spray`, empty crop scope, `fuel_capacity_l: null`; starting fleet `:1045-1048` condition 60 / 800,000 c (source-verified).
- Starting fleet has no `calibrationDays`: `scenario.ts:590-615` builds machines without it; `calibrationOverdue` treats a missing stamp as overdue (`calibration.ts:304-332`).
- Both spray consumers guard on a missing stamp: `machinery-system.ts:1195-1205` (skips non-plant/bale orders when `calibrationDays` is undefined) and `crop-operations.ts:833-846` (over-rate only when `calibrationDays !== undefined`). This corrects S60-01: a never-calibrated sprayer is exempt, not penalised.
- Overdue Night posting: `machinery-system.ts:1208-1263`; extra litres use `errorPct + overlap` (`:1222-1226`); cash waste post `:1232-1252`; RTK kit check `:1214-1217`.
- Completion consumption: `crop-operations.ts:826-847` (applied rate includes over-apply only), ledger post `:883-919`.
- Overlap authority: `calibration.ts:283, 286, 341, 359-361`.
- Lay-up drain substring: `machinery-system.ts:2450-2451, 2487-2495, 2500-2502`.
- Observation tank surface: `observe.ts:3140-3145` (fuel only, no boom/chemical level).
- Shared cold items: `machinery.ts:181`; `machinery-system.ts:449-450, 2574-2582`.

**Not re-verifiable from source**

- Whether a dispatcher run of an overdue spray posts exactly the predicted cents and litres (no runtime probe authorised).
- Economic viability of the sprayer over one season.

**Queries used (read/grep only, no lat CLI)**

- `grep calibrationDays` over `src/farmbench/engine` and `src/farmbench/tools` (`*.ts`).
- `grep sprayer_pull_60ft` over `catalog/data/equipment.json`; `read equipment.json:140-179, 1035-1062`.
- `grep overlapWastePct|LAPSED_OVERLAP_WASTE_PCT|UNCALIBRATED_SPRAY_OVERAPPLY_PCT` over `calibration.ts`.
- `grep spray|boom|tankL|chemical` with `include=observe.ts`; `grep fuelTankL|tankLevel|chemicalL|waterL|boomWidth|workingWidth` with `include=observe.ts`.
- `read scenario.ts:575-634`; `read calibration.ts:295-344`; `read machinery-system.ts:1195-1274`; `read crop-operations.ts:790-919`; `read machinery-logistics.ts:250-329`.

**Evidence-class summary**

- source-verified: S60-01 (corrected mechanism), S60-02, S60-03, S60-04, S60-05, NEW-01.
- committed-artifact: catalog JSON literals.
- runtime-probed: none.
- historical: none relied on.

**Disposition summary:** confirmed 3 (S60-03, S60-04, S60-05); corrected 2 (S60-01 mechanism; S60-02 Medium -> Low); invalidated 0; new 1 (NEW-01).
