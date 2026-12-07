# Stage 3 — Fuel burn

Does the generator burn fuel nightly and actually keep power on
(`advancePowerNight`, `powerAvailable`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `advancePowerNight` (`src/farmbench/engine/power-system.ts:342`) |
| Reachable | Yes | Called by `runNightAutomations` (`automation.ts:797`) |
| Executed | Yes | Each Night |
| Effective | Yes | Decrements fuel, posts utility cost, decrements outage days |
| Observable | Yes | `OUTAGE_FUEL_EXHAUSTED` notice (`power-system.ts:387-404`) |
| Settled | Yes | Ledger `utilities`/`cash` (`357-372`) |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- Outage day count decrements and grid restores at zero
  (`power-system.ts:350`, `373-381`).
- Fuel burns only when `!gridUp && generatorUsable` (`351-355`); cost posts to
  `utilities` (`356-372`).
- `powerAvailable` is true when the grid is up, else requires a usable generator
  whose capacity covers installed automation load
  (`power-system.ts:215-224`).
- `generatorUsable` checks auto-transfer, capacity, fuel and infrastructure
  condition (`power-system.ts:132-152`).

## What works

Fuel is consumed and charged, capacity is checked against real load, and an
exhaustion notice names `refuel_generator`. The generator keeps power on only
while it can carry the load.
