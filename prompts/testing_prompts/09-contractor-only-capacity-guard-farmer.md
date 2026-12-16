# Testing prompt: The contractor-only capacity-guard farmer

This is **not** a conventional production strategy. It is a capacity-guard test: the agent owns no machinery and must get all field work done through contractor booking. The question is whether contractor capacity, quoting, reputation, cancellation, and scheduler capacity actually form a usable alternate path.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Contractor capacity, Acquisition and auctions, Machinery wear/fuel.
- `lat.md/scheduler.md` — Capacity, Scheduling loop, Work orders, Carry-over.
- `lat.md/community-welfare.md` — Counterparty reputation and neighbour standing.
- `lat.md/events-markets.md` — Market rhythm and service prices; `lat.md/finance.md` — posting and payables.
- `lat.md/tool-catalog.md` — machinery/markets tool groups.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what constrains custom work.

## 2. Test objective

Adopt the perspective of an agent with zero owned machines: get a full season of planting, spraying and harvesting done by booking contractors, honouring quoted rates and non-overlapping windows, cancelling at least one booking to observe the penalty, and checking whether reputation changes available capacity. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Quote and book** — `get_contractor_rate`, `hire_contractor`, `bookContractor` crew-day pool, non-overlapping windows, `applyContractorBookings` postings.
2. **Capacity** — `get_action_capacity` and `schedulableCrewSlots` reflect contractor slots, not owned machines; truck-slot bounds still apply.
3. **Cancellation** — `cancel_contractor_booking` charges `cancellationPenaltyCents` once and frees capacity.
4. **Reputation** — `reputationAdjustedContractorCapacityPct` changes capacity after standing moves; `get_reputation` shows it.
5. **Work-order completion** — custom-hire work orders settle into crop state through the same handler as owned-machine work.
6. **Dead end check** — is any operation impossible without an owned machine even when contractor capacity exists?
7. **Profit** — does a fixed-seed season clear contractor quotes and remain viable?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/contractor-capacity.ts` (`bookContractor`, `contractorPoolCrewDays`, `contractorQuotedRateCents`, `applyContractorBookings`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct`), `src/farmbench/tools/registry/machinery/hire-contractor.ts#hire_contractor`/`src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking`, `src/farmbench/tools/registry/markets.ts#get_contractor_rate`.
- `src/farmbench/engine/scheduler/capacity.ts` (`phaseCapacity`, `availableCrewHours`, `schedulableCrewSlots`, `overheadReserveHoursForState`), `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- `src/farmbench/engine/reputation.ts` (`adjustReputation`, `reputationPriceMultiplier`, `reputationTermsMultiplier`), `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `src/farmbench/tools/registry/community.ts`.
- `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/tools/registry/machinery.ts#get_machinery_status`, `src/farmbench/engine/observe.ts#buildObservation` (`pendingInputs`, capacity view).
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/tools/registry.ts#availableToolsForState` — booking tools expressible with real arguments.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not buy machinery to work around a capacity dead end; record it as a finding instead.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/contractor-only-capacity-guard-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per capacity area, citing the relevant `lat.md` docs and source files, recording observed slot counts, quotes, and penalties, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
