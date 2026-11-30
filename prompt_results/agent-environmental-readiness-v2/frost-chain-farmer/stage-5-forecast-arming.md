# Stage 5 — Forecast arming

## What the agent needs

The agent must be able to arm protection ahead of a cold night, and the night advance must consume it correctly.

## What works

- `armFrostProtection` (`water-operations.ts:272-319`) posts a bounded cost (`FROST_PROTECTION_COST_CENTS`), rejects duplicates (`ALREADY_CONTAINED`) and insufficient cash, and stores an arm record. `advanceWaterOpsNight` (`:322-364`) resolves due arms, reads `frostProtectionOutcome`, stamps a guarded survival factor and emits `FROST_PROTECTION_RESULT` notices. [source-verified]
- Docs: `lat.md/land-water.md#Land, leases, and water#Water operations`, `lat.md/tool-catalog.md#Tool catalog#Field and animals`. [source-verified]

## What is broken or missing

- **C-02 (High):** no forecast lead time. `armFrostProtection` reads `dailyWeather(seed, day).tMinC` and sets `targetDay = clock.day` (`water-operations.ts:218,301`); resolution reads the same-day weather (`:343`). The docstring says "for the following night", but the tool cannot arm ahead of a forecast cold night. [source-verified]

## How to fix

Accept `targetDay`/`forecastMinC`, arm for the next night, and resolve against the target night's weather; publish `armedForDay` in observation.

## Renewal (current source)

Stage is fully functional: `armFrostProtection` accepts `targetDay`/`forecastMinC` (`water-operations.ts:286-320`) and `advanceWaterOpsNight` resolves due arms against the target night with bounded cost and guarded survival. Former C-02 (no forecast lead time) is resolved.
