# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** The agent can see equity, calls and a `join_coop` lever, but the co-op's own autonomy (call, penalise, reject, fail) is not simulated and consistent delivery does not measurably improve co-op terms.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| Agent can see standing, equity, calls outstanding and a next enabling action | source-verified (partial) | `coop_capital` opportunity (`engine/profit-opportunities.ts:261-264`, surfaced `providers/prompt.ts:283`); `get_coop_equity`, `get_community`, `get_reputation`, `get_market_standing`; observation co-op block (`observe.ts:1363-1369`, `:1789-1800`) omits standing/next tool | Observable / partial (OB-CR-09) |
| Consistent delivery and paid calls improve standing and terms | source-verified (false) | `deliver_to_coop` writes `counterpartyStanding['coop_contract']` but never reads it for price/terms (`community.ts:205-226`); neighbour standing untouched; `join_coop`/call tools do not touch standing | Effective / fail (OB-CR-05) |
| Co-op autonomy (accept, reject, call, penalise) is simulated | source-verified (false) | `COOP_CAPITAL_CALL_KIND` has only the Night settlement consumer (`coop-system.ts:62`); `record_coop_failure` is member-triggered (`finance.ts:1464-1496`); no event catalog entry references co-op (`catalog/data/events`) | Executed / fail (OB-CR-04, OB-CR-08) |
| Defaulted member does not silently recover | source-verified (partial) | `applyDeliveryWindowMisses` docks standing and posts a penalty (`market-system.ts:645-757`); but canonicalized buyer is `elevator` and no blacklist/default is written for `coop_contract` | Effective / fail (OB-CR-03) |
| Advisory helpers are labelled, not wired | source-verified | `retainedMarginCents` (`coop.ts:73-84`), `communityStandingNavHint` (`community.ts:1015`) and `coopStandingNavHint` have no callers | Effective / partial (OB-CR-10) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `get_community`, `get_reputation({counterpartyId})`, `get_market_standing`, `get_coop_equity` (ignores caller equity/haircut), `get_upcoming_obligations`; mutation tools `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `deliver_to_coop`, `record_coop_failure`, `leave_coop`.
2. **Registration/availability predicate.** All phase `M/A/E` or `*`; no `available` predicate gating the co-op tools on membership — the handlers enforce membership themselves. `coop_capital` lever is available whenever cash > 0 (`profit-opportunities.ts:445-450`).
3. **Handler.** `deliver_to_coop` computes `daysLate` from `delivery_miss:coop_contract` funds and applies `deliveryWindowStandingDelta(daysLate)` once (`community.ts:269-279`), then writes the new standing using default 70. `record_coop_failure` appends `coop_failure:<year>` to `programsState.applications` (`finance.ts:1479-1493`).
4. **Engine mutation.** `join_coop`/calls change equity; `deliver_to_coop` changes equity, cash and the isolated standing map; `record_coop_failure` only adds an application key.
5. **Scheduler/Night caller.** `writeDownCoopFailure` (`coop-system.ts:157-227`) finds `coop_failure:<year>`, writes equity down to 0, clears the `coop_equity` ledger asset and emits `COOP_FAILURE`; `patronageNight` at day 365; `settleDueCoopCapitalCalls` on due day. All are wired from `lending-night.ts:103-104` / finance-system composition.
6. **Persisted state + invariants.** `coop.equityCents`, `shares`, `cashPatronageCents`, `lastPatronageYearIndex`, `programsState` failure keys and deferral counters; no invariant binds a default marker or standing loss to the member.
7. **Observation/alert.** `COOP_FAILURE` and `COOP_CAPITAL_CALL*` notices; `coop` observation block; `communityAlerts` for complaints (`community.ts:973-1005`) — none is a co-op-delivery or call-default alert.
8. **Ledger/NAV settlement.** Failure posts `losses` debit / `coop_equity` credit (`coop-system.ts:185-204`); NAV then reads zero equity. Equity value is haircut in `scoring.ts:150`.
9. **Exact source symbols.** `engine/profit-opportunities.ts#coop_capital`, `#visibleProfitOpportunities`, `providers/prompt.ts#buildDayPrompt`, `engine/observe.ts#buildObservation`, `tools/registry/finance.ts#record_coop_failure`, `engine/coop-system.ts#writeDownCoopFailure`, `#coopOpportunityRelevance`, `engine/coop.ts#retainedMarginCents`, `engine/community.ts#communityStandingNavHint`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The agent is given a `join_coop` lever and can read equity, but the co-op never acts on its own: no event calls capital, no event fails the co-op, and delivery success does not earn better terms. Consistent performance therefore cannot measurably improve the relationship beyond the isolated standing counter the agent itself writes.
