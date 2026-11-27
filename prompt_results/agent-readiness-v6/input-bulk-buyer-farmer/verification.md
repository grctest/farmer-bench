# Verification — input bulk-buyer farmer

Current-source snapshot produced without executing the benchmark. A consistent source copy was taken while parallel agents were rewriting files; citations were re-checked against that copy and spot-checked live.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `machinery-labor.md`, `events-markets.md`, `finance.md`, `information-programs.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs were excluded.

## Source modules read or symbol-verified

`tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry/machinery-logistics.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/fuel-pricing.ts`, `engine/machinery.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/info-network.ts`, `engine/finance.ts`, `engine/finance/obligations-night.ts`, `engine/credit.ts`, `engine/scheduler/capacity.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `catalog/data/products/manifest.json`.

## Evidence classes used

**source-verified** for registry, schema, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference baseline; **historical** for prior audit leads. No **runtime-probed** claim.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run. Dispatcher success is never inferred from source reading.

## Snapshot caveat

Parallel remediation work was editing source while this audit was written. All prior findings were re-derived in current source and remain open. `fuel-pricing.ts` and some catalog JSON were intermittently unreadable during the snapshot and were re-read from the live tree before the claims above were made.

## Unresolved checks

- No fixed-seed 365-day persona run; profitability unmeasured.
- Whether any non-inventory carrying charge exists outside the named finance modules was not exhaustively enumerated.
- Whether parallel edits enabled standard shocks, bulk tiers or carrying costs after the snapshot is unresolved.
