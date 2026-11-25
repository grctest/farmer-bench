# Verification — lime-ph-farmer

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
- `lat.md/enterprise-economics.md`
- `lat.md/crops.md`
- `lat.md/precision-agronomy.md`
- `lat.md/crop-operations.md`
- `lat.md/finance.md`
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
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts`
- `src/farmbench/tools/registry/observability-variable-rate.ts`
- `src/farmbench/tools/registry-work-order-lime.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/soil-grading.ts`
- `src/farmbench/engine/soil-test.ts`
- `src/farmbench/engine/soil-variable-rate.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/nutrient-demand.ts`
- `src/farmbench/engine/crop-nutrients.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry, schema, handler, engine, settlement and invariant rows; the three-season staleness bound is **source-verified arithmetic** from current constants; **committed-artifact** for the fallback JSON and published reference. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; every stage verdict is limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1–A16 remediation wave was editing source while this audit was written. Findings were re-derived from the tree read here and treated as pending; a mapped plan action may have closed an item after this snapshot. No source, test, catalog, config or `lat.md/` file was modified. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; corrected-pH persona profitability is unmeasured.
- Soil-test turnaround/nitrate-credit arithmetic was read, not executed.
- A three-season staleness cycle was not executed; its impossibility within the horizon is derived from constants, not observed.
- Whether the concurrent wave changed the spreader gate or staleness constant is unresolved against live source.
