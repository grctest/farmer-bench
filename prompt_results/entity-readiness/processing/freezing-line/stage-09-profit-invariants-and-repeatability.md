# Stage 09 — Profit, invariants and repeatability — Freezing line

**Stage verdict:** Not verifiable economically (source-verified)

Source supports repeat cycles (lines and stock persist across ticks and year boundaries), but a fixed-seed 365-day profit cannot be established without a runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Line/stock persistence | `engine/value-added-processing.ts:788-804 / state/invariants.ts` | source-verified | PASS — lines/batches retained on extended state. |
| Tick survival | `engine/tick.ts#runTick / engine/finance/night-context.ts` | source-verified | PASS — night passes call `advanceProcessingNight` (`labor-system.ts:691`). |
| NAV includes line | `engine/scoring.ts#computeNav:540-542,744-779` | source-verified | PASS — structures and inventory valued once. |
| Cash accounting | `engine/ledger.ts#postLedgerEntry` | source-verified | PASS — cash recomputed from ledger; balance asserted. |
| Economic result | `1,500¢/kg register / 5,600,000¢ capital` | source-verified | NOT VERIFIABLE — no dispatcher probe; register price is provisional. |

## Complete trace

1. Public loop: build 5,600,000¢ line → process a `produce` lot at 0.97 yield → hold 180 days → sell at engine price.
2. Ledger: capital, labour/energy, spoilage write-down and sale each post once; cash always recomputed from the ledger.
3. Invariants: safe-integer quantities, unique ids, lineage and positive cash guards are enforced before mutation.
4. Repeatability: a second season starts from persisted lines/batches; no harness fault is provable by source alone.
5. Economics: payback depends on realised channel price, spoilage timing and raw-lot supply — none provable from source; no generic reference profitability is claimed.
6. Evidence: all rows `source-verified`; runtime `not re-probed`.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: VF1. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants and repeatability**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
