# Verification — forage and hay enterprise farmer

## Documents read

Non-test `lat.md/`: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, plus `crops.md`, `crop-operations.md`, `livestock-systems.md`, `livestock.md`, `information-programs.md`, `weather.md`, `environmental-systems.md`, `scheduler.md`, `simulation.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `scoring.md`, `state-seams.md`, `invariants.md`, `tool-plumbing.md`, `navigation.md`. Root `README.md` and `CHANGELOG.md`.

Source modules traced: `src/farmbench/tools/registry-work-order-forage.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ JSON), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/forage-constants.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/types.ts`. Every cited path/symbol was confirmed present in the current tree.

## Evidence classes used

- **source-verified**: verdicts, evidence chains, and F23-01.
- **committed-artifact**: README/CHANGELOG statements on forage work-order settlement and `sell_forage`.
- **historical**: prior audits not used as authority.

No claim is **runtime-probed**.

## Not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher runs, or live providers. Seed 1 is a documentation header only.

## Caveats and unresolved checks

- Parallel A1–A16 remediation may change these paths after this snapshot; re-check live source.
- F23-01 remains unresolved; Night lab-resolution order was verified by source call sites only, not runtime. Hay-season profitability was not measured.
