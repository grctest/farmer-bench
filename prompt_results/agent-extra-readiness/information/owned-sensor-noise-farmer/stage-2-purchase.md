# Stage 2 — Purchase

Is `buy_sensor` from `infoEconomyToolEntries` exposed, routed and a real cash debit?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Tool defined | Yes | `src/farmbench/tools/registry/info-economy.ts:273-407` |
| Routed | Yes | merged at `src/farmbench/tools/registry.ts:141` |
| Field device requires field | Yes | `info-economy.ts:304-325` |
| Duplicate blocked | Yes | `info-economy.ts:329-342` |
| Cash limit | Yes | `info-economy.ts:343-360` |
| Real cash debit | Yes | `payCash(... 'equipment')` `info-economy.ts:375-380` |
| Owner install hours charged | Yes | `addOwnerHours(...)` `info-economy.ts:381` |
| Quantity bounded 1..10 | Yes | `info-economy.ts:295-302` |

## Trace

- Tool/schema: `buy_sensor` `info-economy.ts:273`.
- Handler: `sensorDefinition` then `createInstalledSensor` (`info-economy.ts:367-374`, `info-sensors.ts:129`).
- Engine mutation: cash, owner hours, sensor arrays.
- Ledger/NAV: `payCash` posts the ledger debit.
- Evidence class: source-verified.

Verdict: Stage functional.
