# Stage 4 — Settlement

The in-spec contract price and out-of-spec feed price must be paid from engine state, with caller specs, prices and discounts ignored or clamped. Current source satisfies this on the specialty path.

## What works

- `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:458-480`) returns `quantity × contractPriceCents` when `specsMet`, otherwise `quantity × max(0, feedPriceCents − clampedDiscount)` (`:475-479`). It has two live production callers: `src/farmbench/tools/registry/markets-specialty.ts:1224` and `src/farmbench/tools/registry/logistics.ts:1124`; public barrel entries are re-exports. [[lat.md/enterprise-economics#Chains and sale paths]]
- Caller spec fields are pushed to `ignoredArgs` (`markets-specialty.ts:1120-1124`), and the claim is built from the persisted `harvestReport.proteinPct`, `lot.moisturePct` and `report.germinationPct` (`:1132-1153`), so a caller cannot manufacture an in-spec claim. This closes v1's spec-mint finding.
- Caller `feedPriceCentsPerBu` and `maltingPriceCentsPerBu` are echoed in `ignoredArgs` (`:1195-1207`); the actual prices come from `settledLotPriceCents` plus the published constants (`:1208-1211`).
- Caller `discountCents` is clamped to the published non-negative band (`specialty-contracts.ts:149-161`; `markets-specialty.ts:1212-1222`), so a negative discount cannot mint cash. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- The payable is posted to cash with a balanced `crop_sales` credit and `finance.cashCents` rebuilt (`markets-specialty.ts:1381-1401`); `tests/unit/tools/wave-b-premiums.test.ts` observes a larger malting payout than feed and a cash delta equal to `payableCents`.

## What is broken or missing for an AI agent

- The result does not report `cashBeforeCents`/`cashAfterCents`; an agent can only compare `payableCents` to a separate `get_finance_status` read.
- `postSpecialtySettlement` consumes an inventory lot and slot counters but records no standing (stage 8 of scenario 39), so a conforming malting delivery has no relationship payoff.
- A caller can still request `contractKind: 'barley'` with no signed specialty contract; the handler then uses a state-derived identity or rejects with `SPECIALTY_PROGRAMME_REQUIRED` (`markets-specialty.ts:922-936`), but the rejection is about programme paperwork, not about the malting spec, which can confuse the agent.

## How to fix

1. Echo cash-before/after and the applied premium/discount in settlement data and assert equality in tests.
2. Call `recordSaleReputation` on a successful in-spec settlement (see scenario 39 F-03).
3. Distinguish a missing programme from a missing malting spec in the result code and `enablingTool`. [[lat.md/finance#Ledger]]

## Evidence

`specialty-contracts.ts:149-161,458-480`; `markets-specialty.ts:922-936,1120-1229,1381-1401`; `logistics.ts:1124-1138`; `tests/unit/tools/wave-b-premiums.test.ts`. Source-verified; probe unavailable. [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
