# Zone-commit farmer — readiness audit index

Scope: one narrow systems lens — **do per-zone effects compose exactly once into the whole-field multiplier?** An agent-planted persona drives a seeded (`--seed 1`) 365-day farm through the public tool surface, completes a field work order zone by zone, watches the whole-field multiplier, and attempts to retry a completion. The audit checks only whether zone composition is live, observable and correct through four phases and a season. Farm profitability, nutrient/market tech trees, home life and succession are out of scope.

## Probe setup

All observed results were produced by executing the repository with `bun` from `/workspace/.tools` (the default `bun` on PATH is broken). No live model provider was invoked. `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-06` was exported for every run. `node_modules` was verified first by `bun run farmbench smoke --seed 1`. Probe scripts were written to `/tmp/opencode/probe-operations-06/` and import the live tree by absolute path; no mirror was needed — every probe parsed and ran cleanly against the workspace (concurrent edits by other processes did not affect these files). No `src/`, `tests/` or `lat.md/` file was modified.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment check | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, no-op clock; not a scored run |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 8a648f99…`, `navCents: 19359296`; standard ruleset, no zones |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | completes; `harvestedCropLots: 1`, `cropSaleRevenueCents: 671688`, 364 egg lots |
| Reference baseline check | `grep 'ruleset' docs/reference/scripted-year-baseline.json` | `"ruleset": "standard"` — no zone commits in the published artifact |
| Orientation probe | `orientation.ts` (`createRun` seed 1, `createSession`, `invokeTool get_observation`) | realism field has exactly one zone `Z-01` (40 ac); observation keys contain no `coverage`/`multiplier`; `obsMentionsMultiplier: false`, `obsMentionsCoverage: false`; zone tools are `get_zone_detail`, `get_zone_alerts`, `get_management_zones` |
| Schema probe | `schema2.ts` (`fallbackArgKeysFor('start_work_order')`) | `zones/zoneId/machineId/operator` are present in the hand-written schema (`additionalProperties: false`) |
| Dispatcher probe | `dispatcher.ts` (`start_work_order` → `activate_work_order` → `end_phase` ×N) | zoned till order created, activated on `chisel_plow_12ft`, completed in 2 phase advances; `committedZones: ['Z-01']`, `zoneProgress: {Z-01:100}`, `coverage.doneAcres: 40`; **no** `commit_zone`/apply-zone tool exists; terminal orders filtered from observation (`workOrderCount: 0`) |
| Composition probe | `composition.ts` (`createWorkOrder(till, zones=[20,20])` → `applyZoneCompletion` + `commitZone`) | residue `1000 → 707.1 → 500.0` composes to the conventional legacy whole-field `500`; idempotent re-commit returns identical state ref; partial zone (`40%`) throws `cannot commit incomplete zone`; `applyZoneCompletion` leaves caller `committedZones` empty; DE fertilize re-entry nitrate `50 → 162 → 274` (double-applies) |
| Hardcoded-factor probe | `final.ts` + `weed.ts` (reduced-till / medium-weed contrasts) | zoned till `500` vs legacy whole-field `650` (reduced tillage, `residueRetention 0.65`); zoned weed `0.15` vs legacy `0.2175` (weeder, medium weeds) — composition mismatch |
| Zone-detail probe | `final.ts` (`get_zone_detail field_id=F-001 zone_id=Z-01`) | `ok: true` but `progress: {}`, no coverage state, no multiplier; grid cell count 161800 |
| Dead-helper probe | `grep isOrderCoverageComplete` across `src/`, `scripts/`, `tests/` | only the definition at `work-orders.ts:940`; no caller |

## Stage documents

1. [Orientation](01-orientation.md) — zone coverage and the field multiplier before commit.
2. [Zone factor](02-zone-factor.md) — what `zoneFactor` actually computes and where it is fed.
3. [Completion](03-completion.md) — `applyZoneCompletion` folding exactly one zone into field state.
4. [Idempotency](04-idempotency.md) — retrying a completion, and where the stamp is really set.
5. [Partial coverage](05-partial-coverage.md) — refusing a commit until coverage is fully applied.
6. [Composition](06-composition.md) — does the whole-field multiplier equal the documented composition?
7. [Spatial health](07-spatial-health.md) — per-zone nutrient/spray health committed once only.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed year evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `applyZoneCompletion` hardcodes the legacy factors (`0.5/0.9/0.7`), so zoned composition is wrong for reduced/strip/ridge tillage and off-label weed passes (`500` vs `650`; `0.15` vs `0.2175`).
2. **High** — `applyZoneCompletion` never stamps idempotency (`void commitZone`); the same unstamped order re-applies residue `707 → 500` and reports `committed: true`.
3. **Medium** — the agent cannot see zone coverage or any field multiplier before/after commit, and no public tool exposes a retry, so the persona's core observation cannot be performed through tools.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/spatial-realism.md#Field zones`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/simulation.md#Phase clock`.
