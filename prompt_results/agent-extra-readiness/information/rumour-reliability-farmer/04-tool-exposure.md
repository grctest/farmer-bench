# Stage 4 — Tool exposure

Rumour reads and event attendance are registered, routed and callable. **Works.** [source-verified]

- `get_observation` delivers rumours (`registry/observe.ts:310-323`, registered at `registry.ts:125`); `attend_event` is registered through `infoEconomyToolEntries` (`registry/info-economy.ts:76,1221`, `registry.ts:136`).
- `attend_event` resolves offer via `farmEventOffer`, rejects `UNKNOWN_ID`, `ALREADY_ATTENDED`, `NO_OPERATOR`, `INSUFFICIENT_FUNDS`, `WRONG_PHASE`, and on success debits the fee and records the flag (`src/farmbench/tools/registry/info-events.ts:23-88`).
- Fixed seed only controls the rumour draw; event offers are a closed published catalog (`info-network.ts:464-501`). [source-verified]

Verdict: exposed, reachable, functional.
