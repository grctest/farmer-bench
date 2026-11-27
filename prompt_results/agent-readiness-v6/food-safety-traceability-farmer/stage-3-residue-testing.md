# Stage 3: Residue testing — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Read-only safety status versus the buyer test embedded in `sell_product`; stable lot outcomes, foreign-matter risk, fines, violations, buyer standing and non-destructive retry.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `sell_product` in `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (mutation); lab tool `tools/registry/food-safety-residue-lab.ts` | source-verified |
| Provider schema / fallback | Sale aliases normalized before settlement; buyer price ignored/echoed | source-verified |
| Dispatcher validation | Sale-domain gate; `residueTestRequired` decides whether a test applies | source-verified |
| Handler | `engine/food-safety.ts#residueTestOutcome` (132-201), `#residueTestAcrossLots` (233-282) | source-verified |
| Engine mutation | `withPersistedResidueResults` (285-303) stores the outcome once per lot; called at `markets.ts:770` and `food-safety-residue-lab.ts:160` | source-verified |
| Scheduler / Night caller | No Night re-roll; persistence is at sale/lab time | source-verified |
| Persisted state / invariants | Outcome keyed by stable `lotId`; `traceabilityComplete` supplies foreign-matter risk | source-verified |
| Observation / alert | Status reports basis and fine constant; no seeded-outcome preview | source-verified |
| Ledger / NAV / scoring | `RESIDUE_TEST_FINE_CENTS=30_000` posts on failed test; `RESIDUE_TEST_FEE_CENTS=1_500` for the lab service | source-verified |

## Positive path

Two reads of the same lot return the same persisted result; a clean lot passes, and a retry after the withdrawal window is non-destructive because the failed result is already stored.

## Negative / guard path

A failed buyer test rejects the sale, posts a fine once and damages standing; persistence prevents re-rolling to a passing outcome.

## Exact source citations

- `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#residueTestAcrossLots`, `#withPersistedResidueResults`, `#RESIDUE_TEST_FINE_CENTS`
- `src/farmbench/tools/registry/markets.ts:770`
- `src/farmbench/tools/registry/food-safety-residue-lab.ts:160`

## Evidence labels

**source-verified**; no runtime probe; seeded-risk draws are source constants.

## Stage-specific findings

No new defect. Persistence is wired at both the sale path and the agent-invocable lab tool, closing preview/settlement disagreement.
