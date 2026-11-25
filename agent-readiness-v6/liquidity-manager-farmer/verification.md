# Verification — liquidity-manager-farmer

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
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/finance.ts`
- `src/farmbench/engine/credit.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/engine/financial-report.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for all registry/Night/ledger/scoring rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel remediation stream is editing source under A1-A16. All findings were re-derived against the tree read for this audit and mapped to current symbols; the plan is treated as pending. No source was edited. Re-open the cited symbols before treating any item as open.

## Unresolved checks

- No fixed-seed dispatcher run; persona solvency and the second tight-window cycle are unmeasured.
- Whether a concurrent wave removed caller-trusted collateral value / self-service lien release / self-attested denial is unresolved against live source.
- Night finance hash order and once-only settlement were verified by reading `createFinanceSystem`/`settlementSweepsNight`, not by executing a Night tick.
- Both NAV bases at terminal state were not observed at runtime.
