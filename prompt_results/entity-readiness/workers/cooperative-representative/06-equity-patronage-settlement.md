# Stage 6 — Payroll analogue: equity, patronage and settlement

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify `coopEquityValueCents` is computed from persisted equity and included in NAV and `scoreFarmRun`; patronage distributed at `PATRONAGE_CASH_PCT` through `postLedgerEntry`; equity cannot be minted twice; patronage matches delivered volume; cash and receivables settle once.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure), runtime not probed | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_coop_equity` (order 36, `phase: '*'`, read schema; caller `equityCents`/`haircutPct` ignored); `join_coop`, `leave_coop`, `coop_capital_call`, `pay_coop_call`, `record_coop_failure`, `deliver_to_coop`.
- **Registration and availability predicate.** `finance.ts#financeToolEntries` (36–36.35) and `community.ts#communityToolEntries` (84.5); each once, admitted, no placeholder/prerequisite.
- **Handler.** `get_coop_equity` → `coopEquityValueCents(state.extendedSystems.coop.equityCents)`; `join_coop` posts membership share (`COOP_MEMBERSHIP_SHARE_CENTS=100_000`) as `coop_equity`/`cash` and increments equity/shares; `leave_coop` forfeits allocated equity via `coopDeparture` posting `losses`/`coop_equity`. `deliver_to_coop` posts cash patronage (`cash` debit / `coop_patronage` credit) and equity patronage (`coop_equity` debit / `coop_patronage` credit) on `conformingBushels × COOP_PATRONAGE_CENTS_PER_BU(5)`, split by `patronageSplitCents` at `PATRONAGE_CASH_PCT(0.5)`.
- **Engine mutation.** `coop.ts#coopEquityValueCents` (haircut `COOP_EQUITY_HAIRCUT_PCT=0.15`), `#coopEquityFromState`, `#patronageSplitCents`, `#patronageCents`; `coop-system.ts#coopPatronageCents`; `finance/transfers-night.ts#patronageNight` year-end once-key guard (`lastPatronageYearIndex`, `settlement:coop-patronage-*`, `postOnceKeyedLedgerEntry`).
- **Scheduler/Night caller.** `lending-night.ts#settlementSweepsNight` for calls/default/failure; `finance-system.ts#createFinanceSystem` composes `patronageNight` on day 365 (before tax audit in final night per `lat.md/finance.md`).
- **Persisted state and invariants.** `state.extendedSystems.coop` (equityCents, shares, cashPatronageCents, delivered/patronized bushels, lastPatronageYearIndex, left/failed year/day); `assertCoopState` requires `coop.equityCents === accountBalanceCents(ledger,'coop_equity')`, `patronizedBushels <= deliveredBushels`, at most one `COOP_PATRONAGE` notice per year, and valid default/payable markers.
- **Observation/alert.** `observe.ts#buildObservation` `coop` block (equity, haircut value, shares, capitalCallCents, cashPatronageCents, standing, enablingTool); `get_coop_equity` departed cooldown disclosure; notices `COOP_CAPITAL_CALL`, `COOP_PATRONAGE`, `COOP_FAILURE`.
- **Ledger/NAV settlement.** `scoring.ts#defaultPricers.coopEquity = coopEquityValueCents(...)`, folded into `computeNav`/`scoreFarmRun` (bucket `coop`, liquidation par `coop: 1`). Ledger `coop_equity` asset and `coop_patronage` income account are balanced on each posting.
- **Exact source symbols.** `coop.ts#coopEquityValueCents`, `#PATRONAGE_CASH_PCT`, `#COOP_EQUITY_HAIRCUT_PCT`, `#patronageSplitCents`; `community.ts#deliver_to_coop`; `finance.ts#get_coop_equity`, `#join_coop`, `#leave_coop`; `transfers-night.ts#patronageNight`; `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`; `scoring.ts#defaultPricers`, `#computeNav`, `#scoreFarmRun`; `invariants.ts#assertCoopState`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Equity valued from persisted state | source-verified | `coopEquityFromState`, `get_coop_equity`, `observe.ts` | Confirmed |
| Included in NAV/score | source-verified | `scoring.ts#defaultPricers.coopEquity` lines 303–305, fold lines 815–985 | Confirmed |
| Patronage at 50% cash via ledger | source-verified | `patronageSplitCents`, `deliver_to_coop` postings, `#patronageNight` | Confirmed |
| Equity not minted twice | source-verified | `assertCoopState` ledger equality + once keys | Confirmed (structure) |
| Patronage matches delivered volume | source-verified | `conformingBushels` basis; `deliveredBushels`/`patronizedBushels` | Confirmed |
| Cash/receivables settle once | source-verified | lot consumption + balanced postings + once keys | Confirmed (structure) |
| Year-end patronage path exercised | source-verified | delivery already marks `patronizedBushels = deliveredBushels`; day-365 eligible = 0 | Refuted (COOP-N1) |

## Findings

- COOP-M2 (Low) — settlement receipt id generated but not persisted.
- COOP-N1 (Low) — year-end patronage settlement unreachable in a normal season.

## Verdict

**Partially functional** at source level (equity, NAV, patronage and settlement all wired and reconciled), with localized receipt/id and dead-year-end-path drift. Runtime durability not re-probed.
