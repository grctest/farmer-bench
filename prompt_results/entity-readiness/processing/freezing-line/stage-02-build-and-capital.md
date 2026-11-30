# Stage 02 — Build and capital — Freezing line

**Stage verdict:** Fully functional (source-verified)

`buildProcessingLine` charges 5,600,000¢ from state, appends one NAV-bearing structure, and refuses a repeat before posting (CF1 fixed).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital charged from state | `engine/value-added-processing.ts#buildProcessingLine:525-527,529-545` | source-verified | PASS — `INSUFFICIENT_FUNDS` below 5,600,000¢; debit equipment / credit cash. |
| NAV-bearing structure | `engine/value-added-processing.ts#buildProcessingLine:546-553` | source-verified | PASS — `resaleValueCents = capitalCents`, `capacityUnit: 'kg/day'`. |
| Idempotence guard | `engine/value-added-processing.ts#buildProcessingLine:519-521` | source-verified | PASS — `ALREADY_INSTALLED` precedes ledger write (CF1 fixed). |
| Record cap | `engine/value-added-processing.ts#buildProcessingLine:522-524` | source-verified | PASS — `RECORD_CAP_EXCEEDED` at six lines. |
| Failed build posts nothing | `engine/value-added-processing.ts#buildProcessingLine:515-527` | source-verified | PASS — all guards return before `postLedgerEntry`. |

## Complete trace

1. Public tool: `build_processing_line {kind: 'freezing'}` (alias `lineKind`); `isProcessingLineId` validates the key.
2. Handler: `registry/value-added-processing.ts:28-38` maps failure codes unchanged and returns state untouched on failure.
3. Engine: guard order `UNKNOWN_PRODUCT` → `ALREADY_INSTALLED` → `RECORD_CAP_EXCEEDED` → `INSUFFICIENT_FUNDS`, then one ledger posting.
4. Persisted state: line record plus structure; cash recomputed from `accountBalanceCents(ledger,'cash')`.
5. Observation: status lists the owned line and its profile; no separate alert is required.
6. Ledger/NAV: one capital debit to `equipment`; structure counted once in `computeNav` (`scoring.ts:540-542` prices inventory from lot values; structures counted in the structures bucket).

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **build and capital**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
