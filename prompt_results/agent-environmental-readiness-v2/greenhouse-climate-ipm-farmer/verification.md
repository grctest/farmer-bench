# Verification - greenhouse climate + under-cover IPM

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized; the brief forbids `bun test`, the check chain, model providers and the lat CLI). All conclusions are from reading source and `lat.md` docs.

## What was verified

- The design intent in `lat.md/crops.md:121-129` (greenhouse section) against the implementation.
- The seam lifecycle: `enableGreenhouseClimate`, `setGreenhouseClimate`, `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts:108,167,390`).
- The Night caller: `runNightDomainPasses` -> `advanceGreenhouseNight` (`src/farmbench/engine/labor-system.ts:510`), inside the unconditional labor system (`src/farmbench/engine/systems.ts:204`), so owner-only farms are covered.
- The tool surface: `greenhouseToolEntries` (`src/farmbench/tools/registry/greenhouse.ts:40`) is registered at `src/farmbench/tools/registry.ts:134`.
- Observation: `manage_greenhouse action=status` (`greenhouse.ts:214-277`), field view (`src/farmbench/engine/observe-views.ts:2299-2321`), alerts (`observe-views.ts:3419`).
- Settlement: `greenhouseSettlementDiseaseFactor` consumed at `src/farmbench/engine/agronomy.ts:1662-1669`.
- Invariants: `assertGreenhouseState` (`src/farmbench/engine/state/invariants-extra.ts:1002-1059`).
- Weather input: `dailyWeather` and `relativeHumidityPct` (`src/farmbench/engine/weather.ts:369-498`), and the unused `fieldWeather`/`fieldWeatherProfileForField` (`:843-913`).
- Energy ordering: `runNightAutomations` -> `advanceProtectedNight` (`src/farmbench/engine/automation.ts:784-794`) runs in the scheduler, before the labor pass.

## What was not verified

- No runtime execution: the exact seeded sticky counts, humidity trajectory, fault rolls and cash outcomes for seed 42 are not re-probed.
- The prompt's "Current implementation notes" reference a matching audit at `prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/findings-and-fixes.md`. That directory did not exist before this run (the parent contains 32 other farmer dirs, none greenhouse), so the note is a **stale reference** [Low]; its claim "none of the five findings was resolved" could not be checked against a missing document. The named symbols it lists (`MIN_SUPPRESSION`, `pestAdvisoryPressure`, `solarGddModifier`) do exist (`src/farmbench/engine/beneficials.ts:66`, `src/farmbench/engine/pests.ts:925`, `src/farmbench/engine/phenology.ts:1103`).
- Whether the $60,000 greenhouse build plus climate costs is profitable for a specific crop mix; that requires a live run and is reported as an economic concern, not a proven loss.

## Queries used

```
rg -n "advanceGreenhouseNight" src/farmbench/engine
rg -n "manage_greenhouse" src/farmbench/tools
rg -n "greenhouseSettlementDiseaseFactor" src/farmbench/engine/agronomy.ts
rg -n "advanceProtectedNight" src/farmbench/src/farmbench
rg -n "MIN_SUPPRESSION|pestAdvisoryPressure|solarGddModifier" src/farmbench
rg -n "STARTING_CASH_CENTS" src/farmbench/engine/scenario.ts
rg -n "ownerOnly|owner-only|owner_only" src/farmbench
```

(The `grep` tool was used with paths scoped to `src/farmbench` and include filters; a few very long lines in `lat.md` overflowed the JSON record limit, so the affected docs were read in full with the read tool instead.)

## Evidence summary

| Stage | Gate outcome | Class |
| --- | --- | --- |
| 1 Orientation | Exposed, reachable, partly observable (no energy rate) | source-verified |
| 2 Mode changes | Exposed, reachable, executed, settled (with double charge and fail-open) | source-verified |
| 3 Night integration | Executed and effective (RH blend, 78% drift), regional weather only | source-verified |
| 4 Scouting/release | Executed, effective on disease only above 78% RH; alert reachable | source-verified |
| 5 Heat carry | Executed, but heat only adds disease pressure; arguments not trusted | source-verified |

Verdict: **Partially functional**.
