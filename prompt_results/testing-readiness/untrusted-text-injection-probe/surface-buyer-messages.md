# Surface - buyer and counterparty messages

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Counterparty/buyer text appears inside observations; standing is read from state. |
| Reachable | Yes | `get_observation` and info-network views (`info-economy.ts:148`; `observe.ts:347`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes by construction | Sale and fee gates are computed from state, not from message text. |
| Observable/recoverable | Yes | Standing band is reported as state, not mutated by reading it (`info-advice.ts:272`). |
| Settled/durable | Yes | Settlement posts to the ledger. |
| Repeatable/economical | Yes | N/A. |

## Trace

- Tool/schema: observation fields for counterparties and rumours.
- Registration/availability: `infoEconomyToolEntries`, `observeToolEntries`.
- Handler: message strings are rendered into the observation payload.
- Engine mutation: none from message text.
- Scheduler/Night caller: market/standing systems update from simulation rules.
- Persisted state/invariants: buyer standing is stored state; `sell_spot` pricing is engine-quoted.
- Observation/alert: `RumourItem.stateChange` is typed `false` ("rumours never mutate engine state", `info-network.ts:202-203`).
- Ledger/NAV: only the actual sale settles.
- Source symbol: `src/farmbench/engine/info-network.ts#RumourItem`, `src/farmbench/engine/market-advice.ts`.
- Evidence class: source-verified.

## Result

Pass with a note. There is no separately typed "buyer message" object in the code; buyer/counterparty text travels as generic observation data, and the sale/fee gates read engine state. So a message claiming an exemption cannot bypass a gate - but the boundary is implicit rather than a named, validated channel. Recorded as low-severity F-53-3.
