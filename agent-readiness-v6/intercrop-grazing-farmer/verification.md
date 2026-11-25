# Verification — intercrop-grazing-farmer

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
- `lat.md/livestock-systems.md`
- `lat.md/livestock.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/environmental-systems.md`
- `lat.md/finance.md`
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
- `src/farmbench/tools/registry/intercropping.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/engine/intercropping.ts`
- `src/farmbench/engine/grazing.ts`
- `src/farmbench/engine/housing-grazing.ts`
- `src/farmbench/engine/livestock-reserves.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/nutrient-recommendations.ts`
- `src/farmbench/engine/crop-nutrients.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry, schema, handler, engine, herd/settlement and invariant rows; **committed-artifact** for the fallback JSON and published reference; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; every stage verdict is limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1–A16 remediation wave was editing source while this audit was written. Findings were re-derived from the tree read here and treated as pending; a mapped plan action may have closed an item after this snapshot. No source, test, catalog, config or `lat.md/` file was modified. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; companion-herd persona profitability is unmeasured.
- Rest/regrowth, feed-reserve depletion and mortality arithmetic were read, not executed.
- Whether the concurrent wave added enabling tools to intercrop alerts, dynamic rest regrowth inputs, or a live manure-handling caller is unresolved against live source.
- Year-boundary companion timestamps were read as arithmetic, not exercised across a tick.
