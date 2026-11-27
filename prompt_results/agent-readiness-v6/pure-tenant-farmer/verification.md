# Verification — pure tenant farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `enterprise-economics.md`, `compliance-trade.md`, `information-programs.md`, `crops.md`, `crop-operations.md`, `scheduler.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `season-workflows.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/land-auctions.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/lease-shared.ts`, `src/farmbench/engine/leases.ts`, `src/farmbench/engine/parcel-transfers.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/state/land-state.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/observe.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: verdicts, evidence chains, and both findings (traced through the handler and Night caller).
- **committed-artifact**: README/CHANGELOG statements on caller-trusted settlement remediation elsewhere and the scripted driver.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may close mapped findings after this snapshot; re-check live source.
- F20-01 and F20-02 remain unresolved in current source; the cash-mint is a code-trace conclusion, not a runtime observation.
- Tenant profitability and the zero-owned-acre opening path were not executed.
