# Forward-contract path: min_price

## Path covered

- Tool: `sign_marketing_contract { type: 'min_price' }` — `src/farmbench/tools/registry/markets.ts` (line 862), delegating to `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts`, line 451).
- Settlement: `settleDueForwardContracts` → `effectiveBasePrice = max(contract.priceCentsPerUnit, deliverySpot)`.
- Inputs: `floorPriceCentsPerUnit` / `floor`; other types' `basisCentsPerUnit` is unused and echoed.

## Relevant docs

- `lat.md/events-markets.md#Contracts and futures`
- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/enterprise-economics.md#Options and negotiation`

## Observed behaviour (seed 1)

| Input | Result | Stored term |
|---|---|---|
| `floorPriceCentsPerUnit: 999999`, `qty: 100` | `OK`; `ignoredArgs: ['floorPriceCentsPerUnit','floor']` | `priceCentsPerUnit: 529`, `appliedFloorCentsPerUnit: 529`, `minPriceFeeBps: 150` |
| `floorPriceCentsPerUnit: 1` | `OK`; floor ignored | `priceCentsPerUnit: 433` (band low) |
| `floorPriceCentsPerUnit: 486` | `OK`; no ignored | `priceCentsPerUnit: 486` |
| `floorPriceCentsPerUnit: 529` / `530` | `OK` / `OK` | `529` / `529` + ignored (inclusive upper bound) |
| delivery of 10 bu at day 5 morning | `settled` | `settlementCents: 5290` (`529`/bu) |

- On delivery the contract pays `max(529, deliverySpot)`; the forged `999999` never enters the contract, the settlement, or the ledger.
- The min-price signing fee is charged: `100 bu` at `529` → NAV `-794` c (`MIN_PRICE_FEE_BPS = 150` cap).

## Rejection codes

- Far-out-of-band floors are **clamped, not rejected**, and the discarded key is echoed in `ignoredArgs` (documented behaviour).
- `VALIDATION_ERROR` is only for non-safe-integer or `<= 0` floors.
- A min-price contract with `basisCentsPerUnit` present on the call gets `ignoredArgs: ['basisCentsPerUnit','basis']`.

## Score effects

- Signing fee: `-794` c NAV for 100 bu at 529 (equals the cash drop).
- Delivered contract: `+5290` c cash for 10 bu, matching the clamped engine term.
- No receivable is created (min-price is paid at delivery, not deferred).

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — floor is bounded to ±10% of the forward offer and the settlement reflects the clamped term.
