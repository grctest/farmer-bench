# Stage 8 — Labour, energy and packaging costs — flower grading line

**Stage verdict:** PARTIAL (FG-04) (source-verified)

Labour and energy post from published rates; the packaging cost path exists in engine but is unreachable from the tool.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Labour/energy posted | `engine/postharvest.ts:521-530 + value-added-processing.ts:738-757` | source-verified | PASS — published rates. |
| Caller zero-cost label | `tools/registry/value-added-processing.ts:50-59` | source-verified | PASS — no cost arg. |
| Packaging cost | `engine/value-added-processing.ts:284-285,674-677` | source-verified | FAIL — FG-04: no live caller. |
| NAV/scoring | `engine/scoring.ts#computeNav:540-542` | source-verified | PASS — cost capitalized into lot value. |

## Complete trace

1. Public tools: `process_harvest_lot`, `process_value_added_batch`.
2. Handlers read no cost or price arguments; all costs derived from published per-kg/minute bands.
3. Engine: labour = minutes×kg×band; energy = kg×rate; packaging only when `packaged` is true (unreachable).
4. Night: no recurring cost for the line itself; decay is value-only.
5. Observation: cost and cost breakdown returned in tool data.
6. Ledger: `postLedgerEntry` posts each charge once with balance asserted.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: FG-04. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **labour energy packaging**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool). No runtime provider or full test suite was run.
