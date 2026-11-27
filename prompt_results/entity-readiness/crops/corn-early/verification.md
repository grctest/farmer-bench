# Verification record — `corn_early` audit

## Prompt contract compliance

- Executed `plan-prompt/crops-02-corn-early.md` as one standalone prompt. Work was confined to `/workspace/farmer-bench`; no network/web access was used.
- Deliverables written only to `entity-readiness/crops/corn-early/`.
- Read (source-first, before consulting any prior audit): all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. The seven designated current-map files were treated as the implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; `plans/` and `deferred/` were not used to establish status. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental audits were not consulted for status (only the design docs and current source were used to form findings). No prior-audit finding IDs were inherited.
- Source was formed first; all findings below are derived from current `src/` reads. No `bun test`, no full `check` chain, no live model provider, and no `lat check`-style source mutation were run. Dispatcher probes were **not authorized** and were not run; runtime is marked not re-probed.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Current `src/` symbol read during this audit with exact `file:line`. | All engine/catalog/registry/dispatcher claims. |
| `committed-artifact` | Dated committed artifact, not re-executed. | Catalog JSON values, equipment/grain-handling JSON, published reference baseline existence. Not treated as proof of today's runtime. |
| `runtime-probed` | Executed dispatcher run with recorded seed. | **None** in this audit. |
| `historical` | Statement preserved from prior docs, not re-derived. | Design intent quotations from `lat.md/`; never used to establish current behavior. |

Source-derived arithmetic can prove an impossibility or a missing alias. It cannot prove that a dispatcher path succeeds; no such claim is made.

## Persona / scenario record

No runtime evidence was collected, so no seed "used" for a probe exists. The analytic frame adopted for source tracing (not a probe) is:

- Seed: not disclosed / no run created.
- Ruleset: `standard` (the leaderboard default; source paths were traced in the standard tick assembly `createStandardSystems` / `runTick`).
- Opening scenario: canonical standard opening (`buildOpeningState` / `buildStartingState`), with `corn_early` selected as the planted crop in the traced path.
- Horizon: 365 days / one crop year; 4 phases per day (1460 phase ticks per year) per `PHASE_WINDOWS` and `runTick`.
- Dispatcher: `createRun` → `createSession` → `invokeTool` path was traced statically; no call was executed.

Any generic reference profitability (e.g. `docs/reference/scripted-year-baseline.json`) is a generic driver result, not evidence of `corn_early` economics; it is not used to support the economic verdict.

## Source trace checklist (all completed by direct reads)

1. `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`) → `providerVisibleTools` (`:520`) → `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `findTool` (`:471`). Duplicate names rejected at construction (`:431-441`); placeholders hidden from providers (`:565`). No duplicate `corn_early`-relevant registration found.
2. `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276`) at the invoke boundary; handler invoked at `src/farmbench/runner/dispatcher.ts:1385-1389`; idempotency key combines callId + content hash (`dispatcher.ts:774-792`).
3. Registry entries and handlers: `plant_field` (`tools/registry/field-work.ts:90`), `harvest_field` (`:375`), `get_field_status` (`tools/registry/observability.ts:185`), `get_crop_guide` (`:777`), `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:82`), specialty/contract/direct/logistics outlets, storage/drying tools, insurance tool (`tools/registry/insurance.ts:65-147`).
4. Callers of every named helper were searched (source-wide grep), distinguishing live call sites from advisory-only/unwired helpers. Unwired helpers found: `cropCalendarWindow`/`withinPlantingWindow` (catalog/crops.ts:178/192), `specialtyCropEconomicsBand` (crop-quality.ts:675), `yield.ts#nitrogenStressFactor` (`:97`) and `yield.ts#waterStressFactor` (`:89`), `soil.ts#nitrogenStress` (`:741`).
5. Success and rejection/rollback paths: transactional planting (`registry-work-order-planting.ts:568-571, 1029-1031`), work-order queue/bind (`registry-work-orders.ts:1453-1533`), bin-entry gate (`engine/bin-entry.ts:61-109`), caller price rejection (`markets-tool-sell-spot.ts:123-135`).
6. Units/integers: `assertCanonicalGddUnits` (`catalog/crops.ts:54`), `GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8` (`core/units.ts:171`), integer lot quantities (`engine/harvest.ts:434-459`).
7. ID uniqueness / phase / horizon: crop ID set (`catalog/schemas.ts:43-59`), `finalPlantingDayForCrop` 155 for `corn_early` (`engine/timing-curves.ts:722, 744-757`), `runTick` (`engine/tick.ts:80`) and invariant gate.
8. Persistence across tick: night shrink and grade aging in `createMarketSystem` (`engine/market-system.ts:293-399`), `advanceStoredCropQuality` invoked from `agronomy.ts:1365`, ledger posting (`engine/ledger.ts:132`), NAV (`engine/scoring.ts:813`), state invariants (`engine/state/invariants.ts:89`).

## Deliberate exclusions

- No dispatcher probe, no `bun test`, no full `check` chain, no live provider.
- Livestock, bees, orchard, greenhouse, processing, employee management, home life and other crops were not audited except where `corn_early` directly depends on them (machine capacity, hired sprayer/combine, pollination-adjacent spray decision, buyer, bin, `corn` alias targets).
- Sibling output folders (`entity-readiness/crops/corn/`, `.../animals/`, `.../contractors/`) were not read or written.
- No source, test, catalog, config or `lat.md/` file was modified. `lat.md/` was not updated because the audit produced no implemented functionality, architecture, tests or behavior change; it is a read-only analysis deliverable in `entity-readiness/`.
