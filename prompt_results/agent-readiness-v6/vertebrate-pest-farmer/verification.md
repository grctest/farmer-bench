# Verification — vertebrate-pest-farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `precision-agronomy.md`, `crops.md`, `community-welfare.md`, `finance.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/wildlife.ts`, `tools/registry/community.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/wildlife.ts`, `engine/community.ts`, `engine/agronomy.ts`, `engine/scouting.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `core/rng.ts`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the lens baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never inferred from source reading.

## Snapshot caveat

Parallel remediation work was editing source while this audit was written. Prior findings were re-derived, not inherited, and two were closed in current source. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Whether `file_complaint` settlement updates standing on the same tick as an alert was read, not executed.
- Whether parallel edits changed seam activation, freshness windows or status payloads after the snapshot is unresolved.
