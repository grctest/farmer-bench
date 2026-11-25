# Verification — contract-derivatives-marketer-farmer

Current-source snapshot produced without executing the benchmark.

## lat.md documents read

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/crop-operations.md`
- `lat.md/crops.md`
- `lat.md/machinery-labor.md`
- `lat.md/scheduler.md`
- `lat.md/community-welfare.md`
- `lat.md/finance.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `lat.md/validity-evidence.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read (or symbol-verified in current tree)

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/market-rhythm.ts`
- `src/farmbench/tools/registry/market-sale-redirect.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/marketing-contracts.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/options.ts`
- `src/farmbench/engine/negotiation.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/market-rhythm.ts`
- `src/farmbench/engine/marketing-plan.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`

## Evidence classes used

**source-verified** for registry/Night/settlement rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. Nothing is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1-A16 remediation stream is editing source; findings were re-derived from the tree read for this audit and treated as pending. No source was edited. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; contract/option cycle profitability and sale-outlet parity are unmeasured.
- Whether a concurrent wave added a physical-hedge gate or a market-quote requirement is unresolved against live source.
- Night mark/margin ordering was verified by reading `createMarketSystem`/`finance-system.ts`, not by executing a Night tick.
- Forecast replay scoring was read in `marketing-plan.ts`/`info-economy.ts` but not executed.
