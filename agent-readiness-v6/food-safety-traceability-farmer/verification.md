# Verification — food-safety-traceability-farmer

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
- `src/farmbench/tools/registry/w3-read-tools.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/value-added-processing.ts`
- `src/farmbench/engine/postharvest.ts`
- `src/farmbench/engine/elevator.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/verification.ts`
- `src/farmbench/engine/chain-audit.ts`
- `src/farmbench/engine/operations-log.ts`
- `src/farmbench/engine/lifecycle-chains.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`

## Evidence classes used

**source-verified** for registry/gate/Night/settlement rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. Nothing is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, runtime probe, or live model provider was run. Dispatcher success is never claimed from source reading alone; all execution-stage verdicts are limited to source-verified wiring and state effects.

## Snapshot caveat

A parallel A1-A16 remediation wave is editing source; findings were re-derived from the tree read for this audit and treated as pending. No source was edited. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed dispatcher run; blocked-versus-clean cycle cash and NAV are unmeasured.
- Whether a concurrent wave fixed residue draw stability, gate ordering, processed withdrawal matching or chain-audit status is unresolved against live source.
- Buyer-test lot stability was read in `residueTestOutcome`, not executed across two days.
- `cleanAuditCreditCents` scoring effect was read in `stewardshipSignals`, not observed in a run.
