# Prompt: The burn-threshold farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md#Cell nutrient and spray health` — the per-cell burn thresholds, how `burnFactorsForSoil` and `sprayDamageForDeposit` keep cell means from reproducing the legacy whole-field burn bug, and how `qDayRollup` aggregates cell quality.
- `lat.md/spatial-internals.md#Level of detail` — how grid fidelity is chosen and when zone/cell data exists at all.
- `lat.md/spatial-realism.md` — when zones and grids materialize (single realism ruleset and data presence).
- `lat.md/simulation.md` — the four-phase clock and tick order that bound when a work order's burn damage is committed.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — which fertilize, spray and zone tools are actually exposed to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what per-cell burn thresholds are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent applies fertilizer and spray through work orders, watches for burn and spray-damage flags, and compares a half-field, high-rate pass against the legacy whole-field result at the same total rate. It does not tune varieties, trade grain, or run livestock — burn-threshold parity is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether the per-cell burn thresholds are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does `get_field_status` or observation expose per-cell nutrient/spray state and cellM, or only whole-field scalars?
2. **Threshold table** — read `spatialNutrientSprayThresholdTable` and compare its N, P/K and spray rows against the legacy whole-field burn triggers.
3. **Burn evaluation** — drive `burnFactorsForSoil` with a half-covered, over-rate pass; do per-cell burns fire at the same severity as the scalar path, or get mean-diluted across unworked cells?
4. **Partial coverage** — verify `workedFraction` is used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells.
5. **Live callers** — find every live caller of `burnFactorsForSoil` and `spatialNutrientSprayThresholdTable`; are they reached from a tool-driven work order or only from tests and benches?
6. **Ruleset gating** — confirm zone/cell overloads are gated on a field carrying both a grid ref and zones, and that this requirement is actually stated in the agent-facing docs, not only the internals docs.
7. **Damage settlement** — does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the per-cell burn-threshold guarantee holds, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** zone/cell overloads are gated only by a grid ref plus zones, so the per-cell burn mechanic may never reach a tool-driven application. Specifically verify:

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil` — find its live callers; is the per-cell burn factor applied to a tool-driven application, or only asserted in tests?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable` — is this table the single authority for the thresholds the legacy scalar path uses, or a parallel unpublished table?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_FLOOR`, `#PK_BURN_RATIO_TRIGGER`, `#SPRAY_OVER_RATE_TRIGGER` — do the constants match the legacy scalar triggers exactly?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`, `#qDayRollup` — does burn damage actually flow into field quality and settlement?
- `src/farmbench/engine/spatial/coverage.ts#workedFraction` — is partial coverage measured so burns are not averaged over unworked cells?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-control timing, irrigation hardware or marketing except where per-cell burn thresholds directly change them. The lens is whether the per-cell burn thresholds are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
