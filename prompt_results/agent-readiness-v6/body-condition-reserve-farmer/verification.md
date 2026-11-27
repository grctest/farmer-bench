# Verification — body-condition and reserve farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md`, `community-welfare.md`, `finance.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/animal-care.ts`, `tools/livestock/livestock.ts`, `tools/registry/foundation.ts`, `tools/registry-work-order-forage.ts`, `tools/livestock/registry-livestock-depth.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/livestock-depth.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock.ts`, `engine/livestock-nutrition.ts`, `engine/forage.ts`, `engine/systems.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/zone-observability.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `engine/state/invariants-extra.ts`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never inferred from source reading.

## Snapshot caveat

Parallel remediation work was editing source while this audit was written. Prior BC-01 was re-derived and closed; remaining findings were re-derived, not inherited. Re-open the cited symbols before treating an item as open.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Whether a condition factor exists in a sale path outside `registry-livestock-depth` was not exhaustively enumerated.
- Whether parallel edits added standard-detail tier projection or a counterfactual after the snapshot is unresolved.
