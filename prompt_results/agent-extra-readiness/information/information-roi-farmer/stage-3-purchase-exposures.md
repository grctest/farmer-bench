# Stage 3: Purchase exposures

Are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed and real cash debits?

- Stage gate: Exposed + Reachable + Executed + Settled
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `buy_sensor` registered and debits cash | Pass | `info-economy.ts:273`, `payCash` at `:375` |
| `subscribe` registered and debits cash | Pass | `info-economy.ts:451`, `payCash` at `:522` |
| `scout_field_visit` registered and debits cash | Pass | `info-economy.ts:592`, `payCash` at `:723` |
| `run_strip_trial` registered and debits cash | Pass | `info-economy.ts:829`, `payCash` at `:990` |
| Affordability checked before debit | Pass | e.g. `:351-360`, `:504-513`, `:628-637`, `:976-985` |
| Owner hours charged too | Pass | `addOwnerHours` after each `payCash` (`:381`, `:529`, `:724`, `:997`) |
| Purchased items persisted | Pass | `withInfo(...)` writes sensors/subscriptions/history/trials |

## Trace

- Tool/schema: four purchase tools.
- Registration/availability: orders 79 / 80 / 81 / 82, phase `*`.
- Handler: inline `invoke` in `info-economy.ts`.
- Engine mutation: `payCash`, owner-hours debit, info-seam append.
- Scheduler/Night caller: n/a (same-turn).
- Persisted state/invariants: `infoNetwork` lists are capped (`MAX_SENSORS`, `MAX_SUBSCRIPTIONS`, `MAX_STRIP_TRIALS`).
- Observation/alert: tool result carries cost, hours, installed/record.
- Ledger/NAV: real cash credit via `payCash`.
- Source symbol: `src/farmbench/tools/registry/info-economy.ts:269`
- Evidence class: source-verified

## What works

All four purchases are real economic actions, not notices; they debit cash and owner time and persist the bought item.

## What is broken or missing for an AI agent

Nothing at this stage.
