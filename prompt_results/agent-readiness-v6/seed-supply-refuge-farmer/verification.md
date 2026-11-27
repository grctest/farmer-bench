# Verification — seed-supply-refuge-farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `finance.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/specialty-contracts.ts`, `engine/systems.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `catalog/data/products/manifest.json`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never inferred from source reading.

## Snapshot caveat

Parallel remediation work was editing source while this audit was written. Prior findings were re-derived, not inherited; two were closed in current source. The supply-shock catalog JSON was unreadable during part of the snapshot due to transient filesystem I/O errors; the ruleset gate in `systems.ts` was verified directly instead.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Full enumeration of supplier policies/shock rows was limited by transient I/O on catalog data.
- Whether parallel edits added a refuge document or standard shock option after the snapshot is unresolved.
