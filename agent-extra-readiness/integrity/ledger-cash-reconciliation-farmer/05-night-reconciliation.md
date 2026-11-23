# Stage 5 — Night reconciliation

## Question

At day close, does batched finance settlement leave cash equal to the ledger sum, and is that the point where reconciliation is actually checked?

## Intended contract (docs)

`lat.md/finance.md#Night settlement:13-17` and `lat.md/finance-night.md` describe a fixed order of Night subsystems whose order is run identity. `lat.md/invariants.md:5` says invariants run "on every validated tick and on every persisted read, making corruption fail fast." `lat.md/simulation.md#Tick ordering:17` says `runTick` checks invariants after systems.

## What works

- `src/farmbench/engine/finance-system.ts#createFinanceSystem:75-126` runs the full Night chain (insurance, payroll, leases, tax, transfers, compliance, interest, sweeps, covenants) and is gated to `clock.phase === 'night'` (`:85-87`).
- `src/farmbench/engine/tick.ts#runTick:72-98` runs systems in canonical order then calls `assertStateInvariants` (`:94-96`) when `options.validate` is true (default `true`, `:59-60`).
- `--seed 1` full-season probe: all 1460 `endPhase` ticks completed, 393 ledger postings, `mismatches: 0`, final `finance.cashCents = 8240845 = ledger cash`. Night close reconciles in the no-op engine-driven year.

## What is broken or missing for an AI agent

- **The default path suppresses the tick check on non-night phases.** `src/farmbench/engine/facade.ts#endPhase:232-288` computes `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')` (`:266-268`) and passes it to `runTick` (`:286`). The comment at `:228-230` states this is intentional for performance. With default settings (`FARMBENCH_VALIDATE` unset → `validateAlways:false`, `settings.ts:159`), morning/afternoon/evening ticks skip `assertStateInvariants` entirely.
- **Night is the only catch-up point.** The `--seed 1` hub-timing probe shows a +1 cent desync is accepted by `endPhase(morning)` (`accepted; stillDesynced=true`) but rejected by `endPhase(night)` (`throw: ledger cash must equal the finance cash balance`). So "fail fast" means "fail at the next Night close", up to a full day later.
- `FARMBENCH_VALIDATE=always` is an operator env var (`settings.ts:159`), not a tool the agent can invoke, so an agent cannot tighten the cadence mid-season.

## Fix

Stop overriding `runTick`'s validation on interactive phases (or at minimum run the cheap ledger/cash subset every tick), and add the same guard at the dispatcher boundary. Keep the full O(state) scan at Night close if needed for performance, but do not skip the cash equality.

## Evidence citations

`lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`, `lat.md/invariants.md`, `lat.md/simulation.md#Tick ordering`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:75-126`; `src/farmbench/engine/facade.ts#endPhase:232`, `:228-230`, `:266-268`, `:281-287`; `src/farmbench/engine/tick.ts#runTick:72-96`; `src/farmbench/settings.ts:159`; `--seed 1` `evidence/full-season-seed1.json`, `evidence/hub-timing-seed1.json`.
