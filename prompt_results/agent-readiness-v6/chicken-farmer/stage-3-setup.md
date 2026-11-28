# Stage 3 — Setup — chicken farmer

**Verdict: Partially functional. Evidence: source-verified.**

The agent registers a hatchery/layer cycle, sets eggs, places birds, sets lighting and molts, then relies on Night passes.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `tools/registry/poultry.ts#poultryToolEntries` | One provider-visible `manage_poultry`; closed action schema (register/set_eggs/place/light/molt/status) | source-verified |
| Engine setup | `engine/poultry.ts#registerPoultryCycle` | :102 persists `poultryCycle` on the herd | source-verified |
| Incubator cap | `engine/poultry.ts#DEFAULT_INCUBATOR_CAPACITY_EGGS` | :31 = 500 eggs; alert at :602 states a 2,500-bird broiler grow-out needs ~5 batches | source-verified |
| Hatch / layer Night | `#advanceHatcheryNight`, `#advanceLayerProgramNight` | live owner-only callers in `engine/labor-system.ts` (createLaborSystem / runNightDomainPasses) | source-verified |
| Lay factor | `#layerProductionFactor` | :404+ consumed for registered cycles via `livestock-tick-helpers.ts:352` and `species-husbandry.ts:242` | source-verified |
| Timing | `INCUBATION_DAYS`, `PULLET_REARING_DAYS`, `BROILER_GROWOUT_DAYS` | 21 + 126 and 63 days — fit the 365-day horizon | source-verified |

## Trace

- **Exposed / reachable:** one registry entry; registration requires an owned layer/broiler herd.
- **Executed / effective:** seeded hatch and placement mutate `poultryCycle.batches`; lighting changes `photoperiodHours` (`poultry.ts:359`) and molt writes `moltDay` (`:388`).
- **Observable / recoverable:** `poultryAlerts` warns on low light and molt suppression; unregistered flocks keep legacy head-count accrual (CHK-04).
- **Settled / durable:** Night passes advance rearing/photoperiod/molt recovery; state persists across ticks.
- **Repeatable / economical:** a full broiler flock requires five separate `set_eggs` calls; later batches hatch while earlier chicks age (CHK-02).

## What works
`manage_poultry` is single, schema-complete and wired to two live Night passes; timing constants fit the season.

## What is broken or missing
CHK-02 (Medium) — 500-egg incubator cap versus 2,500-head broiler cap. CHK-04 (Medium) — registration seam not exposed in status.

## How to fix
Let `set_eggs` plan up to `MAX_POULTRY_BATCHES = 12` sequential batches in one call, returning `batchesPlanned` and expected placement days; expose `registered` in status (CHK-04 fix).
