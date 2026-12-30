# 05 — Settlement path

## Question

Does cash (or a receivable) post only at the delivered ticket, not at the offer?

## Answer — **Yes, cash posts only at settlement** (spot has no receivable)

Probe evidence (`run/probe-enforced.out.json`):

| Call | Result | Cash delta |
|---|---|---|
| `sell_spot` before haul (offer) | `DELIVERY_REQUIRED` | 0 |
| `sell_spot` with `scheduleHaul:true` (offer) | `DELIVERY_SCHEDULED` | 0 (`run/probe-schedulehaul.out.json`) |
| `haul_load` | `OK` (freight) | −3,330c freight, no sale proceeds |
| `sell_spot` on delivered lot | `OK` | +22,942c (50 bu) |
| `settle_elevator` on receipt lot | `OK`, ticket id | +23,000c (25 bu) |

### Engines and live callers

- `sell_spot` settles through `sellSpotLot` (`src/farmbench/engine/markets.ts`) only after the lot is delivered; `markets-tool-sell-spot.ts` publishes the `deliveredLotId` and `buyer` in the response.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1486`) is the delivered-ticket settlement path; it derives a deterministic `elevatorSettlementTicketId` and one-posting guard so a retry returns `ALREADY_SETTLED`.
- Under enforcement the only spot settlement routes are (a) `sell_spot` on a lot physically at the elevator, and (b) `settle_elevator` on a hauled receipt lot.

### Receivables

Spot settlement is cash-settled. No `receivables` account entry is created in either run (receivables are produced only by deferred-pay contracts, `src/farmbench/engine/marketing-contracts.ts:1431`, outside this lens). Both runs show cash and inventory movement only.

### Caller-supplied prices

- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) rejects `priceCents` and friends with `INVALID_SALE` / `CALLER_PRICING_IGNORED` — confirmed (`callerPriceInList` in `run/probe-enforced.out.json`).
- **Gap**: `priceCentsPerBu` is *not* in `IGNORED_SALE_PRICE_ARGS`, even though it is the grain-price spelling used by `settle_elevator`. Passing `priceCentsPerBu: 99999` to `sell_spot` does not produce a rejection: in the default run it returned `OK` at the engine quote 460c/bu, and in the enforced run it returned `DELIVERY_REQUIRED` (the price arg is silently dropped). Engine quote still wins, so no cash is minted, but the prompt's "caller-supplied prices are rejected" only holds for the listed key set.

### Quote authority

`unitPrice` is built from `marketPrice(...)` × destination standing multiplier (`destStanding.priceMultiplier`), with grade/mycotoxin settle via `settledLotPriceCents`; the caller cannot inject a price. Verified `effectivePriceCentsPerUnit: 460` in both probes.

