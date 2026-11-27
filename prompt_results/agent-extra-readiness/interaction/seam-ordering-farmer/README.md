# Seam-ordering farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, focused on one question — do same-tick producers run before consumers in the canonical system order? Scope is limited to that ordering seam; farming profitability, home life and succession are out of scope.

## Overall verdict: BROKEN (guarantee violated; deterministic but stale-by-one-tick)

The published producer-before-consumer guarantee is contradicted by the live order. `scheduler` occupies slot 3 and `agronomy` slot 4 in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`), and `runTick` iterates systems in that array order. The scheduler therefore reads `field.trafficable` written by the *previous* tick's agronomy pass, not the value agronomy writes later in the same tick.

Evidence classes:
- **Source-verified**: symbol bodies, live-caller chains, and exact read/write sites cited below.
- **Runtime-probed**: fixed-seed Node 26 type-stripping probes with a Bun I/O shim (no Bun binary in this tree). Probe transcripts are summarized in `08-evidence-and-settlement.md` and `verification.md` is not requested by this prompt; probe details live in the stage docs.

## Stage documents

1. `01-orientation.md` — cross-system state visible to the agent before/after a tick.
2. `02-canonical-order.md` — `CANONICAL_SYSTEM_ORDER` and the producer-before-consumer claim.
3. `03-tick-driver.md` — `runTick` live callers and order enforcement.
4. `04-producer-system.md` — `createAgronomySystem` trafficability write.
5. `05-consumer-system.md` — `runScheduler` trafficability reads.
6. `06-same-tick-dependency.md` — constructed dependency and observed staleness.
7. `07-determinism-replay.md` — seed-addressed determinism vs semantic staleness.
8. `08-evidence-and-settlement.md` — fixed-seed probe evidence.
9. `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes.

## Key design docs read

`README.md`; `lat.md/simulation.md#Tick ordering`, `#Determinism`, `#Phase clock`; `lat.md/architecture.md#Rulesets and comparability`, `#Run lifecycle`; `lat.md/scheduler.md#Scheduling loop`; `lat.md/tools.md#Observations`. No `plans/`, `deferred/`, or `lat.md/tests/**` docs were read.
