# Verification — beneficial-insects-farmer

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
- `lat.md/precision-agronomy.md`
- `lat.md/crops.md`
- `lat.md/compliance-trade.md`
- `lat.md/finance.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/simulation.md`
- `lat.md/scoring.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read (or symbol-verified in current tree)

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/greenhouse.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/engine/beneficials.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/greenhouse-climate.ts`
- `src/farmbench/engine/protected-cultivation.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/core/rng.ts`

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the fallback JSON and lens-counterfactual baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; every stage verdict is limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1–A16 remediation wave was editing source while this audit was written. Findings were re-derived from the tree read here and treated as pending; a mapped plan action may have closed an item after this snapshot. No source, test, catalog, config or `lat.md/` file was modified. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; beneficial-release persona profitability is unmeasured.
- Suppression math (`MIN_SUPPRESSION`, strongest-efficacy min) was read, not executed.
- Whether the concurrent wave changed `fieldPestSuppression` aggregation, added discovery reads, or pruned expired releases is unresolved against live source.
- Spray-expiry and greenhouse disease-factor interaction were read across modules, not exercised across a season.
