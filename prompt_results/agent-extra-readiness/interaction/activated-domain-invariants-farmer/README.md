# Activated-domain invariants farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season that activates only real optional domains — farm, livestock, apiary, bees, machinery, storage, manure, aquaculture — and checks, per domain, whether a validator, a visible opportunity and a night effect exist. This is a domain-conditional coverage audit, not a generic invariant/observability audit.

## Overall verdict: PARTIAL — validators and opportunities exist per domain; night automation coverage is not domain-conditional

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) has validators for all eight real domains (aquaculture inline in `assertExpansionState`). `visibleProfitOpportunities` recomputes from live state on every call and has a live prompt caller. But `runNightAutomations` (`src/farmbench/engine/automation.ts#runNightAutomations`) branches on rule kinds and assets, not on active domains, so domain activation alone adds no standing night effect there; domain night effects come from separate tick systems. Opportunity gating is also loose (`digester` and `pond` levers appear without the corresponding assets).

Evidence classes: **source-verified** (symbol bodies/caller chains) and **runtime-probed** (seed-1 Node 26 type-stripping + Bun I/O shim; no Bun binary). No full 365-day domain-activation run was executed.

## Stage documents

`01-orientation.md` through `08-evidence-and-settlement.md`, plus `findings-and-fixes.md`. Stage 6 (`06-per-domain-seam-matrix.md`) is the central coverage matrix.

## Design docs read

`README.md`; `lat.md/invariants.md#Invariant hub`; `lat.md/state-model.md#Active domains`; `lat.md/tools.md#Observations`; `lat.md/scheduler.md#Standing night automations`; `lat.md/simulation.md#Farm state and invariants`. No `plans/`, `deferred/` or test-doc folders were read.
