# Verification — beneficial-insects-farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `precision-agronomy.md`, `crops.md`, `compliance-trade.md`, `finance.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/field-work.ts`, `tools/registry/greenhouse.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/beneficials.ts`, `engine/pests.ts`, `engine/agronomy.ts`, `engine/greenhouse-climate.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/application-constraints.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `core/rng.ts`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the lens baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never claimed from source reading alone.

## Snapshot caveat

A parallel remediation wave was editing source while this audit was written. Prior H/M findings were re-derived rather than inherited; three were closed in current source. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Whether active pest ids are available at the exact `createAgronomySystem` call site was read, not executed.
- Spray-expiry and greenhouse disease interactions were traced across modules, not exercised across a season.
- Whether parallel edits changed suppression aggregation or the greenhouse counter after the snapshot is unresolved.
