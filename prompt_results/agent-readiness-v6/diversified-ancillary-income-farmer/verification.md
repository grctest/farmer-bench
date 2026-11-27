# Verification — diversified / ancillary-income farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `enterprise-economics.md`, `land-water.md`, `environmental-systems.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `scoring.md`, `marketing-channels.md`, `events-markets.md`, `crops.md`, `livestock-systems.md`, `state-model.md`, `state-seams.md`, `invariants.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/ancillary-income.ts`, `src/farmbench/engine/non-crop-insurance.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/land-enterprises.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: all verdicts, evidence chains, and findings.
- **committed-artifact**: README/CHANGELOG statements about the scripted driver and settlement fixes.
- **historical**: prior audit material not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may close mapped findings after this snapshot; re-check live source.
- Night caller status was established by source grep only; no runtime confirmation of settlement order.
- F18-01 and F18-02 remain unresolved in this snapshot; economic viability of the persona was not measured.
