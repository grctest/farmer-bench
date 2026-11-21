# Stage 6 - Settlement

## Intended behavior

An agent settles a specialty lot against a signed contract, receiving the premium when the lot is on spec and a feed/failed-lot price when it is not; failed gates downgrade or refuse settlement; delivery-window misses penalise reserved slots. `lat.md/marketing-channels#Specialty contracts`, `#Forward contracts and collections`, and `#Elevator and freight` define the channel economics; `lat.md/compliance-trade#Specialty contracts and identity preservation` defines the failed-lot discount and licence fine; `lat.md/events-markets#Markets and prices` defines delivery-window penalties.

## What works now (all probe-verified on seed 1)

- `settle_specialty_contract` consumes a real inventory lot (id required, quantity capped at lot quantity, lot decremented) and prices from `settledLotPriceCents`, not from caller marks (`src/farmbench/tools/registry/markets-specialty.ts:530-640, 744-808`). Caller price marks are reported in `ignoredArgs`. **v2 money-mint protections hold.**
- IP premium reaches cash. `identityPreservedSettlementCents` (`src/farmbench/engine/specialty-contracts.ts:171-191`) feeds `ipPayableCents`, which is posted as a `cash`/`crop_sales` ledger entry by `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:809-820, 1051-1085`). Probe P3 passed malting lot: `maltingSettlementCents:750000`, cash delta **+750,000c** (600c settled price + 150c malting premium per bu x 1000 bu). **v2 F-02 FIXED.**
- Malting pass/fail pays materially different cash. `maltingBarleySettlementCents` uses contract price (+150c) when `specsMet` and feed price (-40c) otherwise (`src/farmbench/engine/specialty-contracts.ts:311-333`; `src/farmbench/tools/registry/markets-specialty.ts:824-947`). Probe P3: protein 11 => 750,000c; probe P4-A: protein 14 => 560,000c, `grade:'feed'`, `maltingSpecsMet:false`. **v2 F-03 FIXED.**
- Failed identity gates downgrade/refuse:
  - Saved trait seed (state-derived) => `PLANTING_BLOCKED`, `settlementCents:0`, `fineCents:50000`, cash delta **-50,000c** (probe P3).
  - A claim without protein/moisture/germination => `MALTING_SPEC_REQUIRED` with `specBand` and `enablingTool:'get_specialty_terms'` (`src/farmbench/tools/registry/markets-specialty.ts:864-886`). **v2 F-16 FIXED.**
  - `failedLotPriceCents` / `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` is the off-spec fallback (`src/farmbench/engine/specialty-contracts.ts:143-161`).
- Persisted gates override caller flags: `passedSpec = gates.allMet` whenever a contract or lot identity exists, and caller `cleanoutHoursLogged`/`offTypePct`/`isolationDistanceM`/`passedSpec` are added to `ignoredArgs` (`src/farmbench/tools/registry/markets-specialty.ts:699-714, 798-808`). **v2 F-07 FIXED.**
- Delivery-window enforcement is wired. `reserveSlot:true` creates a `kind:'delivery'` scheduled item (`src/farmbench/tools/registry/markets-specialty.ts:999-1043`); `applyDeliveryWindowMisses` scans `kind:'delivery'` items and posts `DELIVERY_WINDOW_MISSED` plus a standing debit (`src/farmbench/engine/market-system.ts:537-575`). Probe P4-D: after 20 phase advances (day 4), standing for `buyer_x` fell 70 -> 64, one `DELIVERY_WINDOW_MISSED` notice, booking removed. **v2 F-14 FIXED.**
- Elevator path: `settle_elevator` folds the malting premium into the per-unit price before `sellSpotLot` and does not double-charge drying (`src/farmbench/tools/registry/logistics.ts:640-644, 744-814`). **v2 F-04 stays fixed** (code-read).
- `uniqueNoticeId` deduplicates same-day notices, so the duplicate-notice crash is gone (`src/farmbench/core/ids.ts#uniqueNoticeId`). **v2 F-05 stays fixed.**

## What is broken or missing now

- No new Critical/High settlement defect was found; the money plumbing, gates, and penalties all settle real cash.
- N-01/N-02 (Medium) carry into settlement as described in stages 4-5: when the isolation/cleanout gates are vacuously satisfied, a lot with no real isolation/cleanout evidence still receives the full premium. The gates are enforced, but two of them can be satisfied without a corresponding agent action.
- `sign_specialty_contract` does not create a dated delivery item at signing (stage 2 N-03), so a specialty contract can sit past its intended window with no penalty until the agent calls `reserveSlot` at settlement. The pricing/standing machinery is ready; the trigger is not wired to the signed contract.

## Exact fixes

1. Close N-01/N-02 at settlement by sourcing isolation/cleanout evidence from recorded actions (stages 4-5 fixes), so `gates.allMet` cannot be true without real cleanout and isolation records.
2. Create the delivery item at contract signing (stage 2 fix) so `applyDeliveryWindowMisses` fires even if the agent never calls `reserveSlot` at settlement; consume the item on settlement in `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:1123-1135`).
