# Stage 9 — NAV, write-down and scoring

**Result: Functional.** A registered gate is carried once inside the structures bucket, written down with condition and failure, and restored on repair.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Single pricer | `infrastructureAssetNavValueCents`: `max(0, round(registrationCost × condition/100) − (failed ? repairCost : 0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Basis | published registration quote (100,000c for a gate), not a caller value | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Aggregation | summed into the `structures` raw bucket exactly once | `src/farmbench/engine/scoring.ts:818-830` | source-verified |
| Audit sub-bucket | repeated as `NavBreakdown.infrastructureAssetNavCents` but excluded from `total`/asset totals so it is never counted twice | `src/farmbench/engine/scoring.ts:1004-1045` (comment `:1036-1039`) | source-verified |
| Both bases | `structures` receives the structures haircut in each basis (holding 1, forced 0.5) | `src/farmbench/engine/scoring.ts:918-926`; `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (per `lat.md/design-decisions.md`) | source-verified |
| Restored on repair | repair sets condition 100 and failed false, so the bucket returns to the full basis | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Persisted on the card | `infrastructureAssetNavCents` is an optional enumerable field of the NAV breakdown | `src/farmbench/engine/scoring.ts:103`; `src/farmbench/runner/results.ts:109` | source-verified |
| Basis label | the bucket is labelled `basis` in `NAV_BUCKET_BASES` | `src/farmbench/engine/scoring.ts:164` | source-verified |

## Trace

Registering a gate debits cash 100,000 and adds a 100,000 NAV asset, so total NAV is unchanged at registration. Failure lowers condition by 15 (inspection or Night) and adds a repair-cost write-down while `failed`; the whole amount stays inside the one `structures` bucket and follows its haircut in both bases. Repair spends 15,000 cash and restores both components.

## Assessment

Two write-down components attach to one failure (the −15 condition penalty and the `repairCostCents` failed mark), both inside one bucket: a failed 85-condition gate marks at 70,000c, and a 15,000c repair returns it to 100,000c. That is a valuation choice rather than a double posting, and the ledger is untouched by the failed mark. It does make repair NAV-accretive by the repair cost, which is disclosed here rather than counted as a defect. The committed test `tests/unit/asset-fixes-infrastructure.test.ts` (`F-03`) instead expects the failed mark to be exactly 0 for a 100-condition pump with a 1,000c repair basis; by source arithmetic it is 99,000, so that assertion is stale (L-03 in [findings-and-fixes.md](findings-and-fixes.md)).
