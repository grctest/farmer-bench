# Verification — tile-drainage-farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `land-water.md`, `crops.md`, `weather.md`, `finance.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `environmental-systems.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/field-work.ts`, `tools/registry/infrastructure.ts`, `tools/registry/water-operations.ts`, `tools/registry/observability.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`, `engine/water-operations.ts`, `engine/agronomy.ts`, `engine/soil.ts`, `engine/work-windows.ts`, `engine/infrastructure-assets.ts`, `engine/automation.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/scoring-nav-helpers.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-sensing-marketing-water.ts`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never claimed from source reading.

## Snapshot caveat

Parallel remediation work was editing source while this audit was written. Prior findings were re-derived, not inherited; two were closed in current source. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Whether any non-registered helper binds repair orders was not exhaustively enumerated.
- Whether parallel edits populated the declared observation fields after the snapshot is unresolved.
