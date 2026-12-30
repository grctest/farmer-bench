# Stage 12 — Unsellable and failed output

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Refusals are structured sale refusals with `code`, `reason`, `enablingTool` and a `disposal` block; `sell_spot`/`sell_specialty`/`sell` return them without posting cash | `src/farmbench/engine/market-sale-paths.ts:111-133,645-790`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:665`; `src/farmbench/tools/registry/markets-specialty.ts:1435` | source-verified |
| Reachable | `contractSaleMode`/`CONTRACT_SALE_STRICT_CROPS` refuse an unsigned potato lot with `NO_CONTRACT_CODE` (hard stop); crop-quality refusals (`UNSOUND_LOT`/`CROP_QUALITY_REFUSED_CODE`) apply for sample/contaminated/hold lots; `potatoOutletGradeDecision` refuses `sample` at `processor` (`UNACCEPTED_GRADE`) | `src/farmbench/engine/timing-curves.ts:1069-1115`; `src/farmbench/engine/market-sale-paths.ts:720-760`; `src/farmbench/tools/registry/markets-specialty.ts:1459-1480` | source-verified |
| Effective | Fallback refusal path exists: forced-sale/donation disposal calls `disposeRefusedLot` (payable 0, once-only `LOT_DISPOSAL_COST_CENTS`), `lotGradeHoldQuarantineBlock`, and `refusedSaleDisposal` supplies a `disposal` descriptor on refusal; no cash is minted for a refused lot | `src/farmbench/engine/food-safety.ts#refusedLotDisposal:745`, `#disposeRefusedLot:772`, `#lotGradeHoldQuarantineBlock:625`; `src/farmbench/tools/registry/market-channels.ts:231-290` | source-verified |
| Effective | Grade downgrade: bruise ≥25% → `sample`, ≥10% → `US No. 2` (harvest overlay and `settledLotPriceCents`), blight ≥0.55 → `sample`, storability <0.55 → `sample`; spoilage regrades the lot in storage (`regradedRootGrade`) | `src/farmbench/engine/crop-quality.ts:161-225,1014-1055`; `src/farmbench/engine/market-sale-paths.ts:680-700` | source-verified |
| Effective | No double sale: the sale path removes the lot and the ledger posts once; `assertStateInvariants` validates lot/storage quality and duplicate/negative quantities; idempotent order/lot ids prevent repost | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:130-210`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:256`; `src/farmbench/engine/ledger.ts#postLedgerEntry:150` | source-verified |
| Observable | Refusal payload includes `reason`, `enablingTool`, `disposalCostCents` and the recovery tool name (`get_inventory`, `sign_forward_contract`, `sample_lot`, `get_food_safety_status`, etc.) | `src/farmbench/engine/food-safety.ts:745-764`; `src/farmbench/engine/market-sale-paths.ts:111-133` | source-verified |

## Trace notes

- A potato lot can fail the contract gate (no signed buyer), be downgraded for bruising/blight/excess N, rot past its 11-day holding window, or be refused at `processor` for `sample`. In each case the lot cannot be converted to cash.
- The "feed or cull" alternative is not implemented specifically for potato; the only commodity fallback is a sale (blocked without a contract) or the costed disposal/donation path. The prompt permits "a hard stop where nothing can be sold rather than a cash mint" — that is what exists.
- F-01 concerns the *mismatch* between this hard stop and the harvest/guide's 0.8× fallback language; the safety property (no mint) holds.

## Relevant findings

- F-01 (High): the hard stop exists but contradicts the published 0.8× fallback; paper expectation and sale truth disagree.
