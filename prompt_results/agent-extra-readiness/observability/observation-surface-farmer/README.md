# Observation-surface farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season, reading each phase's observation and cross-checking it against underlying state — herd/crew readiness, pending inputs, cash flow and active domains must be visible and name an enabling tool.

## Overall verdict: MOSTLY WORKS — the observation is broad and fresh, but some actionable slices lack enabling tools and some domain slices are implicit

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) projects fields, herds, apiary, ponds, coop, storage, capacity, notices, cash flow, pending inputs, readiness, opportunities and alerts. `get_observation` calls it directly (no stale cache). Gaps: `pendingInputs` entries carry no `enablingTool`, the opportunity cap is 8 while docs say 4, and some active domains (bees distinct from apiary, machinery, manure) have no first-class observation slice — they appear only via alerts/capacity.

Evidence classes: **source-verified** and **runtime-probed** (seed-1 Node 26 type-stripping + Bun I/O shim; no Bun binary).

## Stage documents

`01-tool-exposure.md` … `08-evidence-and-settlement.md`, plus `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/tools.md#Observations`; `lat.md/runner-internals.md#Observation and result caching`; `lat.md/state-model.md#Active domains`. No `plans/`, `deferred/` or test-doc folders were read.
