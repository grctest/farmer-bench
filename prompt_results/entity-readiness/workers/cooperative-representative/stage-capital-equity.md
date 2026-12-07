# Stages 4, 6, 13: capital calls, equity/patronage, durability

## Evidence matrix

| Stage | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 Capital calls | `schedule_coop_capital_call`, `coop_capital_call`, `pay_coop_call` | finance, phase `M/A/E`, requires membership | `registry/finance.ts` handlers | appends/removes `scheduled[]`; equity up on pay | `scheduleEngineCoopCapitalCall`, `settleDueCoopCapitalCalls`, `settleOverdueCoopCalls` | `scheduled[]`, `programsState.funds['coop_call_deferrals:*']`, `coop_call_default_cents:<year>` | `get_upcoming_obligations`, notices `COOP_CAPITAL_CALL*`, `DEFERRAL_CAP_REACHED` | `coop_equity` debit / `cash` credit | `coop-system.ts:91-140,283-462`; `lending-night.ts:128-132`; `finance.ts:1938-2134,2247-2325` | source-verified |
| 6 Patronage/equity | `deliver_to_coop` | community, `M/A/E`, membership + lot | `registry/community.ts:726-802` | `coop.equityCents`, `cashPatronageCents`, `deliveredBushels`, `patronizedBushels` | `patronageNight` at day 365 | `extendedSystems.coop`; `assertCoopState` | `coopEquity` in delivery data | `coop_patronage` / `coop_equity` / `cash` | `coop.ts:14,73-103,134-164`; `transfers-night.ts:53-137`; `scoring.ts:177` | source-verified |
| 13 Durability | `get_coop_equity` (observe) | finance/observe | observe view | none | year boundary | `lastPatronageYearIndex` once-per-year | equity/call readout | NAV at haircut | `invariants.ts:245-274`; `observe.ts:3400-3410`; `finance.ts:1810-1830` | source-verified |

## Trace

- The engine issues one call per year on crop day 30 when equity > 0
  (`coop-system.ts:114-140`), with a 14-day notice, 10 % of equity, a due date and a
  year-derived guard key so repeated Night passes cannot schedule twice.
- Settlement is automatic at the due date (`settleDueCoopCapitalCalls`, `coop-system.ts:341-462`).
  With insufficient cash the item is deferred up to `COOP_CALL_DEFERRAL_CAP = 3`
  (`coop.ts:41`), then `settleOverdueCoopCalls` applies `applyCoopCallDefault`
  (`coop-system.ts:195-299`): a 5 % equity write-down, -10 standing to the co-op neighbour and
  `coop_contract`, and a recoverable debt marker.
- `pay_coop_call` restores equity from the debt marker and does not erase the standing hit
  (`finance.ts:2247-2325`).
- Patronage from delivery is split 50/50 cash/equity (`PATRONAGE_CASH_PCT = 0.5`,
  `coop.ts:14,73-89`) and posted to `coop_patronage`, `coop_equity` and `cash`
  (`registry/community.ts:726-767`). The annual `patronageNight` posts the season split once
  (`transfers-night.ts:53-137`).
- NAV prices remaining equity at `coopEquityValueCents` (15 % haircut) through the scoring pricer
  (`scoring.ts:177`), not at face value, and `assertCoopState` pins `coop.equityCents` to the
  `coop_equity` ledger balance and enforces `patronized >= delivered <=` ordering plus one
  patronage settlement per year (`invariants.ts:245-274`).
- Durability across the year boundary: the once-per-year guard and ledger reconciliation are
  persisted in state and revalidated every tick; the co-op record is part of `extendedSystems`.
