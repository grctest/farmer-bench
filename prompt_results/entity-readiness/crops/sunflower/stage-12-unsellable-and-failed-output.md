# Stage 12 - Unsellable and failed output (sunflower)

**Stage question:** When a sunflower lot fails the 15% severe gate, draws a sample grade, loses the oil contract on off-type/cleanout, or is rejected at the elevator, is the fallback defined (spot haircut, 0.8 contract fallback, drying, diversion, or a hard stop) without minting cash or selling a lot twice?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass (refusal codes, disposal, `manage_storage`) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (zero-pay refusals, 0.8 fallback, sample grade) | source-verified |
| Observable & recoverable | Pass (specific reasons + enabling tool) | source-verified |
| Settled & durable | Pass (invariants) | source-verified |
| Repeatable & economical | N/A (failure stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| `contractSettlementMode` | `src/farmbench/engine/timing-curves.ts:1102-1110` | source-verified | live |
| `CONTRACT_FALLBACK_FACTOR = 0.8` | `src/farmbench/engine/timing-curves.ts:1111` | source-verified | live |
| `mycotoxinRiskIndex` drives sample grade | `src/farmbench/engine/drying.ts:918`; threshold `:856` (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50) | source-verified | live |
| `grainGradeAfterStorageDays` ages the grade | `src/farmbench/engine/crop-quality.ts` | source-verified | live |
| Severe-moisture rejection at the elevator | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:486-510`; `src/farmbench/engine/elevator.ts:394` | source-verified | live |
| Unsigned oil lot takes 0.8x spot | `src/farmbench/engine/timing-curves.ts:1056-1059`, `:1132` | source-verified | live |
| Refusals return zero payable + disposal | `src/farmbench/engine/market-sale-paths.ts:141-238`, `:545-560` | source-verified | live |
| Identity gates are persisted, not caller labels | `src/farmbench/tools/registry/markets-specialty.ts:1230-1300`; `src/farmbench/engine/specialty-contracts.ts` programme documents | source-verified | live |
| `assertStateInvariants` prevents double-sale/duplicate ids | `src/farmbench/engine/state/invariants.ts:1252`, `:1271`, `:1406` | source-verified | live |

## End-to-end trace

Harvest/sale -> lot carries grade, moisture, programme, wet-holding clock -> `settledLotPriceCents` resolves grade (severe -> sample), refusal matrix (`cropQualityRefusal`), persisted refusal, contract mode -> zero payable with `disposal`, or 0.8x fallback -> ledger posts once -> invariants check ledger/inventory uniqueness.

## Source-verified specifics

- `sunflower` is in `CONTRACT_DISCOUNTED_CROPS` and not in `CONTRACT_SALE_STRICT_CROPS`, so it is authorised for the 0.8 spot fallback rather than a hard no-sale.
- A rejected lot at the elevator returns `ELEVATOR_REJECTED` with an enabling tool (`manage_storage` -> `dry_batch`), so it is recoverable rather than paid and forgotten.
- The oil programme's identity gates read persisted evidence; a forged caller programme label cannot earn the premium.

## Gaps

- None specific to sunflower beyond the shared zoned-path findings (SUF-01/SUF-02), which can let a lot carry a default grade rather than a settled one.
