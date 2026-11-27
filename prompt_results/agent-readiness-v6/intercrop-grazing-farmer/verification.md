# Verification — intercrop-grazing-farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken during the audit because parallel agents were actively rewriting files; all citations were re-checked against that copy and spot-checked against the live tree.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `crops.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `finance.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `scheduler.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/intercropping.ts`, `tools/registry-work-orders.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/intercropping.ts`, `engine/grazing.ts`, `engine/housing-grazing.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick.ts`, `engine/agronomy.ts`, `engine/soil.ts`, `engine/nutrient-recommendations.ts`, `engine/crop-nutrients.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/opening-scenarios.ts`, `core/calendar.ts`, `core/rng.ts`.

## Evidence classes used

**source-verified** for registry, schema, dispatcher, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run. Dispatcher success is never inferred from source reading; stage verdicts describe wiring and state effects only.

## Snapshot caveat

Parallel A1–A16 remediation work was editing source while this audit was written. Findings were re-derived from the snapshot and spot-checked live; the work-order gate in `terminate_intercrop` is present in current source and contradicts the earlier historical description of a direct path. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Whether a `terminate_cover` order can be bound for a companion field through any other registration than `createTerminateWorkOrder` was not exhaustively enumerated.
- Whether parallel edits changed `intercropAlerts`, `coverPaddockFor`, or the enabling gate after the snapshot is unresolved.
- Spray/termination interactions with zoned fields were read, not exercised.
