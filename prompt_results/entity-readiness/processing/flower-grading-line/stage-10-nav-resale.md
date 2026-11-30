# Stage 10 — NAV and resale — flower grading line

**Stage verdict:** PASS (source-verified)

Line structures count once in NAV; graded/processed lots are valued from booked truth and sales post once.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Line counted once | `engine/scoring.ts#computeNav:540-542,744-779` | source-verified | PASS — structures + inventory once. |
| Condition-driven resale | `engine/value-added-processing.ts:546-553 + postharvest.ts:373-384` | source-verified | PASS — resaleValueCents=capital. |
| No double count | `engine/ledger.ts#postLedgerEntry` | source-verified | PASS — balance asserted. |
| Invariants | `engine/state/invariants.ts` | source-verified | PASS — unique ids/quantities held. |

## Complete trace

1. Public tools: status tools reveal structures and lots.
2. Engine: structures append once per line; inventory valued from lot.valueCents.
3. Night: spoilage haircuts change lot value with cash-neutral ledger leg.
4. Observation: status and balance sheet disclose values.
5. Sale: cash and inventory post once; buyer standing records.
6. Invariants: `assertStateInvariants` covers the seams.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **nav resale**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is FG-02 (Cooling/packing is not bound to the grading line) FG-04 (Packaged shelf-life/packaging helper has no live caller from the public tool). No runtime provider or full test suite was run.
