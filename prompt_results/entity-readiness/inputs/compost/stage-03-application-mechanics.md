# Stage 3 — Application mechanics — `compost`

Application stores a dated record and the published factors are live: uptake 1.04, water +0.08, N 18 kg/ha amortized over 365 days. Effects reach persisted crop quality/water and real soil N through agronomy, not through `soil.ts#applySoilAmendment` (which does not exist) — the engine uses record-based factors.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `applySoilAmendment` stores bounded dated record | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:121-146 |
| `amendmentUptakeFactor` live in agronomy quality factor | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164; soil-amendments.ts:163-176 |
| `amendmentWaterFactor` live in agronomy water holding | source-verified | PASS | src/farmbench/engine/agronomy.ts:1399; soil-amendments.ts:179-190 |
| N 18 kg/ha amortized over 365 days and applied to soil N | source-verified | PASS | src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick:38-53; agronomy.ts:812-820 |
| Expiry capped at 730 absolute days; year rollover supported | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:121-131, 82-96 |
| Application does not directly mutate `field.soil` in `applySoilAmendment` | source-verified | PARTIAL | src/farmbench/engine/soil-amendments.ts:99-160 (record-only; soil N via agronomy) |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` field + amendment id; no rate/units argument (rate is the profile constant × acres).
- **Registration/availability.** As stage 1.
- **Handler.** `tools/registry/soil-amendments.ts:27` → `applySoilAmendment:99`.
- **Engine mutation.** Record appended; ledger posted; night agronomy applies `amendmentNitrogenCreditPerTick` via `applyNutrientFlux` (real soil N), `amendmentUptakeFactor` to quality, `amendmentWaterFactor` to water holding.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` night pass (`systems.ts:144`, `tick.ts:80`).
- **Persisted state/invariants.** `field.amendments` with `appliedYearIndex/appliedDay/untilDay/untilYearIndex`; uptake capped 1.2, records capped 6.
- **Observation/alert.** `get_amendment_status` discloses factors and records.
- **Ledger/NAV.** One posting at application; value flows through crop quality at sale.
- **Exact source symbols.** `soil-amendments.ts:99-176,193-204`; `crop-nutrients.ts#amendmentNitrogenCreditPerTick:38`; `agronomy.ts:812,1164,1399`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS (record → real crop/soil effect). Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effects source-live; soil mutation is indirect via agronomy record reads.
