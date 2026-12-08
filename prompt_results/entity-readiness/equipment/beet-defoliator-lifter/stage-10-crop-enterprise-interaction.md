# Stage 10 - Interaction with the crop and enterprise served

**Stage question:** Is the co-op contract gate enforced before lifting and settlement; does `sugarBeetQuality` grade 11-21% sugar and 4-20% tare from persisted state; and does the 10-30 day clamp hold change quality at Night?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| sugarBeetQuality grades sugar/tare from persisted quality, N, water and delay | src/farmbench/engine/crop-quality.ts#sugarBeetQuality (320), #SUGAR_BEET_QUALITY_BANDS | source-verified | Confirmed |
| Harvest quality overlay consumes it at settlement | src/farmbench/engine/crop-quality.ts#harvestQualityOverlay (809); crop-completion.ts (1433) | source-verified | Confirmed |
| Clamp hold 10-30 days with condition is persisted and decays at Night | src/farmbench/tools/registry/storage.ts (2209-2480); crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER | source-verified | Confirmed |
| Unsigned sugar beet settles at the 0.8x spot fallback, not a hard no-contract refusal | src/farmbench/engine/market-sale-paths.ts (655-657); timing-curves.ts (1041-1091) | source-verified | Prompt drift (Low after enhancement re-grade) |
| Lifting-window refusal at buy/lease | src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal (180); EQUIPMENT_LIFTING_CROP (122) | source-verified | Confirmed |

## Trace

harvest order -> sugarBeetQuality -> harvestQualityOverlay -> lot sugar/tare -> store_product clamp hold -> Night decay -> co-op settlement. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Sugar/tare grading and the persisted clamp regime are source-verified.
- Sugar beet is not hard-gated on a signed co-op contract: an unsigned lot settles at the 0.8x spot fallback. The source documents this as intended (market-sale-paths.ts:655-657) and timing-curves keeps only potato/pumpkin in the strict set, so this is prompt drift (Low after enhancement re-grade, BL3-01), not an engine defect.
- The lifting-window refusal is live at both buy and lease (resolved).
