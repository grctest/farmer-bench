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

## Post-fix verification (2026-12-31)

Fresh evidence for the implemented fixes (`probes/probe-fixes.seed1.ts` /
`.out` and `tests/unit/land-auction-fixes.test.ts`).

| Command | Result |
|---|---|
| `bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-fixes.seed1.ts` | exit 0 — F-01 (`sales.landAuctions`, `bid_on_land_auction` opportunity, day-100 `auction_close` deadlines), F-02 (8,922 / 17,805 / 24,371), F-03 (`catalog_land_value`), F-04 (`AUCTION_BELOW_RESERVE`), F-05 (`BID_BELOW_CATALOG_RESERVE`), F-06 (home place absent), F-07 (day-136 close notices), F-08 (win at book 6,426,000, no land write-down), F-09 (total-cents fields), F-10 (fractional `VALIDATION_ERROR`), F-11 (landlord score 52), F-12 (liability 2,160,000), F-13 (`ignoredArgs` all three price keys), F-14 (year-1 day-215 installment 4,428,000) |
| `bun test tests/unit/land-auction-fixes.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/land-fixes-auctions-observation.test.ts` | 4 auction tests pass; 3 unrelated `get_field_status`/CRP tests fail pre-existing |
| `bun test tests/unit/tools/p0-land-integrity.test.ts` | 5 pass; 1 unrelated `sell_land` crop-stand test fails pre-existing |
| `bun test tests/unit/engine/enh-slice-16.test.ts` | 14 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-16b.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/enh-auction-nav.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/r59-agent3-land-auction.test.ts` | 2 pass / 0 fail |
| `bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts` | 9 pass; 2 unrelated calibration release-gate tests fail pre-existing |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 16 pass; 2 unrelated grain/parked-lot projections fail pre-existing |
| `bun test src/_astro/tests/r195-agent2-reserve-guide.test.tsx` | 2 pass / 0 fail |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | 15 pass / 0 fail |
| `bunx biome check tests/unit/land-auction-fixes.test.ts` | clean after `--write` |
| `bunx biome check <touched src files>` | repo baseline diagnostics only (format/organizeImports/noShadow/unused-import); no new lint errors introduced by these changes |
| `lat check` | 286 pre-existing errors repo-wide; none reference `land-water.md` or the added symbols |
| `bun run types` | environment-limited: killed after 400 s without completing (`tsc --noEmit` is a whole-repo check) |

Full 1,460-tick loop timing measured at ~0.95 s/tick (~23 min) in this
container; the annual installment evidence is the targeted `leaseRentNight`
harness (F-14).


