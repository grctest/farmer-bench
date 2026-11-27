# Stage 6 — Booking-fee fallback

**Prompt requirement:** does misalignment really collapse settlement to a booking fee?

## What works

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`src/farmbench/engine/apiary-booking-fee.ts:1`, re-exported at `src/farmbench/engine/bees.ts:321-322`) is applied when `fulfilledColonies === 0`: settlement is `round(feeCentsPerHive * contract.colonyIds.length * 0.25)` (`bees.ts:1342-1346`). The same `status:'settled'` path posts cash, so the fallback is real money, not a notice.
- Contract fields record the reason: `settlementKind: 'booking'`, `settlementNote: 'booking fee only: no field pollination delivery recorded'`, `deliveryBasis` distinguishing "no flowering overlap during the rental window" from "no live delivered colony" (`bees.ts:1353-1379`).
- `tests/unit/w1-honey-pollination.test.ts:114-131` asserts the booking fee equals 25% of the nominal fee and passes invariants; `bees-w7-environmental.test.ts` shows the vegetative arm paying less than the flowering arm.
- `missedContracts` in `derivedApiaryBuyerStanding` (`specialty-contracts.ts:98-131`) counts accepted-but-elapsed contracts, so repeated misalignment can lower honey-buyer standing and capacity via `buyerStanding` (`apiary-quality.ts:456-509`).

## What is broken / missing for an AI agent

- A contract can be "accepted", watch its window elapse, and settle at booking fee without any tool result or alert explaining the miss; the agent only discovers it by reading a settled contract's `settlementNote`.
- The fallback is the only outcome reachable from the nectar-season **fallback offer** (no `fieldId` → no branded seam → `deliveredColonyIds` always empty at `bees.ts:1288-1292`). An agent that lists offers without a planted pollination crop will systematically lose 75% of every fee.
- Because mid-season field offers carry next-year `yearIndex` (stage 2), even diligent agents may be funnelled into booking fees rather than seeing the intended timing penalty.

## How to fix

1. Add an `apiary:contract_miss` alert on the tick that transitions a contract to settled-booking, naming `settlementNote` and the enabling tool `manage_bees offers` for next year.
2. Reject or flag no-field fallback offers as booking-only at acceptance.
3. Ensure field-timed offers can settle in the year of projected bloom so booking fees reflect genuine misalignment rather than a bookkeeping mismatch.
