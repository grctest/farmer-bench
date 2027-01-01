# Verification

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree. No runtime dispatcher probe
was run (no operator authorisation); no `bun test` or full check chain was run.

## Evidence classes

- `source-verified` — read from the current tree; every claim names its file and symbol.
- `committed-artifact` — a committed JSON artifact (`docs/reference/scripted-year-baseline.json`,
  dated), used only as dated evidence.
- `runtime-probed` — **not used**.
- `historical` — prior finding IDs preserved where they still apply.

## Method

1. Read `README.md`, `CHANGELOG.md`, and every non-test Markdown file directly under `lat.md/`
   (excluding `lat.md/tests/**` and `lat.md/.cache/**`), focusing on `land-water.md`,
   `weather.md`, `scheduler.md`, `crops.md`, `finance.md`, `scoring.md`, `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `state-seams.md`, `invariants.md`,
   `simulation.md`, `environmental-systems.md`, `lat.md` and `provenance-integrity.md`.
2. Traced the registry from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`,
   `availableToolsForState`, `validateToolArgs` and `invokeTool` to each handler.
3. Traced handler → engine mutation → scheduler/Night caller → observation/alert → ledger/NAV
   → invariants for the drainage tree.
4. Checked each cited `src/...#symbol` for file presence, symbol presence, export status and
   identifier occurrences across `src/`; checked each cited `lat.md/...` path per the prompt.
5. Recorded every material claim's evidence class.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 50 |
| `src/farmbench/engine/tile-drainage.ts#installTile` | yes | yes | yes | 11 |
| `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` | yes | yes | yes | 3 |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | 24 |
| `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | yes | 15 |
| `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#tileReopensField` | yes | yes | yes | 3 |
| `src/farmbench/engine/tile-drainage.ts#drainageNightEffects` | yes | yes | yes | 4 |
| `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | yes | yes | yes | 3 |
| `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-operations.ts#setDrainageOutlet` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#setDrainageBlocked` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` | yes | yes | yes | 10 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | 13 |
| `src/farmbench/engine/soil.ts#slopePctForField` | yes | yes | yes | 12 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` | yes | yes | yes | 6 |
| `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#tileBlowoutRepairCostCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | 3 |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | 4 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 6 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | yes | yes | yes | 3 |

## Source files cited (present)

- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/infrastructure-service.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tile-drainage.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/water-operations.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`

## lat.md references checked

All present: `land-water.md`, `crops.md`, `weather.md`, `finance.md`, `scoring.md`,
`scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`state-seams.md`, `invariants.md`, `simulation.md`, `environmental-systems.md`, `lat.md`,
`provenance-integrity.md`.

## Committed artifact

`docs/reference/scripted-year-baseline.json` — `kind: reference-year-baseline`,
`ruleset: standard`, `days: 365`, `seeds: ['1','2','3']`; all three attempts `profitable: false`,
`harvestedCropLots: 0`; `lensCounterfactuals` includes `storm-tile-blowout-farmer`. Cited as
dated **committed-artifact** evidence only.

## Summary

- Anchors checked: 42
- Missing anchors: 0
- Unexported anchors: 0
- Runtime probes: 0
- Findings: 11 ranked (2 High, 3 Medium, 6 Low; see `findings-and-fixes.md`)
- Resolved prior items re-confirmed: L-63-1, TD-03, TD-01/D-02, D-08, M-63-1


---

## Post-remediation verification (2026-12-31)

Exact commands run from `/workspace/farmer-bench` (all with `timeout 180`):

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/tile-drainage-v6-remediation.test.ts` | **pass** — 11 pass, 0 fail (TD-01, TD-02, TD-03, TD-04, TD-06, TD-07, TD-08, TD-09, TD-10, TD-11) |
| `timeout 180 bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` | **pass** — 7 pass, 0 fail (TD-05 repair order, storm risk parity) |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` | **pass** — 36 pass, 0 fail (after updating the stale TDI-F01 assertion to the single-pricing-authority contract) |
| `timeout 180 bun test tests/unit/v6-compaction-trafficability-farmer.test.ts` | **pass** — 15 pass, 0 fail (CT-02 `start_work_order trafficOverride` now reaches the gate; CT-04a design pricing) |
| `timeout 180 bun test tests/unit/engine/tile-drainage-v6-remediation.test.ts tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` | **pass** — 47 pass, 0 fail |
| `timeout 180 bunx biome check <17 touched files>` | **0 errors**, 49 pre-existing style warnings (noShadow/noNonNullAssertion); files auto-formatted with `bunx biome check --write` on the four files that had formatter/import-order errors |
| `timeout 180 bun test tests/unit/engine/controlled-drainage-remediation.test.ts` | **1 pre-existing unrelated failure** — “shipped-seed storm wetness reaches the waterlogging band and retention costs yield” expects `free === 1` while the current onset/full constants (0.85/1.0) and 0.10 WFPS relief make it 0.06; not caused by this remediation and not in scope |

### New regression file

`tests/unit/engine/tile-drainage-v6-remediation.test.ts` — 11 tests covering every
implemented finding from `findings-and-fixes.md` (positive and negative paths as
described in that file).

### Files changed in this remediation

- `src/farmbench/engine/tile-drainage.ts` (`repairTileBlowout` clears `trafficabilityGain`)
- `src/farmbench/engine/crop-interventions.ts` (`applyTileRepairCompletion` debits `repairs`)
- `src/farmbench/engine/agronomy-field-weather.ts` (`pondDepthMmForField` passes the current day)
- `src/farmbench/engine/observe-alerts.ts` (blowout alert reports the computed effective throttle)
- `src/farmbench/engine/work-windows.ts` (`trafficEnablingTool`, `trafficabilityEnablingTool`, `WorkWindowOptions`)
- `src/farmbench/engine/work-window-block.ts` (field-aware traffic enabling tool)
- `src/farmbench/engine/contractor-capacity.ts` (`BASE_RATE_CENTS.tiling = 95_000`)
- `src/farmbench/tools/registry/infrastructure.ts` (repair ledger account; seasonal blowout risk; year-aware default id)
- `src/farmbench/tools/registry/observability.ts` (`get_drainage_risk.seasonalBlowoutProbability`)
- `src/farmbench/tools/registry-work-orders.ts`, `registry-work-order-planting.ts`, `registry-work-order-activation.ts` (field-aware traffic enabling tool)
- `src/farmbench/tools/registry/scheduler.ts` (`start_work_order` schema admits `trafficOverride`)
- `src/farmbench/tools/registry/field-work.ts` (`harvest_field` schema admits `trafficOverride`)
- `src/farmbench/tools/input-schema-fallbacks.ts` (audited `trafficOverride` for the five traffic-gated tools)
- `src/farmbench/tools/input-schema-fallbacks.json` (removed ignored `repairCostCents` from `repair_tile`)
- `tests/unit/engine/tile-drainage-v6-remediation.test.ts` (new)
- `tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` (stale TDI-F01 assertion updated)

### lat.md

No `lat.md` claim became false: `lat.md/weather.md`’s claim that a blowout queues a
`repair_tile` work order built with `planOperation`/`createWorkOrder` matches the current
source. `lat check` was not required.

### Stale reference artifacts (not regenerated)

The generated tool API reference under `docs/reference/tools/` (e.g.
`operations-4.json`, `observe-2.json`, `scheduler-2.json`, `field-work-8.json`)
still carries the pre-remediation `get_drainage_status` / `get_drainage_risk`
descriptions and the `start_work_order` / `harvest_field` schemas. Per the
remediation brief these golden/reference artifacts were documented as stale
rather than regenerated.
