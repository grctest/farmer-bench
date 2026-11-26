# Stage 10 — Resale, auction and NAV

This stage asks whether resale/auction price actual persisted condition, whether fees/buyer terms come from source truth, whether cash/receivables/NAV post once, and whether a sold header leaves inventory. Evidence is `source-verified` plus `committed-artifact` for catalog values; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `get_machinery_status` are single registrations. |
| Reachable | Pass | `M/A/E`, lien guard, `MACHINE_IN_USE` guard; second sale fails `UNKNOWN_MACHINE`. |
| Executed | Pass | Auction settlement checks listing status and reserve; direct sale uses engine quote. |
| Effective | Pass | Prices derive from `fullConditionValueCents`, condition, hours, age, seeded noise; caller prices ignored. |
| Observable + recoverable | Pass | Asset-sales view publishes condition-derived quote and `enablingTool: sell_machine`; `relist` path for reserve failure. |
| Settled + durable | Pass | One balanced posting; machine removed; NAV bucket drops; `scoreFarmRun` sees disposal gain/loss. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; worn-vs-maintained spread not measured at runtime. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Condition-derived resale | `sell_machine` (`machineId`), `get_machinery_status` | machinery entries | `machineSaleQuoteCents`, `resaleValueAtCondition` | removes machine, credits proceeds | — | `machine.resaleValueCents` | `assetSales.machines` quote | one balanced post | `registry/machinery.ts:520-630`; `machinery.ts#resaleValueAtCondition:266-278`, `#withRecomputedResale:286-298` | source-verified |
| Auction truth | `list_machine_auction`, `settle_machine_auction` | `machinery-auction.ts`, one name each | `auctionRealisedGrossCents`, `auctionSettlement` | listing status → `sold`/`not_sold` | — | `machineAuctions`, machine removed on sale | `AUCTION_CLOSED`, `NEEDS_RELIST` | commission + transport | `machinery.ts:1195-1319`; `machinery-auction.ts:121-249` | source-verified |
| Worn fetches less | derived from condition | same | `conditionFactor = condition/100` | lower gross | — | condition persists | quote readout | NAV lower | `machinery.ts:1224-1247` | source-verified |
| NAV disposal | `scoreFarmRun` read-only | — | machinery bucket + capital-gain postings | — | scoring pass | ledger balanced | `navAudit` | `equipment_disposal_loss`/`other_income` | `scoring.ts:461-462`; `registry/machinery.ts:578-595` | source-verified |
| Opening basis mismatch | published 700000 vs persisted 252000 | — | opening fleet mapper | — | — | `resaleValueCents=252000` | status shows 252000 quote | NAV uses 252000 | `equipment.json:916`; `scenario.ts:42,356-364` | source-verified |

## Full trace

1. **Public tool / schema.** `sell_machine`, auction list/settle tools; generated closed schemas; `get_machinery_status` publishes quotes.
2. **Registration / availability.** Single entries in `machineryToolEntries` and `auctionToolEntries`; phase `M/A/E`; lien guard `lienSaleGuard`.
3. **Dispatcher.** Standard validation; night phase blocks mutations.
4. **Handler.** Direct sale resolves machine, checks lien/`MACHINE_IN_USE`, computes engine quote and settlement, posts and calls `sellMachine` with `cashAlreadyPosted:true` (`registry/machinery.ts:520-630`); auction settlement checks listing status, reserve, then posts (`machinery-auction.ts:121-249`).
5. **Engine mutation.** `sellMachine` filters the machine out (`equipment-acquisition.ts:47-68`); `auctionRealisedGrossCents` uses book × condition × hours × age × seeded noise; `auctionSettlement` nets 3% commission + transport.
6. **Scheduler / Night.** Scoring/terminal settlement reads persisted resale; no nightly sale scheduler.
7. **Persisted state + invariants.** Machine removal, ledger postings and NAV survive ticks; `assertStateInvariants` checks unique ids and ledger/cash equality.
8. **Observation / alert.** `observe-views.ts:846-855` publishes `resaleValueCents`-derived quotes with enabling tool.
9. **Ledger / NAV.** Balanced `cash` debit, `equipment` credit, gain/loss accounts; `scoring.ts` machinery bucket sums remaining machines.
10. **Evidence class.** Source-verified; catalog numbers committed-artifact; no runtime probe.

## Finding links

F-01 (published opening resale mismatch). See `findings-and-fixes.md`.

**Stage verdict: Functional** (with the F-01 documentation/basis caveat).
