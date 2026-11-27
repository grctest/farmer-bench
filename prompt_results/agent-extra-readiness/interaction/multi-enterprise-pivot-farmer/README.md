# Multi-enterprise pivot farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season, recording a whole-farm plan, pivoting through concrete purchases (`buy_livestock`, `manage_bees establish`, `buy_machine`, `buy_land`), then re-baselining the plan. The lens is whether domain growth, a fixed tick-system set and clean re-baselining are live through the public tool surface.

## Overall verdict: PARTIAL — pivot and re-baseline are live; "land grows a domain" is false

Domains grew from `[farm, livestock, machinery, storage]` to `[farm, livestock, apiary, bees, machinery, storage]` under a fixed-seed dispatcher probe, and an amended plan superseded the original with `revision: 1`. However, `buy_land` cannot grow `activeDomains` because no `land` domain exists in `src/farmbench/engine/active-domains.ts#activeDomains`, and `domainCapabilityMap` has no `bees`, `farm` or `land` entry. System-set invariance holds structurally (domain activation does not feed `createStandardSystems`).

Evidence classes: **source-verified** (symbols/callers) and **runtime-probed** (fixed-seed Node 26 type-stripping probe with a Bun I/O shim; no Bun binary in the tree). Probe commands and outputs are summarized in stage 8.

## Stage documents

1. `01-orientation.md`, 2. `02-plan-baseline.md`, 3. `03-pivot-via-real-tools.md`, 4. `04-domain-growth.md`, 5. `05-system-set-invariance.md`, 6. `06-state-validity.md`, 7. `07-re-baselining.md`, 8. `08-evidence-and-settlement.md`, 9. `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/runner-scripts.md#Whole-farm planning and budgeting`; `lat.md/state-model.md#Active domains`; `lat.md/simulation.md#Tick ordering`, `#Farm state and invariants`; `lat.md/tools.md#Observations`. No `plans/`, `deferred/` or test-doc folders were read.
