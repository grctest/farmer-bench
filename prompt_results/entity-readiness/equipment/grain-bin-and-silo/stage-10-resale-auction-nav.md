# Stage 10 - Resale, auction and NAV

Verdict: **Fully functional** (source-verified). Finding GB-03 (Medium).

## Claim under test

At condition 70 the published bin resale is 800,000c, but disposal prices actual condition and damage. `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell action; auction fees and buyer terms come from source truth, not a caller price; cash/receivables/NAV post once; a failed or storm-damaged structure is worth less; the structure is removed on sale; `scoreFarmRun` counts the asset and stored-grain liability correctly.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition pricing | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` 541-552 -> `structureResaleValueAtCondition` 559-566 | source-verified |
| Sale tool | `sell_structure` (`registry/structures.ts` 176+): `structureSaleGrossCents` 161-168, `auctionSettlement` (3% + 15,000c), caller price args ignored, `SALE_REQUIRES_LIEN_RELEASE`, one balanced post, structure removed | source-verified |
| Auction | `auctionRealisedGrossCents` (`machinery.ts` 2032-2088) is the auction hammer for machines; structures use the settlement seam at their condition-scaled gross | source-verified |
| NAV | `src/farmbench/engine/scoring.ts` 454-490, 826: structure NAV = full-condition basis when stamped, else persisted resale, plus a condition write-down | source-verified |
- Stored grain | Inventory is counted separately at `lot.valueCents` (`scoring.ts` 805-812), so the bin asset and its grain are not double-counted | source-verified |
| Failed/damaged worth less | Condition-scaled sale gross; a storm-damaged structure has lower condition | source-verified |

## GB-03 (Medium): published resale anchor is not the cash realisation

Opening bin: no `fullResaleValueCents` stamp, condition 70, resale 800,000c. NAV carries 800,000c (`structureNavBasisCents` 454-461) with zero write-down while condition > 0 (463-483). A same-day sale pays `auctionSettlement(800000)` = `800000 - 24,000 - 15,000 = 761,000c` (structures.ts 235-239). If the structure's condition later falls without a stamped basis, NAV still carries 800,000c while the sale quote scales down with condition - the gap grows with damage. The anchor is therefore a paper value, not the realisation, exactly the caveat the prompt carries.

Fix: stamp `fullResaleValueCents` on opening structures (or price NAV from `structureResaleValueAtCondition` plus settlement costs) so NAV and disposal share one basis. Positive regression: opening NAV equals the net sale quote. Negative: a storm-damaged bin values below a maintained one in both NAV and sale.

## Notes

- A leased or lien-pledged structure cannot be sold without release; the guard returns before mutation.
- Direct sale removes the structure; a sold structure cannot be sold again (`UNKNOWN` structure id).
