# Verification — resilient-power-automation-farmer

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
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/housing.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/carry-over.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/drying.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry/Night/NAV rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1-A16 remediation wave is editing source; findings were re-derived from the tree read for this audit and treated as pending. No source was edited. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; uptime-versus-no-backup NAV counterfactual is unmeasured.
- Whether a concurrent wave aligned fuel burn with cost or exposed capital buckets is unresolved against live source.
- Night automation/carry-over behavior was read in `automation.ts`/`carry-over.ts`, not executed.
- Failed-asset gates across wells, barns and bins were read in `infrastructure-assets.ts`, not exercised.
