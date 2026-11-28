# Verification — Biosecurity and reportable-disease farmer

## Evidence labels

- **source-verified**: read directly from current `src/` during this audit. All material claims below use this label.
- **committed-artifact**: dated committed evidence (`CHANGELOG.md`, `lat.md/*`) consulted as context only, not proof of runtime behavior.
- **historical**: a prior report's claim, re-checked; status never inherited from it.
- **runtime-probed**: none. No fixed-seed dispatcher probe, `bun test`, check chain, CLI dispatch or live model provider was run (no operator authorization).

## Source files read (source-verified)

- `src/farmbench/engine/livestock-disease.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-detail-tick.ts`
- `src/farmbench/engine/livestock-cohorts.ts`
- `src/farmbench/engine/livestock-reportable.ts`
- `src/farmbench/engine/livestock-movements.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/predation.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/herd-health.ts`
- `src/farmbench/tools/registry/predation.ts`

## Committed artifacts consulted (dated evidence, not proof of today's behavior)

- `CHANGELOG.md` (Unreleased remediation entries)
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- Focused domain docs named by the prompt; `README.md`

## What was explicitly NOT re-probed

No runtime success is claimed. Dispatcher validation/normalization/idempotency, work-order activation, scheduler/Night execution and cash/NAV posting were verified by reading handlers and their callers only; a second-cycle or full-365-day fixed-seed run was not executed. Economic viability is therefore not established for this persona by any seed.

## Source-derived limits and arithmetic

Where a bound exceeds the horizon or a helper has no caller, that is established from source (e.g. a staleness window or a dead helper) and labeled source-verified; no dispatcher outcome is inferred from it. The published reference year is a committed artifact and is unprofitable on its published seeds; it does not prove this persona.

## Files rewritten in this audit

- `README.md`, `findings-and-fixes.md`, `verification.md`, and 7 stage documents in `prompt_results/agent-readiness-v6/biosecurity-disease-farmer/`.

No source, test, catalog, config, `lat.md/`, prompt, golden or reference artifact was modified.
