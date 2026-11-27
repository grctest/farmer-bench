# Verification — integrated two-enterprise farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `crops.md`, `crop-operations.md`, `livestock.md`, `livestock-systems.md`, `environmental-systems.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scheduler.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/engine/active-domains.ts`, `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants-livestock.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/tools/registry-work-order-forage.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/manure-application.ts`, `src/farmbench/engine/manure-storage.ts`, `src/farmbench/tools/registry/manure-storage.ts`, `src/farmbench/tools/registry/manure.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: all verdicts, evidence chains, and findings.
- **committed-artifact**: README/CHANGELOG framing of the scripted driver and remediation state.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may change these seams after this snapshot; re-check live source.
- F19-01 and F19-02 remain unresolved. Cross-domain profitability was not measured; no runtime proof of changed production/cash is claimed.
