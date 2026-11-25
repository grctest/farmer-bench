# Verification — variety-selection-farmer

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
- `lat.md/machinery-labor.md`
- `lat.md/compliance-trade.md`
- `lat.md/marketing-channels.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `lat.md/validity-evidence.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read (or symbol-verified in current tree)

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-zones.ts`
- `src/farmbench/engine/varieties.ts`
- `src/farmbench/catalog/varieties.ts`
- `src/farmbench/engine/input-market.ts`
- `src/farmbench/engine/specialty-contracts.ts`
- `src/farmbench/engine/soil-grading.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-valuation.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry, schema, handler, engine, settlement and invariant rows; **committed-artifact** for `input-schema-fallbacks.json` and the published reference baseline; **historical** for v4 `V-03`/`V-04`/`V-06` leads, all independently re-derived. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; every stage verdict is limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1–A16 remediation wave was editing source while this audit was written. Findings were re-derived from the tree read here and treated as pending; a mapped plan action may have closed an item after this snapshot. No source, test, catalog, config or `lat.md/` file was modified. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; variety-fit persona profitability and terminal-state arrival are unmeasured.
- `rankVarieties` arithmetic and `varietyOrderAvailability` window were read, not executed.
- Whether the concurrent wave merged engine/catalog ranking, published ranking inputs, or added a planted-refuge gate is unresolved against live source.
- Deposit/refund, strike and short-fill behaviour were read in `input-market.ts`, not exercised across a delivery tick.
