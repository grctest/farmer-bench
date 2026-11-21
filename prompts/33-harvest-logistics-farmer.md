# Prompt: The harvest-logistics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-operations coordinator** whose edge is logistics — grain-cart assignment to stop combine starvation, booked custom crews in non-overlapping windows, and straw-fate calls for residue and nutrient accounting. The purpose is to find out whether this narrower harvest-coordination tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Harvest logistics (grain carts, custom crews, straw fate).
- `lat.md/machinery-labor.md` — Contractor capacity (booking, cancellation, reputation), Machinery wear, Fuel and logistics.
- `lat.md/crops.md` — Yield and harvest (what the logistics must protect).
- `lat.md/scheduler.md` — Capacity and work-order scheduling interplay.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — harvest-logistics and contractor tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a coordinated harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tightly coordinated harvest and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent assigns grain carts to keep combines fed, books custom harvest crews without overlap, sets straw fate per field, and pays fuel and wear honestly. It does not tune combine settings, dry grain, market, or sell services to neighbours — coordination is the whole edge, and unlike the custom-hire operator it buys coordination for its own acres rather than selling it.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_action_capacity`, `get_machinery_status`; does the agent see cart capacity, crew availability, and harvest readiness?
2. **Grain carts** — cart assignment and combine-starvation estimates from cart capacity.
3. **Custom crews** — booking priced windows, non-overlap enforcement, cancellation penalties.
4. **Standing effects** — reputation-adjusted contractor capacity and its feedback on future bookings.
5. **Straw fate** — bale/chop/graze records per field and their residue/nutrient accounting.
6. **Cost settlement** — fuel burn, wear, crew bookings posting to the ledger without breaking the scheduler.
7. **Profit** — does a fixed-seed 365-day year reward coordinated harvests and punish starved combines and late cancellations, or is logistics cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/harvest-logistics.ts#` (`assignGrainCart`, `bookCustomCrew`, `setStrawFate`), `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` (`manage_harvest`).
- `src/farmbench/engine/contractor-capacity.ts#` (`bookContractor`, `contractorPoolCrewDays`, `contractorQuotedRateCents`, `applyContractorBookings`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct`).
- `src/farmbench/engine/machinery.ts#` (`machineFuelBurnL`, `applyMachineWear`), `src/farmbench/engine/reputation.ts#` (`adjustReputation`, `recordSaleReputation`), `src/farmbench/engine/scheduler/capacity.ts` — capacity interplay between carts, crews, and work orders.
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/tools/registry.ts#providerVisibleTools` — are cart, crew, and straw arguments expressible by a native tool caller?
- `src/farmbench/engine/observe.ts#buildObservation` — do cart coverage, crew windows, and straw records surface with enabling tools before the combine starves?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit combine tuning, drying, marketing, or selling custom work to others except where a coordination decision directly changes them. The lens is whether harvest coordination is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/harvest-logistics-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
