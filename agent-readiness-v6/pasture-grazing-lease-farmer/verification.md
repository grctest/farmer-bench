# Verification — pasture and grazing-lease farmer (v6)

## Docs read

`lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/community-welfare.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/environmental-systems.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/housing.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/parcel-transfers.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/housing-grazing.ts`, `src/farmbench/engine/housing.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-tick-helpers.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/zone-observability.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/types.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and not used as runtime proof. `agent-readiness-v4/pasture-grazing-lease-farmer/` was read after source analysis as a **historical** lead only.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot with pending fixes treated as absent unless visible in cited lines. Unresolved: whether external scenarios seed paddocks, runtime success of field-level grazing, whether paddock intake loss is intended, and persona profitability after the wiring fixes. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
