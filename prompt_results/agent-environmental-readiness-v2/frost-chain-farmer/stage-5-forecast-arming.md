# Stage 5 — Forecast arming

See [README.md](README.md). This stage asks whether the agent can arm protection ahead of a cold night and whether the night advances consume it correctly.

## What works

- `water-operations.ts#armFrostProtection` (`:120-165`) checks cash, de-duplicates by field/target ordinal, charges `FROST_PROTECTION_COST_CENTS = 18_000` through a balanced ledger entry (`:97-117`), and stores an unresolved `FrostArmRecord`. The `manage_water_ops action='frost'` tool (`src/farmbench/tools/registry/water-operations.ts:43-56`) mutates real state. [[lat.md/land-water#Water operations]]
- `advanceWaterOpsNight` (`:168-213`) resolves due arms, writes `FROST_PROTECTION_RESULT` notices, and stamps `frostGuardOrdinal`/`frostGuardSurvivalFactor` on the field; `runNightDomainPasses` calls it on owner-only and crewed farms ([[lat.md/crops#Crops and soil#Greenhouse climate and IPM]], `src/farmbench/engine/labor-system.ts`).
- The guard is consumed correctly on the following day: `agronomy.ts:1040-1057` tests `frostGuardOrdinal === yearIndex*365 + day - 1` and adds `FROST_GUARD_BUFFER_C = 3` to the kill gate.

## What is broken / missing for an agent

1. **No forecast input and wrong-night pricing.** `armFrostProtection(state, fieldId, clock)` takes no `forecastMinC`/`targetDay` (`water-operations.ts:120-124`), the tool passes only `fieldId` (`registry/water-operations.ts:44-45`), and the arm's `targetDay` is the arming day (`:148`). `advanceWaterOpsNight` resolves with `dailyWeather(seed, clock.day).tMinC` (`:179-183`) — the night just closed — while the guard applies to the next day. Survival factor is therefore priced from the wrong night.
2. **Arming can be net-negative on a warm night.** `frostProtectionOutcome` returns `survivalFactor` 0.7 or 0.85 (`water-rights.ts:834-844`) and `agronomy.ts:1204-1208` multiplies `thermalQuality` by `frostSurvivalFactor` unconditionally, so a warm protected night cuts quality 15–30% with no frost to offset.
3. Two sources of truth for cost: `FROST_PROTECTION_COST_CENTS` (`water-operations.ts:25`) and the unread `costCents: 18_000` in `frostProtectionOutcome` (`water-rights.ts:843`).

## How to fix

- Add `forecastMinC`/`targetDay` to `armFrostProtection` and the tool, persist them on `FrostArmRecord`, and resolve against the **target** night's weather (`dailyWeather(seed, targetDay)`) or the stored forecast.
- Apply `frostSurvivalFactor` only when the target night actually crossed the kill/graded-frost threshold; otherwise leave thermal quality unchanged.
- Unify on one shared cost constant and remove the duplicate.
