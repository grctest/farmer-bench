# Stage 12 - Unsellable and failed output

**Verdict: Fully functional.** The strict contract gate, sample/chilled/rotted grades, frost and bruise ceilings and zero-pay refusal disposal are real and cannot mint cash.

## Claim under test

A pumpkin lot can fail the contract gate, be rejected for bruising or immaturity, chill below 10 C, rot past 7-14 days, or be frost-damaged. The fallback must be defined: direct/spot at a grade haircut, contract fallback when no buyer is signed, feed/compost diversion, and a hard stop rather than a mint. `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`, `mycotoxinRiskIndex` where relevant, `advanceStoredCropQuality` and `assertStateInvariants` must prevent a rejected lot becoming cash or selling twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Contract gate | Live (strict) | `CONTRACT_SALE_STRICT_CROPS` includes pumpkin; `settledLotPriceCents` refuses with `noContractRefusal` when unsigned | source-verified |
| Contract fallback 0.8 | Live at harvest value | `contractFactor` 0.8 without a contract at harvest; the sale itself is refused for a strict crop (readout mismatch is PUM-07) | source-verified |
| Bruise rejection/ceiling | Live | Bruise C/B ceilings at harvest and sale; `sample` at >= 25% in the shared grade cap | source-verified |
| Immature rejection | Live | `immature` grade with 0.85 value factor and 0.2 discount | source-verified |
| Chilling / rot | Live | Night produce branch writes `chilled`/`rotted`; grade discounts 0.25/rotten band | source-verified |
| Frost damage | Live | `pumpkinFrostInjuryPct`, `pumpkinFrostGradeCeiling`, quantity and value haircuts | source-verified |
| Mycotoxin | Applies only where relevant | `mycotoxinRiskIndex` is neutral for produce with null moisture; `effectiveGradeForLot` still caps on persisted DON/refusal | source-verified |
| Direct/spot grade-haircut fallback | Live | `settledLotPriceCents` grade ladder at spot and direct channels | source-verified |
| Hard stop pays no cash | Live | `refusedSaleDisposal` zero payable with an integer-cent disposal | source-verified |
| No double sale | Live | `consumeInventoryQuantity` + reservations; inventory id uniqueness and non-negative quantities in `assertStateInvariants` | source-verified |
| Feed/compost diversion | Not a dedicated branch | Direct/spot plus donation/disposal are available; there is no pumpkin feed-diversion branch like canola's. Noted, not filed. | source-verified |

## Trace

- Sale gates: `sell_spot`/`sell_direct`/`sell_specialty` -> `settledLotPriceCents` (contract refusal, grade cap, refusal) -> ledger.
- Storage failure: Night `advanceStoredCropQuality` -> grade `chilled`/`rotted`.
- Invariants: `state/invariants.ts#assertStateInvariants`.
