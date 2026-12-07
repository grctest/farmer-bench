# Stages 8, 11, 12: autonomy, failure modes, economics

## Evidence matrix

| Stage | Tool / action | Registration | Handler | Night caller | Invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|
| 8 Performance/autonomy | `get_coop_equity`, `get_community`, `coop_capital_call` | finance/community | observe views + handlers | engine issues calls/failure | `assertCoopState` | standing, equity, calls outstanding, next enabling tool | `observe.ts:3383-3397`; `coop-system.ts:114-168` | source-verified |
| 11 Failure modes | `coop_capital_call`, `leave_coop`, `record_coop_failure`, `file_complaint` | finance/community | `coop-system.ts` | default/failure | default key idempotent | notices `COOP_CALL_DEFAULT`, `COOP_FAILURE` | `coop-system.ts:195-275,465-552` | source-verified |
| 12 Economics/invariants | `get_coop_equity`, `scoreFarmRun` | n/a | n/a | n/a | `assertCoopState` | NAV at haircut | `scoring.ts:177`; `coop.ts:134-164` | source-verified |

## Trace

- The agent can read standing (`get_community`), equity and call exposure (`get_coop_equity`) and the
  next enabling action (`pay_coop_call` / `join_coop` / `schedule_coop_capital_call`,
  `observe.ts:3383-3397`). The co-op's autonomy is simulated by engine-issued calls and failures
  (`coop-system.ts:114-168,465-552`), not by the member.
- Failure modes:
  - Unpaid call: cap reached -> default with equity write-down, standing hit and recoverable debt
    (`coop-system.ts:195-275`); idempotent by `defaultKey`.
  - Standing collapse: `communityStandingBand` reaches `hostile`; premium is withheld
    (`registry/community.ts:665-667`).
  - Wrong-entity confusion: `counterpartyKind('npc-prairie') === 'npc_farm'`, while the co-op ids
    return `coop_buyer` (`negotiation.ts:31-39`); no alias merges them.
  - Premium on non-conforming grain: blocked by `neighbourSaleBlock` and the moisture gate before the
    premium is computed (`registry/community.ts:572-613`).
  - Co-op failure: `writeDownCoopFailure` clears the equity ledger asset, zeroes equity and shares,
    and applies -15 standing (`coop-system.ts:465-552`).
- Economic reconciliation: `patronageCents` (5 c/bu) split 50/50, equity NAV at 85 %, membership
  100,000 c/share. These are published constants; a 365-day relationship P&L was **not** run
  (not authorized). Source arithmetic cannot establish profitability.
