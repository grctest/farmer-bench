# Verification — harvest-logistics-farmer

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
- `src/farmbench/tools/registry/harvest-logistics.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/harvest-logistics.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`

## Evidence classes used

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel session is editing source under a consolidated A1-A16 remediation plan. That plan is treated as pending: every finding above was re-derived from the tree as read for this audit and mapped to a current symbol. A fix may have landed after this snapshot; downstream consumers must re-open the cited symbols before claiming any item remains open. No source was edited by this audit.

## Unresolved checks

- No fixed-seed runtime dispatcher run: cannot claim a 365-day persona path reaches terminal state without harness faults.
- Persona profitability and the coordination-beats-starvation counterfactual are unmeasured.
- Whether a concurrent remediation wave wired `settleDueContractorBookings` or cart/straw production effects is unresolved against live source.
- Export-schema parity for every alias of `manage_harvest` was checked by reading `fallbackArgKeysFor`, not by executing `exportToolSchemas`.
