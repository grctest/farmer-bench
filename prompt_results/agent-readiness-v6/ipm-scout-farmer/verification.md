# Verification — ipm-scout-farmer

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
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/info-records.ts`
- `src/farmbench/tools/registry/field-work-advisory.ts`
- `src/farmbench/tools/registry/field-work-resistance.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/work-order-label-checks.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/scouting.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/agronomy-spray-efficacy.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/beneficials.ts`
- `src/farmbench/engine/harvest.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry/threshold/gate/settlement rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1-A16 remediation wave is editing source; findings were re-derived from the tree read for this audit and treated as pending. No source was edited. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; restraint-versus-calendar-versus-no-treatment NAV counterfactual is unmeasured.
- Whether a concurrent wave unified the two scouting thresholds is unresolved against live source.
- Degree-day/leaf-wetness arithmetic was read in `pests.ts`, not executed.
- Beneficial expiry and spray disruption were read in `beneficials.ts`, not exercised across a season.
