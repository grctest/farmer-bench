# Prompt: The integrated two-enterprise farmer (cross-domain seams)

You are auditing FarmBench for agentic readiness under **one narrow scenario: a farmer running exactly two linked enterprises** — for example a cattle-and-crop loop (forage → herd → manure → fields), or a bee-and-crop loop (pollination → crop yield → honey). The point is to test a *moderate* scope: narrower than the whole farm, but wide enough that two domains must interact through shared seams. The purpose is to find out whether the integration works end-to-end through the public tool surface over a full 365-day season — not whether each domain works alone.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Forage enterprise, Intercropping, Nutrients, Soil amendments; `lat.md/crop-operations.md` — nutrient settlement.
- `lat.md/livestock.md` — Apiary/pollination, Herds, Dairy; `lat.md/livestock-systems.md` — Nutrition, Housing and grazing, Welfare.
- `lat.md/environmental-systems.md` — Manure application/storage; `lat.md/state-seams.md` — per-domain state modules.
- `lat.md/state-model.md` — Active domains; `lat.md/simulation.md` — tick ordering and invariants.
- `lat.md/scheduler.md` — work orders shared across domains; `lat.md/tool-catalog.md` — cross-domain groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a two-enterprise loop is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running both enterprises profitably. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Choose one linked pair — cattle + crop forage, or bees + crop pollination — and carry it through: produce/share feed or pollination, manage the partner enterprise, return manure/honey, and sell both outputs. Do not add a third enterprise, processing line, or managerial layer.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_herd_status`/`get_apiary_quality`, `get_profit_levers`, observation alerts for both domains.
2. **Shared input** — `manage_forage`/`manage_pasture` hay into the ration path, or `manage_bees place` into `pollinationFactor`; check that the receiving domain actually reads it.
3. **Partner enterprise work** — feeding, care, health, work orders and capacity for the second domain; does the shared scheduler prioritize correctly between the two?
4. **Return flow** — `manage_manure` haul/compost/apply → soil nutrients, or honey harvest/grading → sale lot; is the flow a real state mutation or only a notice?
5. **Work-order interaction** — competing `plant_field`/`harvest_field` and livestock chores; `get_action_capacity`, carry-over, overdue auto-cancel; does one domain starve the other?
6. **Sales** — both outputs settle to cash through their proper tools without cross-contaminating lots.
7. **Profit and invariants** — both domains coexist all season without invariant failures, and a fixed seed ends profitable.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/forage.ts` (`baleForage`, `forageCoverDays`, `setForageBudget`), `src/farmbench/engine/livestock-ration.ts` (`evaluateRation`), `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `src/farmbench/engine/bees.ts#pollinationFactor`/`effectiveHives`, `src/farmbench/engine/agronomy.ts#fieldPestQuality` — the shared input is read by the receiving domain.
- `src/farmbench/engine/manure-application.ts`, `manure-storage.ts#applyFinishedCompost`, `soil-amendments.ts#applySoilAmendment`, `src/farmbench/tools/registry/manure-storage.ts#manage_manure`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` — return flow reaches soil/inventory.
- `src/farmbench/engine/scheduler/index.ts#runScheduler`, `scheduler/work-orders.ts`, `scheduler/capacity.ts`, `scheduler/carry-over.ts`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — both domains advance each tick and share capacity without divergence.
- `src/farmbench/engine/active-domains.ts`, `src/farmbench/engine/state/invariants.ts` and per-domain invariant modules, `src/farmbench/engine/observe.ts#buildObservation` — dual-domain state is valid and legible.
- `src/farmbench/tools/registry/markets.ts#sell_spot`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/engine/storage-logistics.ts` — separate lots settle independently.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not add a third enterprise or deep managerial hierarchy; the focus is the seam between two domains. Household, succession, and retirement tools remain out of scope.

## 6. Deliverables

Create a new folder named `agent-readiness/integrated-two-enterprise-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
