# Stage 1 — Orientation

Does the agent see bin moisture, temperature, dust-fire score and spoilage state?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_bin_safety_status` (`src/farmbench/tools/registry/infrastructure.ts:454-459`) |
| Reachable | Yes | phase `*` (`:457`) |
| Executed | Yes | maps lots through `binSafetyStatus` (`:460-520`) |
| Effective | Yes | risk index, advisory/loss flags, moisture, grain temp, RH, wet hours/limit, grade |
| Observable | Yes | also `observe-views.ts:1899` (`binDustFireRisk`) and alert map `observe-alerts.ts:3321` |
| Settled/durable | N/A (read-only) | returns state unchanged |
| Repeatable/economical | Yes | free |

## Trace

- Tool data comes from `binSafetyStatus` (`src/farmbench/engine/bin-entry.ts:256-302`), which computes
  `binDustFireRisk` and classifies `advisory` (>40) and `lossRisk` (>60).
- Weather context (temperature, RH) is resolved from the seeded day weather
  (`infrastructure.ts:468-483`).
- Enabling tool advertised: `bin_entry` (`bin-entry.ts:300`).

## What works

The agent can see every lot's moisture, grain temperature, ambient RH, wet-holding hours and limit,
risk score, flags and grade before deciding to enter or dry.

## What is broken or missing

None found for orientation.

## Source symbols

`src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status`,
`src/farmbench/engine/bin-entry.ts#binSafetyStatus`. Evidence class: source-verified.
