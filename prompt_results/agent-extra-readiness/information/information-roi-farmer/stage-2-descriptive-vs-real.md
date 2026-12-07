# Stage 2: Descriptive vs real

Confirm `get_value_of_information` is descriptive only; identify the real purchase tools in `infoEconomyToolEntries`.

- Stage gate: Exposed
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Value-of-information tool mutates nothing | Pass | `info-value.ts:86-191` returns `state` unchanged (`:120-121`); no ledger, no writes |
| Real purchase tools live in `infoEconomyToolEntries` | Pass | `info-economy.ts:269` exports the registry; `buy_sensor` `:273`, `subscribe` `:451`, `scout_field_visit` `:592`, `run_strip_trial` `:829` |
| Value tool delegates no purchase | Pass | it only calls `readInfo` and pure estimators (`info-value.ts:27`) |
| Value tool names the real tools | Pass | `enablingTool` strings at `info-value.ts:162-188` |

## Trace

- Tool/schema: `get_value_of_information`.
- Registration/availability: order 85.5.
- Handler: `info-value.ts:86`.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: read-only.
- Observation/alert: descriptive pricing.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/info-value.ts:80`
- Evidence class: source-verified

## What works

The descriptive tool and the real purchase tools are cleanly separated; the readout cannot itself buy anything.

## What is broken or missing for an AI agent

Nothing.
