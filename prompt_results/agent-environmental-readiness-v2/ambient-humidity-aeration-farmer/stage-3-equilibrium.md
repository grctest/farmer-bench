# Stage 3 — Equilibrium

Do `aerationEquilibriumMoisturePct` / `aeratedMoisturePct` move grain moisture toward equilibrium from weather?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_storage` aeration action |
| Reachable | Yes | `storage.ts:1226-1244` |
| Executed | Yes | `aerateGrainLot` calls both (`src/farmbench/engine/drying.ts:1751-1764`) |
| Effective | Yes | exponential approach and lot moisture rewrite (`drying.ts:826-846`, `1808-1815`) |
| Observable | Yes | `equilibriumMoisturePct`, resulting moisture in tool data |
| Settled/durable | Yes | lot moisture/quantity/value persisted; fan cost ledgered (`drying.ts:1765-1777`) |
| Repeatable/economical | Yes | fan cost 120 c/hour (`storage.ts:147`) |

## Trace

- `aerationEquilibriumMoisturePct = 4 + RH*0.18 + (20-temp)*0.02`, clamped 4..35
  (`drying.ts:809-824`).
- `aeratedMoisturePct = eq + (cur-eq)*exp(-rate*hours)` (`drying.ts:827-846`).
- Air source: `storageAirForDay` derives temp/RH from weather and ignores caller overrides
  (`storage-logistics.ts:276-309`); the tool echoes overrides as `ignoredArgs` (`storage.ts:1258-1269`).
- Airflow is capped at 24 h/call (`drying.ts:282`, `1747-1750`).

## What works

This is the core of the lens and it is live: weather humidity sets equilibrium, aeration moves
moisture toward it, fan cost is charged, and moisture/quantity/value are persisted. Caller-supplied
air cannot mask the weather through the tool.

## What is broken or missing

The engine function `aerateGrainLot` itself still accepts caller air (`drying.ts:1712-1719`); the
weather guarantee lives only in the tool wrapper. See F-52-L1.

## Source symbols

`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`,
`src/farmbench/engine/drying.ts#aeratedMoisturePct`,
`src/farmbench/engine/drying.ts#aerateGrainLot`. Evidence class: source-verified.
