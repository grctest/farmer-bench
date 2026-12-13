# Verification: `mycorrhizal_inoculant` / `seed_treatment`

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog and profile identity: `src/farmbench/catalog/data/products/soil_amendment.json:44-67`; `src/farmbench/engine/soil-amendments.ts:47-64`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Application and effects: `src/farmbench/engine/soil-amendments.ts:91-519`; `src/farmbench/tools/registry/soil-amendments.ts:43-117`; `src/farmbench/engine/agronomy.ts:1795`.
- Treated-seed path: `src/farmbench/engine/crop-completion.ts:1239-1253`; `src/farmbench/engine/soil-amendments.ts:439-475`.
- Invariant and result-code boundaries: `src/farmbench/engine/state/invariants-extra.ts:497-511`; `src/farmbench/tools/tool-codes.ts`; `src/farmbench/runner/dispatcher.ts:1495-1512`.
- Observation/NAV/invariants: `src/farmbench/engine/observe-views.ts:388`; `src/farmbench/engine/scoring.ts:69-116`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay (no run).
- Whether a treated seed lot is present in the opening inventory (the path is source-verified but its opening-state reachability was not enumerated).

## Queries used

File reads by path; content searches for `AMENDMENT_PROFILES`, `applySoilAmendment`, `recordPrepaidAmendment`, `seedTreatment`, `amendmentDurationDays`, `amendmentUptakeFactor`, `amendmentAlerts`, `OUT_OF_WINDOW`, `MISSING_INVENTORY`, `RECORD_CAP_EXCEEDED`, `MAX_AMENDMENTS_PER_FIELD`, `MAX_AMENDMENT_UPTAKE_FACTOR`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-01, F-02, F-03, F-05, F-I4) that were re-checked against today's source |

## Correction of prior caveats

- **F-02 (no inventory-consuming paid application)**: not reproducible in the full-field case; matching `acre` lots are consumed (`src/farmbench/engine/soil-amendments.ts:279-292`). The partial-inventory fallback remains (BIO-7).
- **F-03 (no window gate)**: a stage window exists (`:102-111`), but its rejection code is unregistered (BIO-1).
- **F-01 (duplicate price authority)**: still present as a dead profile constant (BIO-5).
- **F-05 (latent duplicate N-credit helper)**: both biological profiles carry zero N credit (`:52, 62`), so no N-credit readout applies to these entities.

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.
