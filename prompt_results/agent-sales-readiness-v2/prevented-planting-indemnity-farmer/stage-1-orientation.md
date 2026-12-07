# Stage 1 - Orientation

Question: does status expose APH history, the coverage ladder, the subsidy split and the
filing deadline before the agent acts?

## Evidence matrix

| Item | Public surface | Derivation | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| APH | `get_insurance_status` / `enroll_insurance` result | policy `aph` copied from catalog profile | `src/farmbench/tools/registry/insurance.ts:304`; `src/farmbench/engine/calibrated-finance.ts:134` | source-verified |
| Coverage ladder | `enroll_insurance` validation | accepts 65/75/80/85 only | `src/farmbench/tools/registry/insurance.ts:246` | source-verified |
| Subsidy split | returned policy `subsidyPct`, premium | enrollment hard-codes `subsidyPct: 0.48`; billing prices `gross x (1 - subsidyPct)` | `src/farmbench/tools/registry/insurance.ts:306`; `src/farmbench/engine/insurance-engine.ts:358` | source-verified |
| Filing deadline | `enroll_insurance` rejection data + claim result | `RMA_INSURANCE_DEADLINES` (sales closing 74, acreage 196, premium 227, dec10 344) | `src/farmbench/engine/insurance-engine.ts:51`; `src/farmbench/engine/calibrated-finance.ts:216` | source-verified |
| Final planting day | claim result `finalPlantingDay` | policy field set at enrollment | `src/farmbench/tools/registry/insurance.ts:738`; `src/farmbench/engine/insurance-engine.ts:225` | source-verified |
| Claim status | `get_insurance_status` | reads policies + claim counts via observe registry | `lat.md/information-programs.md#Insurance` | source-verified (doc) |

## What works

- Deadlines are on the same catalog constant used by the enrollment and claim tools, and
  `get_upcoming_obligations` names insurance deadlines (see `lat.md/finance.md#Final finance parity pass`).
- The coverage ladder is validated before a policy is created, and the allowed set is echoed on rejection.

## What is broken or missing

- **No APH history is exposed.** Only a single catalog APH (`aphBuPerAcre`) is shown; there
  are no per-year yields, no 4-10 year history and no replacement-yield disclosure. The
  history helper exists but is never called (see stage 2).
- The subsidy split is not derived from the coverage ladder: the enrollment handler hard-codes
  48% while `INSURANCE_RATES` publishes 38-67% by coverage.
- `finalPlantingDay` is echoed only *after* a claim is filed; nothing warns before the day.

## Fixes

- Surface per-year APH history and the replacement yield in `get_insurance_status`, or remove the
  history concept from the docs until wired.
- Derive `subsidyPct` from the `INSURANCE_RATES` row for the chosen coverage level.
- Publish `finalPlantingDay` in the status/deadlines readout and alert as it approaches.
