# Stage 6 — Settlement

**Agent goal:** settle the harvested lot against the contract, actually receive the premium, apply the published failed-lot discount, and avoid delivery-window damage.

**Intended behavior:** `lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation`; `lat.md/marketing-channels#Marketing channels#Specialty contracts` and `#Forward contracts and collections`; `#Elevator and freight`; `lat.md/events-markets#Markets and risks#Markets and prices` (`applyDeliveryWindowMisses`); `lat.md/tool-catalog#Tool catalog#Markets and logistics`.

## What works now

- `settle_specialty_contract` is reachable, consumes a real inventory lot, caps quantity at the lot, decrements inventory, and posts a balanced cash/crop_sales ledger entry (`src/farmbench/tools/registry/markets-specialty.ts:146-227,444-479`). Probe: 1,000 bu at 450c → cash +450,000c base.
- Rejections are real: `MALTING_SPEC_REQUIRED`, `UNKNOWN_LOT`, `VALIDATION_ERROR`, `PLANTING_BLOCKED`; caller price marks are ignored and reported in `ignoredArgs` (`:100-167,228-230,294-324`).
- **IP premium is paid (v1 F1 fixed, probe).** `ipPayableCents = Math.max(amount, ipSettlementCents)` is posted (`markets-specialty.ts:249-257,364-387`). Probe `passedSpec:true, ipPremiumCentsPerBu:150` → `payableCents:600000`, cash +600,000c. Caller IP premium is capped at `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/engine/market-sale-paths.ts:177`).
- **Malting pass/fail differ (v1 F2 fixed, probe).** `feedPrice = price − 40`, `contractPrice = price + 150`, and `maltingBarleySettlementCents` is the payable (`markets-specialty.ts:325-362`). Probe: protein 11 → 600,000c; protein 14 → 356,000c.
- **Elevator malting premium reaches cash and drying is not double-charged (v1 F3 fixed).** The premium is folded into the per-unit price before `sellSpotLot` (`src/farmbench/tools/registry/logistics.ts:744-769,801-812`); `dryingFeeAlreadyPaidCents` prevents a second charge (`:640-644`) and the grade haircut is not deducted twice (`:790-814,861-872`).
- **Quality/grade premium reaches cash (v1 F8 fixed).** `settledLotPriceCents` resolves lot value/grade and is used by every crop sale path (`src/farmbench/engine/market-sale-paths.ts:96-172`; `markets.ts:430`, `markets-specialty.ts:195-227`, `logistics.ts:673-706`).
- `failedLotPriceCents` and `contaminationDowngrade` now feed the payable basis through the malting/IP branches (`specialty-contracts.ts:105-123`, `markets-specialty.ts:188-191,249-254`); `contaminated:true` changes `grade`.
- Slot reservation/consumption mutates `marketSalePaths.directSales` counters and reports `slotWalkIn` (`markets-specialty.ts:396-435,480-515`).

## What is broken or missing now

1. **Gates remain non-enforcing (probe).** `cleanoutMet`/`offTypeMet` are echoed only; settlement paid in full with both false (`markets-specialty.ts:258-264,349-361,376-386`). **Fix:** refuse/downgrade on failed persisted gates (see [stage 5](stage-5-harvest-and-identity.md)).
2. **No signed specialty contract is required.** Settlement accepts a lot id and caller flags without checking a programme contract or filed documents (`markets-specialty.ts:146-227`); `sign_specialty_contract` does not exist. **Fix:** require a valid contract id and documents; forbid double settlement.
3. **Delivery-window misses still never touch specialty slots.** `applyDeliveryWindowMisses` scans `state.scheduled` for `kind:'delivery'` (`src/farmbench/engine/market-system.ts:537-551`), while specialty reservations are counters under `marketSalePaths.directSales` (`markets-specialty.ts:396-435`). Missing a specialty slot gives only `slotWalkIn`. **Fix:** create a `kind:'delivery'` scheduled item on `reserveSlot:true`.
4. **Rejections lack recovery guidance (probe).** `MALTING_SPEC_REQUIRED` and `PLANTING_BLOCKED` return a reason but no `enablingTool` or expected spec values (`markets-specialty.ts:106-114,294-307`). **Fix:** attach `enablingTool:'get_specialty_terms'` with the 9–12.5% / ≤13.5% / ≥95% ranges.
5. **Stewardship fine still unreachable in cash.** Saved seed is refused but the `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` licence fine is never posted (`src/farmbench/engine/specialty-contracts.ts:155-183`, barrels only). **Fix:** wire `stewardshipAudit` into settlement and post the fine.

**Next:** [stage 7 — profit](stage-7-profit.md).
