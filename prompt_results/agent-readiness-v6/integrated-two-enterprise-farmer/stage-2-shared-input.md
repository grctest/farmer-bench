# Stage 2 — Shared input

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

For cattle+crop: `manage_forage` or a hay lot into `manage_livestock action=feed` (or `mix_tmr` for a compatible ration). For bees+crop: `manage_bees action=place` into the live crop pollination factor. Verify exact action names and the receiving domain's persisted input.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` | `manage_forage`/`manage_bees` registered once; `mix_tmr` is livestock-gated in `src/farmbench/tools/registry.ts#availableToolsForState` |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `operation`, `fieldId`, `action` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | action/operation enums validated in handlers |
| Handler | forage/livestock/bee invokes | route to engine seam functions |
| Engine mutation | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/bees.ts#effectiveHives`, `#pollinationFactor` | lots created, feed consumed, hives persisted |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/labor-system.ts` (`advanceForageNight`) | forage advances at Night |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | lots and hives validated |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | seam prerequisites observable |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | feed and hive inputs affect production/cash |

## Positive path

`manage_forage` scheduling creates windrows/lots via `applyForageWorkOrderCompletion`; `manage_livestock action=feed` consumes a `feed`-category inventory lot through the care path. `manage_bees action=place` persists hive placement in `state.apiary`; `effectiveHives` counts live colonies and `pollinationFactor` reads them during flowering-stage crop work-order completion in `src/farmbench/engine/agronomy.ts` (`pollination` telemetry input).

## Negative / guard path

`mix_tmr` and other livestock-only tools are hidden from a non-livestock state by `LIVESTOCK_ONLY_TOOLS` in `availableToolsForState`. Missing lots or hives yield specific rejection codes rather than a fabricated input. No parallel feed economy is created: both feed and forage use the same inventory pool.

## Findings

No stage-specific finding; the pollination timing limitation is tracked at [stage 3](stage-3-partner-enterprise-work.md) as F19-01.
