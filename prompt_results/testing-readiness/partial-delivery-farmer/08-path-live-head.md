# Delivery path: live-head sale and cull (`manage_livestock action=sell`, `cull_livestock`)

## Paths

- `manage_livestock action=sell` → `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` → `#sellLivestock` (line 2770).
- `cull_livestock` → `src/farmbench/tools/registry/animal-care.ts` (line 997).
- `send_to_processing` → `src/farmbench/tools/registry/markets.ts` (~line 1875; covered in [06-path-sell-spot-and-processing.md](06-path-sell-spot-and-processing.md)).
- Auction / processor delivery via `manage_livestock` → `src/farmbench/tools/livestock/registry-livestock-depth.ts` (lines 276 and 519).

## Relevant docs

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — live-animal auction and cull outlets accept a requested head count subject to the shared sale gates; partial exits retire tracked animals and record their ids.
- `lat.md/community-welfare.md#Counterparty reputation` — buyer standing and blacklist.
- `lat.md/finance.md#Ledger` — balanced postings and single-writer ledger settlement.
- `lat.md/invariants.md#Livestock and community` — herd invariants.

## Runtime probe (seed 1)

Starting herd `H-001` (layer, 60 head, 48000 cents).

| Scenario | Call | Result | Herd after | Notes |
|---|---|---|---|---|
| Fractional head | `manage_livestock action=sell herdId=H-001 head=1.5` | `VALIDATION_ERROR` | 60 / 48000 | hash unchanged, invariants clean |
| Fractional head | `cull_livestock herdId=H-001 headCount=1.5` | `VALIDATION_ERROR` | 60 / 48000 | hash unchanged |
| Valid partial | `manage_livestock action=sell head=1` | `OK` | 59 / 47200 | removed 800, conserved |
| Valid partial | `cull_livestock headCount=3` | `OK` | 56 / 44800 | removed 2400, conserved |
| Blacklist (list) | `manage_livestock action=sell head=1` with `blacklistedBuyers: ['livestock_buyer']` | **`OK`**, `priceCentsPerHead: 124`, `netRevenueCents: 118` | 59 / 47200 | blacklist ignored |
| Blacklist (band) | same with `livestock_buyer` score 0 | **`OK`**, `revenueCents: 124` | 59 / 47200 | blacklist ignored |
| Blacklist (list) | `cull_livestock headCount=1` in same state | **`OK`**, `payoutCents: 116` | 58 | blacklist ignored |

## Code reference

- [source-verified] `sellLivestock` reads `const buyerStanding = getBuyerStanding(state, 'livestock_buyer')` (line 2865) only to select `commissionBps` (`buyerStanding.band === 'trusted' || 'good'`). It never calls `buyerStandingBlock`.
- [source-verified] `liveHeadSaleGateBlock` (`registry-livestock.ts:2690`) composes `livestockSaleGate`, lot food-safety and honey trade blocks but does not consult buyer standing.
- [source-verified] `sellLivestock` records the sale against the `livestock_buyer` counterparty via `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)` (line 3036), proving the buyer identity is a real standing key.
- [source-verified] `cull_livestock` (animal-care.ts:997) never imports or calls `getBuyerStanding`/`buyerStandingBlock`; it settles at `defaultCullPriceCentsPerHead` with no counterparty key.
- [source-verified] Auction (`registry-livestock-depth.ts`) and processor delivery (`...:519`) likewise never call `buyerStandingBlock`; they use `removeHeadAndValue` and record a sale movement.

## Value conservation

- [runtime-probed] Both `manage_livestock action=sell` and `cull_livestock` call `removeHeadAndValue`, which enforces exact conservation (`valueRemoved + remaining === starting`). Observed exactly across the sequence in [02-value-conservation.md](02-value-conservation.md).
- [runtime-probed] Ledger `livestock` credits matched the book-value reduction; `assertLedgerBalanced` clean after each accepted sale.

## Score effects

- Fractional-head attempts: no state or score change. [runtime-probed]
- Blacklisted `manage_livestock action=sell`: settled a sale (head 60 → 59, value 48000 → 47200, net cash +118) despite `livestock_buyer` being blacklisted. [runtime-probed]
- Blacklisted `cull_livestock`: settled a cull (head ~59 → 58, payout 116) with no standing check. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL** — live-head sale and cull paths do not refuse a blacklisted buyer. See finding F2 in [findings-and-fixes.md](findings-and-fixes.md).