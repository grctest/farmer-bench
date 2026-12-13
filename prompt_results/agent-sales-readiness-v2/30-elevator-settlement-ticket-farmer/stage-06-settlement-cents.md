# Stage 6 - Settlement cents

**Question:** does `elevatorSettlementCents` match the ticket total posted to cash or receivables?

## What works (source-verified)

- The live `settle_elevator` handler does **not** call `elevatorSettlementCents`. It builds the ticket and then reconciles the ticket net against the cash delta in the ledger (`src/farmbench/tools/registry/logistics.ts:1982-2007`). On a variance it fails closed with `SETTLEMENT_RECONCILIATION_FAILED` and the unchanged state.
- Cash is posted by `sellSpotLot` (`src/farmbench/engine/markets.ts:940-1137`), plus separate balanced entries for cracked/inspection dockage and queue idle cost (`logistics.ts:1921-1966`). The replay key is state-derived (`elevatorSettlementTicketId`, `src/farmbench/engine/elevator.ts:1221-1241`) and the receipt is persisted once (`persistElevatorSettlement`, `elevator.ts:1243-1261`; `logistics.ts:1443-1473`, `:2008-2015`).
- `elevatorSettlementCents` with a `SettlementTicketInput` delegates to `buildSettlementTicket(...).netCents` (`elevator.ts:295-310`), so that overload agrees with the ticket by construction.

## What is broken or missing for an agent

1. **The numeric overload is a different calculator (F30-13).** `elevatorSettlementCents(quantity, price, discount, drying)` returns `max(0, qty × price − discount − drying)` (`elevator.ts:304-309`). It has no shrink, handling, freight, queue, certification or reputation inputs, so it cannot match a real ticket whenever those lines exist. `src/farmbench/validity/authority-map.ts:37-44` records it as `advisory-no-caller`; a reference scan confirms no call outside the public barrels.
2. **The no-lot settle path is a third formula (F30-13).** `settle_elevator` without a lot returns `PREVIEW_ONLY` with `quantity × price − discount − drying` **without** the `max(0, ...)` clamp (`logistics.ts:1424-1439`), so it can report a negative settlement that `elevatorSettlementCents` would clamp.
3. **Reputation is applied twice on the payable path (F30-03).** `settledLotPriceCents` receives `counterpartyScore: buyerScore` and multiplies by `reputationPriceMultiplier` (`src/farmbench/engine/market-sale-paths.ts:614-628`, `:703`; passed at `logistics.ts:1785`). The handler then calls `applyReputationTermsToSettlement` with the same score, multiplying again by `reputationTermsMultiplier` (`logistics.ts:1808-1811`; `elevator.ts:1312-1323`; `reputation.ts:109-117`). At score 60 that is `1.01 × 1.02`, not one adjustment. `lat.md/finance.md` line 83 says reputation is applied once per ticket. Other outlets such as `sell_spot` apply `settledLotPriceCents` once and stop (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:626-779`).
4. **Queue idle cost cannot post on a successful settlement (F30-09).** `elevatorQueueThroughput` returns a positive wait only when `queuedBu > unloadingRate × operatingHours` (`elevator.ts:579-616`, defaults 500 bu/h × 10 h = 5,000 bu). In exactly that case `acceptedOfferedBu` is 0, so `deferredOfferedBu > 0` and `settle_elevator` returns `DELIVERY_DEFERRED` before posting anything (`logistics.ts:1618-1632`). The `queue_idle` ticket line (`logistics.ts:1980`) and the cash posting (`:1946-1966`) are therefore unreachable; `get_elevator_matrix` can still display a non-zero idle cost (`logistics.ts:876-889`).
5. **A `sample`-grade lot reconciles only at neutral standing (F30-02).** See [stage-05-ticket-build.md](stage-05-ticket-build.md). This is the one place where the advertised ticket total and posted cash genuinely diverge, and the fail-closed guard turns it into a permanent refusal for that lot until standing returns to exactly 50.

## How to fix

- Deprecate or remove the numeric overload; if it must stay, return `{ legacyCalculator: true, cents }` and have the no-lot preview call the same function.
- Remove the second reputation stage: either pass no `counterpartyScore` into `settledLotPriceCents` and keep `applyReputationTermsToSettlement`, or drop the latter. One multiplier, documented once.
- Charge (or delete) queue idle: if waiting is meant to cost money, post it for the waiting hours even when the load is deferred; if not, remove the line and the posting and make `get_elevator_matrix` show zero for consistency.
- Fix the `sample` override (F30-02) so ticket and cash use one price.

## Evidence

- Source symbols: `elevatorSettlementCents`, `settlementCashReconciliation`, `applyReputationTermsToSettlement`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `elevatorQueueThroughput`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1411`) -> `sellSpotLot` (`:1904`) -> ledger post (`markets.ts:1054-1092`) -> reconciliation (`logistics.ts:1988-2007`) -> receipt (`:2008-2015`).
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` records the `grade_moisture_settlement` mechanic scenario (seed 1) as `settle_elevator` `OK`, `targetAccount: cash`, `targetValueFlowCents: 43691`, `ledgerBalanced: true` - a synthetic elevator lot, not the haul loop. It was not re-run.
