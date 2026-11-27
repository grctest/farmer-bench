# Stage 10 — Resale, auction and NAV

**Verdict:** Functional for the sale mechanics: both `sell_machine` and `settle_machine_auction` derive price from engine state, post cash/receivables once, remove the header from inventory and feed NAV. The opening resale basis is misstated versus the published figure.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified + committed-artifact; arithmetic from source.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `sell_machine` (`tools/registry/machinery.ts:511-632`; schema `machineId`); `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`tools/registry/machinery-auction.ts:29,115,321`; schema `machineId`, `listingId`, `reservePriceCents/reserve_price_cents`) | source-verified |
| Registration / availability | `machineryToolEntries` domain `machinery`, phase `M/A/E`; `TOOL_REGISTRY` unique; auction entries spread into registry (`machinery.ts:634-635`) | source-verified |
| Handler | `sell_machine`: machine lookup, lien guard, in-use guard, quote, settlement, entries, removal (`:517-630`); auction settle: listing status guards (`:131-147`), lien guard (`:158-173`), engine quote (`:174-198`), reserve (`:199-222`), settlement/post (`:223-...`) | source-verified |
| Engine mutation | `resaleValueAtCondition` (`machinery.ts:266-278`) via `fullConditionValueCents` (`:256-263`); `realisticResaleValueCents` (`:305-315`); `auctionRealisedGrossCents` (`:1195-1248`); `auctionHammerWithReserve` (`:1271-1288`); `auctionSettlement` (`:1300-1319`); `sellMachine` / `buyMachine` removal (`engine/equipment-acquisition.ts`) | source-verified |
| Scheduler / Night caller | sale not scheduler-driven; auction listing status checked at settle; capital-gains/receivable settlement in finance night (`finance-night.md`) | source-verified |
| Persisted state + invariants | machine removed from `state.machinery.machines`; ledger balanced (`assertLedgerBalanced`); non-negative money (`core/money.ts#assertNonNegativeInteger`); unique machine IDs (`invariants.ts:795`) | source-verified |
| Observation / alert | `get_machinery_status` publishes `saleQuoteCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAtResaleCents` (`registry/machinery.ts:291-299`); auction quote tool (`registry/quotes.ts:431`) | source-verified |
| Ledger / NAV settlement | entries cash/equipment/other_income/equipment_disposal_loss (`machinery.ts:559-606`; auction `:232-...`); NAV machinery bucket `sum(resaleValueCents)` (`scoring.ts:461-462,510,549,571`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of sell/market actions | `resaleValueAtCondition` at `registry/machinery.ts:296,622`; `auctionRealisedGrossCents` at `registry/machinery-auction.ts:180`, `registry/quotes.ts:431` | source-verified | Executed | PASS |
| Auction fees/buyer terms from source truth, not caller price | book from `fullConditionValueCents(machine)` (`machinery-auction.ts:179`); condition/hours/seed/day from state (`:180-197`); commission/transport engine constants (`machinery.ts:1107-1109,1300-1319`); reserve from listing, not hammer price | source-verified | Effective | PASS |
| Cash/receivables/NAV post once | single `applyEffects` post per sale (`machinery.ts:597-606`; auction `:232+`), machine removed via `sellMachine(cashAlreadyPosted:true)` | source-verified | Settled | PASS |
| Worn/grounded header fetches less than a maintained one | condition/hours factors (`machinery.ts:1224-1229`) and condition-scaled quote (`:266-278`) | source-verified | Effective | PASS |
| Header removed on sale; scoring counts disposal | `sellMachine` removal; NAV sums remaining fleet (`scoring.ts:461-462`); ledger gain/loss posted | source-verified | Settled | PASS |
| Sale of already-sold header | machine lookup returns `UNKNOWN_MACHINE` (`registry/machinery.ts:523-525`) / auction listing status `AUCTION_CLOSED` (`:131-137`) | source-verified | Effective | PASS |
| At condition 60 header resale = 800000¢ | catalog `resale_value_cents=800000` (`equipment.json:910`) but `scenario.ts:356-361` computes `800000*60*0.6/100 = 288000`; `fullConditionValueCents = 480000` (`:362-364`) | source-verified arithmetic | Effective | **FAIL (F-01)** |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS (with F-01 basis caveat) · Observable PASS · Settled PASS · Repeatable PASS.

## Findings
F-01 (High). See `findings-and-fixes.md`.
