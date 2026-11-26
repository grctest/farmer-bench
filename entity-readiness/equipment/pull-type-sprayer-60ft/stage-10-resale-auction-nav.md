# Stage 10 — Resale, auction and NAV

**Stage verdict:** Partially functional. `resaleValueAtCondition` prices from a stable full-condition basis, `sell_machine` applies the engine quote with 3% commission + 15,000¢ transport, the auction path implements 4%/yr depreciation with 0.4 floor, ±10% noise and 7,500¢ relist, and `scoreFarmRun` counts machinery plus receivables. But the starting-fleet 800,000¢ anchor is reduced by a 0.6 factor, and machine lease expiry is not persisted or consumed, so a leased sprayer is never removed at term end.

**Evidence class:** source-verified; committed-artifact only for the published reference NAV (not proof of today's behavior).

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 10.1 | Catalog starting resale anchor 800,000¢ at condition 60 | source-verified | `equipment.json:925-929` | Exposed | Pass |
| 10.2 | Effective carried basis scaled by `STARTING_FLEET_VALUE_FACTOR = 0.6` → full 480,000¢ / resale 288,000¢ | source-verified | `scenario.ts:42,356-364` | Settled | **Fail** — SPS-60-05 |
| 10.3 | `resaleValueAtCondition` from stable full-condition basis, condition-bounded | source-verified | `machinery.ts#resaleValueAtCondition:266-278`, `#fullConditionValueCents:256-263` | Effective | Pass |
| 10.4 | `sell_machine` uses machine quote, 3% commission + 15,000¢ transport, single ledger posting | source-verified | `registry/machinery.ts:550-630`; `machinery.ts#auctionSettlement:1302-1312`, `#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109` | Settled | Pass |
| 10.5 | Auction: 4%/yr depreciation, 0.4 floor, ±10% noise, seeded stream, reserve, 7,500¢ relist | source-verified | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`, `#auctionRealisedGrossCents:1195-1248`; `registry/machinery-auction.ts:321-421` | Effective | Pass |
| 10.6 | Sale blocked by lien or in-use work order with specific codes | source-verified | `registry/machinery.ts:526-547` | Reachable | Pass |
| 10.7 | `scoreFarmRun` counts machinery resale and receivables | source-verified | `scoring.ts:461-488,538-601` | Settled | Pass |
| 10.8 | No double sale across tick/year | source-verified | `sellMachine` filters by machineId (`equipment-acquisition.ts:47-68`); auction listing status machine (`machinery-auction.ts:57,409`) | Settled | Pass |
| 10.9 | Lease expiry removes the machine | source-verified | `leaseExpiryYearIndex/Day` declared `state/land-state.ts:41-42` but only echoed in result data (`registry/machinery.ts:834-835`); no consumer found | Effective | **Fail** — SPS-60-08 |
| 10.10 | Published reference NAV/profit is dated committed evidence | committed-artifact | `docs/reference/scripted-year-baseline.json`, `README.md:3-7`, `CHANGELOG.md:5` | n/a | Pass as artifact; **not** source-verified as current behavior |

## Full end-to-end trace

**Public tool/action + exact schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`registry/machinery-auction.ts`), `lease_machine`; read `get_machinery_status`. Schemas generated with aliases.

**Registration / availability predicate.** `auctionToolEntries` spread into `machineryToolEntries` (`registry/machinery.ts:634`); uniqueness guard; phase `M/A/E`; no state gate beyond lien/in-use checks in the handler.

**Handler.** `sell_machine.invoke` checks lien (`lienSaleGuard`) and `boundMachineIds`, computes `machineSaleQuoteCents` then `auctionSettlement`, builds gain/loss entries and posts once (`registry/machinery.ts:517-631`). Auction tools list/settle/relist with seeded realised gross and reserve (`registry/machinery-auction.ts`).

**Engine mutation.** `sellMachine` removes the machine from `state.machinery.machines` and credits proceeds when cash was not pre-posted (`equipment-acquisition.ts:47-68`); `withRecomputedResale` keeps resale consistent on condition writes.

**Scheduler/Night caller.** No Night sale mutation; `machineryLeaseNight` settles `lease_payment` scheduled items from `finance/obligations-night.ts` (`lat.md/finance-night.md:23`) but has no machine-removal step.

**Persisted state + invariants.** `machineId` uniqueness enforced (`invariants.ts:795`); resale/purchaseCost safe integer (`invariants.ts:896-902`); auction listing status persisted; lease expiry fields declared but never written (`land-state.ts:41-42`).

**Observation/alert.** `get_machinery_status` exposes resale-derived fields; `NEEDS_RELIST` and `not_sold` codes with reason (`machinery-auction.ts:141-144`).

**Ledger/NAV settlement.** Sale posts cash/equipment/gain/loss once (`registry/machinery.ts:559-610`); auction commission/transport/relist posted through `applyEffects` (`machinery-auction.ts:391-421`); NAV machinery bucket sums `resaleValueCents`, receivables folded separately (`scoring.ts:461-488`), with forced-liquidation haircut 0.75 on machinery (`scoring.ts:658`).

**Exact source symbols.** `engine/machinery.ts#resaleValueAtCondition:266`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1302`, `#AUCTION_* constants:1107-1123`; `tools/registry/machinery.ts#sell_machine:511`; `tools/registry/machinery-auction.ts:321`; `engine/scoring.ts:461,658`; `engine/scenario.ts:42`.

## Findings raised here
- **SPS-60-05 (High)**, **SPS-60-08 (Medium)**.
