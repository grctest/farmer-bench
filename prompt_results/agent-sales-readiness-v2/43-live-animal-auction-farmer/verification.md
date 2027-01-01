# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed
(`--seed 1`) dispatcher probes through `createRun` + `createSession` + `invokeTool`.

## Evidence classes

- `runtime-probed` — seed-1 dispatcher runs recorded in [07-probe.md](07-probe.md).
- `source-verified` — read from the current tree at the line numbers below.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-processing.ts#auctionSale` | yes | yes | yes | `registry-livestock-depth.ts:425` |
| `src/farmbench/engine/livestock-processing.ts#auctionBidsFromPrice` | yes | yes | yes | `quotes.ts:630` (`get_auction_quote`, read-only) |
| `src/farmbench/engine/livestock-processing.ts#AUCTION_BASE_COMMISSION_BPS` | yes | yes | yes | `auctionFeeSchedule` (`:589`) → live auction |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#AUCTION_RESERVE_FRACTION` | yes | yes | **no** (module-private) | `registry-livestock-depth.ts:422` |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | `registry-livestock.ts:422` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | runner/prompt |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | `tools/registry.ts:449` |

## Additional symbols traced

| Symbol | Location | Live caller |
|---|---|---|
| `auctionBidsForState` | `engine/livestock-processing.ts:1233` | `registry-livestock-depth.ts:416` |
| `auctionBidsAtSpread` | `engine/livestock-processing.ts:1196` | `auctionBidsFromPrice`, `auctionBidsForState` |
| `auctionSpreadFractionForState` | `engine/livestock-processing.ts:506` | `auctionBidsForState` |
| `auctionFeeSchedule` | `engine/livestock-processing.ts:581` | `registry-livestock-depth.ts:389`, `registry-livestock.ts:2866`, `quotes.ts:643` |
| `cullSettlementCents` | `engine/livestock-processing.ts:630` | `auctionSale` (`:788`) |
| `auctionBookValueCentsPerHead` | `registry-livestock-depth.ts:142` (private helper) | same file `:343`, `:775` |
| `MANAGE_LIVESTOCK_ACTIONS` | `registry-livestock.ts:3660` | **no consumer in `src/`** (one unit test import) |
| `livestockSaleBookValueEntries` | `engine/livestock-value.ts:369` | `registry-livestock-depth.ts:456` |

## Fixed-seed probe results (`seed: '1'`)

| Probe | Result |
|---|---|
| Orientation (`buildObservation`, `get_profit_levers`, tool description) | no `auction` anywhere |
| `get_auction_quote` (layer, head 1) | reference 120¢, bids `[115,120,125]`, `enablingTool: 'cull_livestock'` |
| `manage_livestock action=auction` (head 1) | `OK`, sold, gross 538¢, commission 11¢, shrink 13¢, yardage 150¢, net 353¢ |
| cash / NAV delta | +353¢ / +233¢ |
| ledger posting | balanced: cash 353 + losses 447 = livestock 800 |
| forced reserve `999999999` | still sold (ignoredArgs), cash +355¢ |
| direct `auctionSale` below reserve | `sold:false`, `RESERVE_NOT_MET`, all money 0 |
| full-herd sale (`headCount: 60`) | herd removed, no movement record, no notice |
| buyer standing after sale | `null` (unchanged) |
| 365-day tick | **blocked by runtime cost** (~1.9 s/tick; stopped at timeout) |

## lat.md references

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/events-markets.md` | yes | no auction content; auction lives in livestock docs |
| `lat.md/marketing-channels.md` | yes | no live-animal auction path |
| `lat.md/livestock.md` | yes | auction/cull share spread, commission, yardage |
| `lat.md/livestock-systems.md` | yes | `AUCTION_BASE_COMMISSION_BPS` 200, yardage 150 |
| `lat.md/tool-plumbing.md` | yes | `AUCTION_RESERVE_FRACTION` referenced (private symbol) |
| `lat.md/tool-catalog.md` | yes | machinery/land auction tooling only |

## Summary

- Anchors checked: 7 (all present); 1 unexported (`AUCTION_RESERVE_FRACTION`).
- Zero-caller symbols: 1 (`MANAGE_LIVESTOCK_ACTIONS`, plus the `AUCTION_UNSOLD` branch is
  unreachable in play).
- Runtime probes: 5 executed, 1 blocked (365-day tick).
- Overall: **FAIL (partially functional)** — see [README.md](README.md).

## Post-implementation verification (2026-12-31)

Commands run against the current tree after implementing the fixes:

| Command | Result |
|---|---|
| `bun test tests/unit/sales-readiness-live-auction-farmer.test.ts` | **PASS** — 5 tests (schema/observation exposure, premium-reserve unsold loss + once-key, quote parity, buyer standing + `AUCTION_SOLD` notice on full-herd sale, proceeds survive a phase tick) |
| `bun test tests/unit/engine/livestock-market-depth.test.ts` | **PASS** — 9 tests |
| `bun test tests/unit/engine/livestock-depth-e.test.ts` | **PASS** — 19 tests |
| `bun test tests/unit/engine/p0-livestock-integrity.test.ts` | 9 pass / 1 fail — the auction test passes (expected spread updated `0.136` → `0.12`); the remaining failure is the unrelated pre-existing `milk cold chain` test |
| `bun test tests/unit/tools/w1b-livestock-tool-fixes.test.ts` | 9 pass / 2 fail — the auction test passes; the 2 failures are unrelated pre-existing `rationId` schema-alias and dairy parlor tests from parallel work |
| `bunx biome check <13 touched files>` | **PASS** — 0 errors (warnings only) |
| `lat check` | no error for the edited `lat.md/tool-plumbing.md` section; 275 unrelated pre-existing errors remain in the tree |
| `bun /tmp/probe-auction2.ts` (seed 1) | Observation contains auction; quote `reference=506, bids=[504,535,512], reserve=430, enablingTool=manage_livestock`; premium reserve returns `OK sold:false` with `-500¢` cash delta once; same-day retry `0¢`; sold path writes `livestock_buyer` standing 50→51 and `AUCTION_SOLD` notice |
| `bun /tmp/probe-full.ts` (seed 1) | 60-head auction: balanced ledger `POST-000002`, `AUCTION_SOLD` notice, herd removed |
| `bun /tmp/probe-tick.ts` (seed 1) | 4 phase ticks in 13,862 ms (~3.5 s/phase; 1,460 phases ≈ 1.4 h) — full-year sweep remains environment-limited (F-08) |

### Changed symbols

- `src/farmbench/engine/livestock-processing.ts`: `AUCTION_RESERVE_FRACTION`,
  `AUCTION_PREMIUM_RESERVE_FRACTION`, `AUCTION_SHRINK_PCT`,
  `AUCTION_FAILED_SALE_FEE_CENTS`, `AuctionReserveBasis`,
  `auctionBookValueCentsPerHead`, `auctionLotPricing`,
  `auctionSpreadFractionForState`.
- `src/farmbench/tools/livestock/registry-livestock-depth.ts`: `manageLivestockDepth`
  auction branch (reserveBasis, unsold settlement, notice, herd outcome, buyer standing).
- `src/farmbench/tools/registry/quotes.ts`: `get_auction_quote` livestock branch.
- `src/farmbench/tools/registry.ts`: `fallbackInputSchema` `manage_livestock` action enum.
- `src/farmbench/tools/input-schema-fallbacks.ts`: `V6_MANAGE_LIVESTOCK_ACTION_KEYS`
  (`reserveBasis`), `AUDITED_TOOL_ARG_KEYS.manage_livestock`.
- `src/farmbench/engine/profit-opportunities.ts`: `auction` lever.
- `src/farmbench/tools/registry/market-rhythm.ts`: auction outlet.
- `src/farmbench/tools/registry/foundation.ts`: `get_herd_status` auction block.
- `src/farmbench/engine/state/herd-state.ts`, `src/farmbench/engine/state/types.ts`:
  `HerdAuctionOutcome`, `lastAuctionOutcome`.
- `lat.md/tool-plumbing.md`, `tests/unit/engine/p0-livestock-integrity.test.ts`, new
  `tests/unit/sales-readiness-live-auction-farmer.test.ts`.
