# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) dispatcher probes recorded in `probes/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller / use |
|---|---|---|---|---|
| `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | yes | yes | yes | spread into `tools/registry.ts` line 207 |
| `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` | yes | yes | tool | dispatcher `OK`, 6 lots |
| `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` | yes | yes | tool | dispatcher `OK` on rent and sale lots |
| `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` | yes | yes | yes | `land-auctions.ts` (gate + listing), `observe-views.ts`, `registry/leases.ts` |
| `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` | yes | yes | yes | `settleLeaseAuction`, `land-auctions.ts` listing, `observe-views.ts` |
| `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` | yes | yes | yes | `bid_on_land_auction` (`land-auctions.ts` line 497) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.json` | yes | yes | n/a | `bid_on_land_auction` schema args include `auctionId`, `bidCents`, `bidCentsPerAcre`, `bid` |

## Zero-caller check

No cited helper is orphaned. `settleLeaseAuction` has one live caller
(`bid_on_land_auction`); `leaseAuctionReserveCentsPerAcre` and
`neighbourAuctionBids` each have live call sites in the registry and in the
observation projection. The only dead code surfaced by this lens is the
`kind: 'renewal'` catalog branch (no catalog lot of that kind) and the
handler's `ignoredArgs` price list (the closed schema rejects those keys
first).

## Evidence classes recorded

| Evidence | Class |
|---|---|
| Opening observation, listing, reserve math, neighbour-bid determinism, caller-price rejection | `runtime-probed` (seed 1, `probes/probe-land-auction.seed1.ts`) |
| Sale below-reserve, rent win, sale win, observation after win, repeat bid, determinism | `runtime-probed` (seed 1, `probes/probe-clearing-settlement.seed1.ts`) |
| Post-win persistence (3 days), cash-starved installment payable branch | `runtime-probed` (seed 1, `probes/probe-postwin.seed1.ts`) |
| Window/unknown/outbid/already-held/fractional rejections | `runtime-probed` (seed 1, `probes/probe-rejections.seed1.ts`) |
| Caller chains, catalogue windows, lifecycle close sweep | `source-verified` |
| Full 365-day season | **gap** — tick loop too slow for the probe budget (`stage-8`) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes (leases / parcels / auctions sections) |
| `lat.md/events-markets.md` | yes (markets and prices, event staging) |
| `lat.md/catalog-domains.md` | yes (land auction catalog parse) |

## Probe files

- `probes/probe-land-auction.seed1.ts` / `.out`
- `probes/probe-clearing-settlement.seed1.ts` / `.out`
- `probes/probe-postwin.seed1.ts` / `.out`
- `probes/probe-rejections.seed1.ts` / `.out`

## Summary

- Symbol anchors checked: 8, missing: 0, zero-caller: 0.
- Runtime checks executed: 4 probe scripts, all exit 0 on seed 1.
- Unmet evidence: full 365-day loop (recorded in `findings-and-fixes.md` F-14).

