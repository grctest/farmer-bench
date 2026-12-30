# Blacklist before quote

## Scope

A blacklisted buyer must be refused before `reputationPriceMultiplier` or any quote is computed.

## Design intent

- [doc] `lat.md/community-welfare.md#Counterparty reputation`: reputation is bounded (0..100), banded by `reputationBand`, with a `blacklisted` band below 15; counterparty standing adjusts prices and terms.
- [doc] `lat.md/livestock-systems.md#Movement, processing, and reportables`: "Every live-animal and livestock-product outlet funnels through the authoritative gate ..." with stable refusal codes and an enabling tool.
- [source-verified] `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (line 144) blends reputation, delivery standing, the persisted `blacklistedBuyers` list and the `blacklisted` score band into one `BuyerStanding`.
- [source-verified] `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (line 208) returns `{ code: 'BUYER_SUSPENDED', enablingTool }` when `standing.blacklisted` is true.
- [source-verified] `src/farmbench/tools/tool-codes.ts` registers `BUYER_SUSPENDED` in the canonical union (`line 503`, domain-rejection set at `line 5870` in `observe-alerts.ts`), so it maps to status `rejected`, not `HARNESS_ERROR`.

## Outlet matrix (seed 1)

"Blacklist applied" was set in the probe state as either `marketSalePaths.blacklistedBuyers = [<buyer>]` (list blacklist, cause `list`) or `reputation.counterparties[<buyer>].score = 0` (band blacklist, cause `band`).

| Outlet | Buyer key | List blacklist | Band blacklist | Refusal before quote? | Evidence |
|---|---|---|---|---|---|
| `sell_spot` (elevator) | `elevator` | `BUYER_SUSPENDED` | `BUYER_SUSPENDED` | yes (elevator pre-check at line 198 before `marketPrice`) | `runtime-probed` |
| `sell_direct` | channel id | `BUYER_SUSPENDED` at line 523 | same | yes, before channel pricing | `source-verified` |
| `send_to_processing` | `processor` / `processor:<id>` | `BUYER_SUSPENDED` | `BUYER_SUSPENDED` | refusal precedes head validation; `getBuyerStanding` is evaluated one line earlier | `runtime-probed` |
| `sell_product` (livestock products, incl. `channel: processor`) | `processor` (pickup) / `livestock_buyer` | **sold — `OK`** | **sold — `OK`** | **NO — no `buyerStandingBlock` call** | `runtime-probed` |
| `manage_livestock action=sell` | `livestock_buyer` | **sold — `OK`** | **sold — `OK`** | **NO — standing read only feeds commission band** | `runtime-probed` |
| `cull_livestock` | none (`livestock_buyer` not read) | **sold — `OK`** | **sold — `OK`** | **NO — no standing read at all** | `runtime-probed` |
| `get_spot_quote` | requested `buyerId` / `elevator` | **returns a quote — `OK`** | **returns a quote — `OK`** | **NO — no `buyerStandingBlock`; `spotQuoteForLot` uses raw reputation** | `runtime-probed` |

## Observed refusal payloads

- [runtime-probed] `sell_spot` with `blacklistedBuyers: ['elevator']`: `{ ok: false, status: 'rejected', code: 'BUYER_SUSPENDED', data: { crop: 'corn', buyer: 'elevator', enablingTool: 'appeal_contract_default' } }`; state hash unchanged; `assertStateInvariants` clean.
- [runtime-probed] `sell_spot` with `elevator` score 0 (band): same code, `enablingTool: 'get_market_standing'`.
- [runtime-probed] `send_to_processing` with `blacklistedBuyers: ['processor']`: `BUYER_SUSPENDED`, `enablingTool: 'appeal_contract_default'`, state hash unchanged.
- [runtime-probed] `send_to_processing` with `processor` score 0: `BUYER_SUSPENDED`, `enablingTool: 'get_market_standing'`.
- No refusal payload contained a price or quote field.

## Observed blacklisted sales (findings)

- [runtime-probed] `sell_product` `{ product: 'eggs', quantity: 12 }` with `blacklistedBuyers: ['processor']` and a traceable egg lot (`origin.herdId: 'H-001'`): `ok: true`, `code: 'OK'`, `revenueCents: 331`, `netRevenueCents: 330`, state changed, invariants clean. The `channel: 'processor', pickupDay: 5` variant also returned `OK`.
- [runtime-probed] Same `sell_product` call with `processor` score 0: `OK`, `revenueCents: 331`.
- [runtime-probed] `manage_livestock action=sell` `{ herdId: 'H-001', head: 1 }` with `blacklistedBuyers: ['livestock_buyer']`: `ok: true`, `code: 'OK'`, `priceCentsPerHead: 124`, `netRevenueCents: 118`, herd 60 → 59 and value 48000 → 47200. With `livestock_buyer` score 0: `OK`, `revenueCents: 124`.
- [runtime-probed] `cull_livestock` `{ herdId: 'H-001', headCount: 1 }` in the same `livestock_buyer`-blacklisted state: `OK`, `payoutCents: 116`, `remainingHead: 58`.
- [runtime-probed] `get_spot_quote` `{ lotId: 'L-CORN-PROBE' }` with `blacklistedBuyers: ['elevator']`: `ok: true`, `code: 'OK'`, `priceCentsPerUnit: 450`, `buyerId: 'elevator'`, while `buyerStandingBlock(state, 'elevator')` returns `BUYER_SUSPENDED`. The same happens when the buyer is named explicitly via `buyerId: 'elevator'`.

## Ordering nuance (minor)

- [source-verified] `sell_spot` computes the base `quote = marketPrice(...)` (`markets-tool-sell-spot.ts` around line 268) and, for a ranked destination, calls `getBuyerStanding(state, deliveryDest)` (line 320) *before* `buyerStandingBlock(state, deliveryDest)` (line 321).
- [source-verified] `send_to_processing` calls `getBuyerStanding(state, processorStandingKey)` (line 1890) before `buyerStandingBlock` (line 1891).
- [source-verified] `getBuyerStanding` itself always computes `priceMultiplier` via `reputationPriceMultiplier(score)` (line 189), even when the result is blacklisted.
- [runtime-probed] In all above cases the refusal payload contains no price/quote, so no value leaks; the refusal is not literally "before pricing" but is before any quoted or settled value is returned.

## Score effects

- Refusals (`SELL_SPOT`, `SEND_TO_PROCESSING`): state hash unchanged, no cash/ledger/NAV change, only the typed `BUYER_SUSPENDED` rejection. [runtime-probed]
- Unblocked blacklisted sales (findings): cash increased by the settled net revenue (eggs 330; layer 118) while the buyer's blacklisted standing was unchanged. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL** — a blacklisted buyer is refused on `sell_spot` / `sell_direct` / `send_to_processing`, but accepted on `sell_product`, `manage_livestock action=sell` and `cull_livestock`, and is still quoted by `get_spot_quote`.
- See [findings-and-fixes.md](findings-and-fixes.md) for exact per-symbol fixes.
