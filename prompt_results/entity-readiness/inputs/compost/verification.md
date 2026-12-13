# Verification: `compost`

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog and profile identity: `src/farmbench/catalog/data/products/soil_amendment.json:20-31`; `src/farmbench/engine/soil-amendments.ts:28-65`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Application and effects: `src/farmbench/engine/soil-amendments.ts:91-519`; `src/farmbench/tools/registry/soil-amendments.ts:43-117`; `src/farmbench/engine/agronomy.ts:1391-1394, 1795, 1969`; `src/farmbench/engine/crop-nutrients.ts:42-59`.
- Result-code boundary: `src/farmbench/tools/tool-codes.ts`; `src/farmbench/runner/dispatcher.ts:1495-1512`.
- Observation/NAV/invariants: `src/farmbench/engine/observe-views.ts:388`; `src/farmbench/engine/scoring.ts:69-116`; `src/farmbench/engine/state/invariants.ts`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay (no run).
- Whether the opening farm can afford the amendments without borrowing (cash at opening was not reconciled here).

## Queries used

File reads by path; content searches for `AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCredit`, `amendmentNitrogenCreditPerTick`, `amendmentAlerts`, `amendmentDurationDays`, `OUT_OF_WINDOW`, `MISSING_INVENTORY`, `RECORD_CAP_EXCEEDED`, `consumeAmendmentInventory`, `recordPrepaidAmendment`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-01, F-02, F-03, F-I4, F-I5) that were re-checked against today's source |

## Correction of prior caveats

- **F-02 (catalog SKU never consumes inventory)**: no longer reproducible in the normal full-field case. `apply_soil_amendment` consumes matching `acre` lots when they cover the field (`src/farmbench/engine/soil-amendments.ts:279-292`). The remaining gap is the partial-inventory fallback (C-5).
- **F-03 (no application-window gate)**: a stage window now exists (`:102-111`), but its rejection code is unregistered (C-1).
- **F-01 (duplicated price authority)**: still present as a dead profile constant (C-3).

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.
