# Verification — regenerative no-till / cover-crop farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `crops.md`, `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `environmental-systems.md`, `enterprise-economics.md`, `scheduler.md`, `simulation.md`, `state-seams.md`, `marketing-channels.md`, `finance.md`, `scoring.md`, `state-model.md`, `invariants.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/engine/tillage-policy.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/field-history.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/crop-plan.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/intercropping.ts`, `src/farmbench/tools/registry/soil-amendments.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: all verdicts, evidence chains, and F22-01.
- **committed-artifact**: README/CHANGELOG framing of the scripted driver and amendment inflation remediation.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may change these paths after this snapshot; re-check live source.
- F22-01 remains unresolved; regenerative profitability was not measured and no runtime effect on grade/yield is claimed.
