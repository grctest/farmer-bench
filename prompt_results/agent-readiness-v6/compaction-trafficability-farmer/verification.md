# Verification — compaction-trafficability-farmer

Current-source snapshot produced without executing the benchmark.

## lat.md documents read

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md` (implementation-map context)
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/crops.md`
- `lat.md/land-water.md`
- `lat.md/enterprise-economics.md`
- `lat.md/weather.md`
- `lat.md/crop-operations.md`
- `lat.md/scheduler.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read (or symbol-verified in current tree)

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/water-operations.ts`
- `src/farmbench/tools/registry/work-windows.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/soil-grading.ts`
- `src/farmbench/engine/tile-drainage.ts`
- `src/farmbench/engine/tillage-policy.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`

## Evidence classes used

**source-verified** for registry, schema, handler, engine, settlement and invariant rows; **committed-artifact** for the fallback JSON and published reference; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; every stage verdict is limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1–A16 remediation wave was editing source while this audit was written. Findings were re-derived from the tree read here and treated as pending; a mapped plan action may have closed an item after this snapshot. No source, test, catalog, config or `lat.md/` file was modified. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; wait-versus-go and drainage ROI are unmeasured.
- `field.trafficable` initialisation and the absence of a recomputation pass were confirmed by global search, not by runtime observation.
- Wet-compaction thresholds were read in `soil-grading.ts`, not executed.
- Whether the concurrent wave introduced a dynamic trafficability or WFPS pass is unresolved against live source.
