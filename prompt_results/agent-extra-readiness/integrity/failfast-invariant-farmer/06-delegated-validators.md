# Delegated validators

## Scope

Check whether domain validators are actually invoked on every tick, tool commit and persisted read, not only on a subset.

## What works

- **One hub, 85 delegated domains.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) iterates the fixed `STATE_INVARIANT_DOMAINS` list; the seed-1 `stateInvariantVerdicts` probe reports **85** domains, all passing on a fresh state (P6). The list covers schema/clock/ids/non-negatives/memory/finance/insurance/land/leases/crop-animal-care/drainage/history/harvest-summary/delegation/farm-plan/imagery/land-enterprise/programs/incident/security/value-added/operations-log/livestock/poultry/predation/apiary/food-safety/events/market/futures/elevator/storage/structures/ledger/compliance/waste/scheduled/aid/work-orders/soils/field-chemical/crop-stands/community/standing-reload/subscriptions/forage/consultation/advice/manure/water-ops/shop/market-rhythm/greenhouse/harvest-logistics/herd-work/care-ledgers/certifications/sensing-marketing-water/foundation/advanced-systems/grid-quality/extended-sub-seams/infrastructure/bin/drying/dryer/harvest-log/upkeep/coop/work-order-coverage.
- **Tool commits:** every non-read-only tool result runs the full hub (`dispatcher.ts:1660`, P2).
- **Persisted reads:** every `parseSnapshotRow` runs the full hub (`snapshot-storage.ts:378`, P4).
- **Ticks:** Night-close `runTick` runs the full hub (`tick.ts:122`), and the scheduler system calls the full hub on every tick (`scheduler/index.ts:1601`, P3b). `applyEffects` also calls the hub after applying effects (`engine/effects.ts:117`), and `facade.createRun/endPhase/applyFieldZones/scenario.buildStartingState` call it too.
- **Per-domain isolation for diagnostics.** `stateInvariantVerdicts` (line 264) runs each domain in isolation and reports `{domain, ok, error}`; the game UI uses it (`_elysia/app/src/routes/runs.ts:942,1073`, `sessions/observation.ts:9499`).

## What is broken or missing for an AI agent

- **`runTick`'s own gate is partial by design (F2).** Only the summary tier runs on non-Night ticks (`tick.ts:109`), and the facade sets `validate=false` outside Night (`facade.ts:335`). The scheduler's hub call closes much of the gap, but systems after `scheduler` (agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance) are not hub-checked until the summary tier or Night. P3b confirms that `runTick` with no systems and `validate:false` accepts a deep violation.
- **`stateInvariantVerdicts` is advisory-only.** It is a diagnostic view for the dashboard, not a gate; that is the correct design, but note that the only per-domain visibility is outside the benchmark attempt surface.
- **Optional seams are validated only when present**, as documented in `lat.md/invariants.md`; a state missing a seam passes trivially. This is intentional (standard hashes stay frozen) but means a caller cannot infer "all domains checked" from "no throw" for absent systems.
- **No proof of exhaustive seam coverage.** The 85 domains cover the seams named in `invariants.md`; this audit did not enumerate every `ExtendedFarmSystems` key against the list (the prompt's scope is the hub seam, not every domain). A missing key would pass silently unless a test catches it.

## Fix

- Wire `validateAlways` into benchmark runs (see F5) and/or call `assertStateInvariants` after each system in the `runTick` loop when validation is requested, so all 85 domains run after every system mutation rather than only after the scheduler/Night.
- Add a compile-time/test coverage check that every key of `ExtendedFarmSystems` maps to a validator (or a documented exemption) — `invariants.ts` already comments this requirement.

## Status

- Evidence: `source-verified`, `runtime-probed` (P6, P3b), `lat.md/invariants.md#Invariant hub`.
- Outcome: **pass on tool/persisted boundaries; partial on mid-tick systems (F2)**.
