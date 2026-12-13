# Verification - canola

## Method

Source-only audit of the current `/workspace/farmer-bench` tree under the overnight re-run rules: workspace `/workspace/farmer-bench` only, no permission requests, no full test suite or check chain, no app/dispatcher probes, no live model provider, and no edits to source, tests, catalogs, configuration or `lat.md/`. Each finding was re-derived from current source; prior reports were not used to establish status.

## Recorded context for any future evidence run

| Input | Value |
|---|---|
| Seed | `farmbench` (fixed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | canonical opening via `buildStartingState` (40-acre starting lease, zones and 1 m grid enabled) |
| Horizon | 365 days / 1,460 ticks |
| Detail | individual livestock, spatial zones enabled |
| Driver | scripted or AI, as authorized by the operator |

None of these were executed.

## Evidence classes

- **source-verified** - read from current source (function, constant, call site).
- **committed-artifact** - checked-in artifact such as `docs/reference/scripted-year-baseline.json`.
- **runtime-probed** - executed evidence. **None in this audit.**
- **historical** - prior report/note, used only as a lead.

## What was checked

- Catalog identity and flags (`canola.json`, `CROP_IDS`, 5.5 lb/ac -> 605,000 seeds/ac, 0.65 stand, grain-handling oilseed profile at 50 lb/bu, `canola_oil` programme, market channels).
- Every prompt-named symbol was located and its callers inspected: phenology, timing curves, yield, nutrients, harvest, moisture, drying, storage, sale paths, registry, observation, tick, ledger, scoring, invariants.
- The legume-credit negative claim was traced to live call sites: `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` inside `refinedRotationQualityFactor`, the `LEGUME_N_CREDIT_LB_AC` table, and the soybean-only harvest credit.
- Whole-field and zoned harvest settlement were compared branch by branch.
- The 0.65 stand fraction and the 50 lb/bu test weight were followed through planting, grading, storage and residue math.

## What was not verified

- No runtime behavior was probed: dispatcher reachability, fixed-seed economics and Night-pass interactions are **not re-probed**.
- No profit/NAV figure for a canola year is claimed.
- Hive economics are source arithmetic only.
- Early-window reachability is argued from the tool/phase design, not observed.

## Unverified claims kept out of the findings

- A caller programme label bypassing specialty identity gates: gates read a persisted record and caller labels are echoed; not reported.
- Bee/hive double counting between the flowering growth term and the harvest value term: both are documented shared-helper gates; noted, not filed.
- Spot-path severe-moisture enforcement: `sell_spot` has a live oilseed/grain branch, so no finding was raised there; the elevator/specialty/direct paths for bushel lots are gated by `assertLotSaleable`.
