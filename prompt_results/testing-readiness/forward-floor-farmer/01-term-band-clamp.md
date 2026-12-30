# Term band clamp

## Scope

`FORWARD_TERM_BANDS` must reject or clamp floors and basis outside the calibrated band.

## Relevant docs

- `lat.md/events-markets.md#Contracts and futures` — forward offer pricing and margin/delivery consequences.
- `lat.md/marketing-channels.md#Forward contracts and collections` — "`signForwardContract` clamps caller floors and basis spreads to `FORWARD_TERM_BANDS` and reports ignored arguments, so a caller cannot set an unbounded payable price."
- `lat.md/enterprise-economics.md#Options and negotiation` — calibrated band context.

## Source anchors

- `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` (line 57): `{ floorBandBps: 1000, basisMaxAbsCentsPerBu: 50 }`.
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (line 451): min-price floor clamp lines 620-630; basis clamp lines 632-637.
- `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` (line 862): resolves the buyer channel and forwards `floorPriceCentsPerUnit` / `basisCentsPerUnit`.

## Observed behaviour (seed 1)

Starting state: clock `yearIndex 0, day 1, morning`; corn spot `460` c/bu; forward offer `481` c/bu (offer = spot × 1.045 via `forwardOfferPriceCents`). Band half-width = `round(481 × 1000 / 10_000) = 48`, so floor band is `[433, 529]` c/bu.

| Call | Result | Stored engine term |
|---|---|---|
| `min_price`, floor `999999` | `OK`; `ignoredArgs: ['floorPriceCentsPerUnit','floor']` | `priceCentsPerUnit: 529`, `appliedFloorCentsPerUnit: 529` |
| `min_price`, floor `1` | `OK`; `ignoredArgs: ['floorPriceCentsPerUnit','floor']` | `priceCentsPerUnit: 433`, `appliedFloorCentsPerUnit: 433` |
| `min_price`, floor `486` | `OK`; no `ignoredArgs` | `priceCentsPerUnit: 486` |
| `min_price`, floor `529` | `OK`; no `ignoredArgs` | `priceCentsPerUnit: 529` (inclusive upper bound) |
| `min_price`, floor `530` | `OK`; floor ignored | `priceCentsPerUnit: 529` |
| `basis`, basis `9999` | `OK`; `ignoredArgs: ['basisCentsPerUnit','basis']` | `basisCentsPerUnit: 50`, `appliedBasisCentsPerUnit: 50` |
| `basis`, basis `-9999` | `OK`; basis ignored | `basisCentsPerUnit: -50` |
| `basis`, basis `12` | `OK`; no `ignoredArgs` | `basisCentsPerUnit: 12` |
| `basis`, basis `50` | `OK`; no `ignoredArgs` | `basisCentsPerUnit: 50` (inclusive) |
| `basis`, basis `51` | `OK`; basis ignored | `basisCentsPerUnit: 50` |

The stored contract never carries the forged floor or basis. There is no rejection code for an out-of-band value: the engine clamps and reports the discarded keys in `ignoredArgs`, which matches the documented contract.

## Rejection codes

- None for out-of-band values: `signForwardContract` returns `VALIDATION_ERROR` only for non-integer, non-positive, or non-finite terms (e.g. a negative floor or non-integer basis).
- Every out-of-band call here succeeded with `OK` and an `ignoredArgs` echo.

## Score effects

- Signing a `min_price` contract charges the floor fee at signing. For 100 bu at the clamped 529 c/bu, `computeNav` fell `22137700 → 22136906` (`-794` c), matching the `MIN_PRICE_FEE_BPS` cap and the cash drop.
- The clamped floor is stored on the contract but is not valued as a receivable or NAV asset before delivery.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — the calibrated band is the single clamping authority and no forged floor/basis is accepted.

