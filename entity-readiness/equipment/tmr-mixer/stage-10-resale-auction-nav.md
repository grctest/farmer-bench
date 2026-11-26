# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional.** Direct sale, auction listing/settlement/relist and NAV inclusion are complete and guarded against double posting. Lease return is not implemented, so a leased wagon never leaves the fleet (TM-04).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Resale from real condition and hours | `resaleValueAtCondition` scales full-condition basis; `realisticResaleValueCents` adds hours/age haircut | `src/farmbench/engine/machinery.ts:266-317` | source-verified |
| Auction 3% + 15,000¢ transport | `AUCTION_COMMISSION_RATE=0.03`, `AUCTION_TRANSPORT_CENTS=15_000`; `auctionSettlement` nets both | `src/farmbench/engine/machinery.ts:1107-1115,1300-1318` | source-verified |
| 4%/yr depreciation, 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04`, `AUCTION_MIN_AGE_FACTOR=0.4` | `src/farmbench/engine/machinery.ts:1121-1128,1226-1229` | source-verified |
| ±10% noise | `AUCTION_MARKET_NOISE_PCT=0.1`, `machinery.auction` stream | `src/farmbench/engine/machinery.ts:1112,1230-1238` | source-verified |
| 7,500¢ relist | `AUCTION_RELIST_COST_CENTS=7_500`, charged by relist tool | `src/farmbench/engine/machinery.ts:1115`, `src/farmbench/tools/registry/machinery-auction.ts:321-410` | source-verified |
| NAV includes asset/receivable | `scoreFarmRun` folds `resaleValueCents`; forced-liquidation haircut 0.75/1.0 | `src/farmbench/engine/scoring.ts:461-462,658,686,869,1176-1177` | source-verified |
| Lease return removes asset/liability | No reader of `leaseExpiryYearIndex/Day`; night pass only posts rent | `src/farmbench/engine/state/land-state.ts:41-42`, `src/farmbench/tools/registry/machinery.ts:834-835`, `src/farmbench/engine/finance/obligations-night.ts:335-374` | source-verified (defect TM-04) |
| No double sale across tick/year | Auction settlement rejects `sold`/`withdrawn`/`not_sold`; direct `sell_machine` removes the machine and lien/in-use guards apply | `src/farmbench/tools/registry/machinery-auction.ts:131-147,280-295`, `src/farmbench/tools/registry/machinery.ts:526-547` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (machinery domain, `M/A/E`) accept `machineId`/`listingId`, optional `reservePriceCents`, `saleDay`, new reserve; keys are in their fallback sets (`src/farmbench/tools/input-schema-fallbacks.json`).
- **Registration / availability predicate.** All four appear once in `machineryToolEntries`/`auctionToolEntries` (`src/farmbench/tools/registry/machinery.ts:634`) with unique names asserted (`src/farmbench/tools/registry.ts:431-441`).
- **Handler.** Direct sale resolves engine quote, applies `auctionSettlement`, checks lien and in-use, posts balanced cash/equipment/gain/loss entries, and calls `sellMachine` with `cashAlreadyPosted` (`src/farmbench/tools/registry/machinery.ts:517-630`). Auction settlement draws condition/hours/age/noise, enforces reserve, posts and removes the machine (`src/farmbench/tools/registry/machinery-auction.ts:121-315`).
- **Engine mutation.** `sellMachine` filters the machine out of `state.machinery.machines` (`src/farmbench/engine/equipment-acquisition.ts:47-68`); auction settlement stamps listing `status` and removes the asset (`machinery-auction.ts:280-295`).
- **Scheduler / Night caller.** No night system settles a machine sale automatically; all disposal is tool-driven. `machineryLeaseNight` is the only lease-related night pass (`src/farmbench/engine/finance/obligations-night.ts:335-374`).
- **Persisted state + invariants.** `machineAuctions` listing rows and machine records are validated by the hub (`src/farmbench/engine/state/invariants.ts:795-799,842`); money is safe-integer (`invariants.ts:896-904`).
- **Observation / alert.** `get_machinery_status` publishes `saleQuoteCents`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `conditionAtResaleCents` (`src/farmbench/tools/registry/machinery.ts:291-299`); `get_land_auctions`/quote tools expose listings.
- **Ledger / NAV settlement.** Sale posts `cash` debit, `equipment` credit, and `other_income`/`equipment_disposal_loss` balancing entries (`src/farmbench/tools/registry/machinery.ts:559-606`); scoring adds machinery resale once (`src/farmbench/engine/scoring.ts:461-462`).
- **Exact symbols / evidence class.** All **source-verified**; realised auction price on a fixed seed is **not re-probed**.
