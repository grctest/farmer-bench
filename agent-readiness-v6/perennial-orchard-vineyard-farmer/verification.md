# Verification — perennial orchard / vineyard farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `crops.md`, `crop-operations.md`, `land-water.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `simulation.md`, `season-workflows.md` scope notes. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/crop-valuation.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/tick.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: all verdicts, evidence chains, and findings (traced in current source).
- **committed-artifact**: `README.md`/`CHANGELOG.md` statements on partial benchmark status and product-decision debt.
- **historical**: prior `agent-readiness*` material was not consulted for authority in this audit.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, fixed-seed dispatcher runs, or live model providers were executed. Seed 1 is a documentation header only, not an executed run.

## Caveats and unresolved checks

- A parallel session is applying a consolidated A1–A16 remediation plan; this is a source snapshot. Any mapped fix must be re-verified against live source before being treated as open or closed.
- Dispatcher success, exact schema validation outcomes, and fixed-seed profitability were not re-probed; the bearing-age impossibility is arithmetic from source, not a runtime claim.
- F17-01 needs a product decision (fast-bearing profile or multi-year scoring); F17-02 needs an engine change; both remain unresolved in this snapshot.
