# Verification — solo DIY farmer (v6)

## Documents read

- `prompts/04-solo-diy-farmer.md` (full).
- Non-test `lat.md/*.md`, notably `machinery-labor.md`, `scheduler.md`, `simulation.md`, `runner-internals.md`, `community-welfare.md`, `tools.md`, `tool-domains.md`, `tool-catalog.md`, `crops.md`, `livestock.md`, `crop-operations.md`, `finance.md`, `finance-night.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `engine/clock.ts#PHASE_WINDOWS`, `runner/phase-controller.ts#parseSleepRequest`, `#MAX_END_DAY_TRANSITIONS`, `runner/dispatcher.ts#invokeToolCore`, `#clampSleepToHorizon`, `tools/registry/clock.ts#clockToolEntries`, `tools/registry/labor.ts#laborToolEntries`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry/finance.ts`, `tools/registry/animal-care.ts`, `engine/wellbeing-system.ts`, `engine/owner-exposure.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/carry-over.ts`, `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`, `engine/observe.ts`, `engine/profit-opportunities.ts`, `engine/species-husbandry.ts`, `engine/care.ts`, `engine/livestock-sale-gate.ts`, `engine/market-sale-paths.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/tick.ts`, `runner/scripted.ts`.
- Prior `agent-readiness-v5/solo-diy-farmer/` and `v4` consulted only after current-source analysis, as leads.

## Evidence classes used

- **source-verified** for findings and evidence-chain rows; symbols confirmed in the current tree.
- **committed-artifact** for the published scripted-year baseline; read, not recomputed.
- **historical** for reused prior IDs only after independent confirmation.
- Nothing labelled **runtime-probed**.

## Explicit non-execution

No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No repository file outside `agent-readiness-v6/solo-diy-farmer/` was modified.

## Source-snapshot caveat

Uncommitted `src/` changes (dispatcher, observe-alerts, profit-opportunities, run-config, scripted driver, new `enabling-tool-integrity.ts`) indicate active concurrent remediation. Findings reflect the working tree at read time; re-check live source before treating them as open.

## Unresolved checks

- No fixed-seed solo season was executed; terminal-day horizon behavior, owner-hour totals and NAV remain unobserved here.
- Several prior capability-bypass findings were re-checked and appear closed in current source; they were not re-reported.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
