# Agent-readiness audit — The NPC-competitor benchmark farmer

**Audit target:** the narrow production strategy in which an AI agent runs a full
365-day FarmBench season while four scripted NPC competitors consume the shared
elevator slots and contractor capacity, and the agent tries to beat their
published NAV and standing.

**Report folder:** `prompt_results/agent-readiness-v6/npc-competitor-benchmark-farmer/`
(overwritten on this re-run; no other report folder was written).

**Method:** source-first. Current `src/farmbench` files and catalog data were read
directly. Design intent was taken only from the non-test Markdown directly under
`lat.md/` plus root `README.md` / `CHANGELOG.md`; `plans/`, `deferred/` and
`lat.md/tests|cache` were not used for current status. Prior audits under
`prompt_results/` were consulted only as historical leads after current findings
were formed. **No tests, no check chain, no live model provider and no fixed-seed
dispatcher probe were run** (operator prohibition). All evidence is therefore
**source-verified** or **committed-artifact**; no row is `runtime-probed`.

## Persona / run frame (recorded before findings)

| Field | Value |
| --- | --- |
| Seed | `'7'` (fixed, deliberately not the seed-1 reference) |
| Ruleset | `realism_v1` — the default passed to `catalogSystemOptions` in `runner/dispatcher.ts#createSession` (line 439) and `engine/facade.ts#endPhase` (line 305) |
| Opening | `standard` — `engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` (line 23), the unmodified canonical opening |
| Horizon | 365 days / 4 phases / 1,460 ticks (`README.md` line 13; `season/manager.ts#SEASON_HORIZON_DAYS`) |
| Competitor model | Scripted actors driven only by `catalog/data/competitors/competitors.json` and the shared seed; they never read live farm state, private archives, another competitor's state or a random stream (`engine/competitor-arena.ts` header lines 1–7; `lat.md/runner-internals.md` line 61) |
| Runtime evidence | **Not re-probed.** No dispatcher probe, no test, no provider call. Static symbol/file evidence only. |

The seed/horizon are a *frame for reading the source*, not a profitability claim.
No claim that this strategy is profitable is made or implied; the audit tests
whether the operational loop exists at all.

## Evidence legend

- **source-verified** — derived from current `src/farmbench` source or current catalog data read in this audit.
- **committed-artifact** — a committed doc/config artifact (catalog JSON, `lat.md`, `CHANGELOG.md`, `README.md`); dated evidence, not proof of today's runtime.
- **runtime-probed** — observed by executing code. **None in this report.**
- **historical** — a prior audit used only as a lead; cannot establish current status.

## Stage verdicts (section 3 of the prompt)

| # | Stage | Verdict | Gate summary |
| --- | --- | --- | --- |
| 1 | Opening | **Fully functional** | Exposed / Reachable / Executed-once / Settled all pass; opening economics seeded from catalog + shared seed. |
| 2 | Tick | **Fully functional** | Live `TickSystem` `competitors` is assembled in both session paths and ordered after `supplyShocks`; repeated clock is a no-op; invariants forbid negative/over-booked slots. |
| 3 | Contention | **Partial** | Elevator occupancy genuinely constrains the delivery gate; **contractor contention is published but not applied** (F109-01), and the shared basis is published only (F109-03). |
| 4 | Choice | **Partial** | `get_elevator_matrix` / `get_elevator_slots` give a route-around, but per-buyer `remainingCapacityBu` ignores NPC occupancy while the gate enforces it (NPC-02); arena is statically saturated (F109-05). |
| 5 | Reporting | **Fully functional** | Relative rank is a read-only `get_competitors` field; official board and rankability gates consume only scored attempt manifests. |

## Findings summary

| ID | Severity | Title | Current symbol owner |
| --- | --- | --- | --- |
| F109-01 / NPC-01 | **High** | NPC contractor-capacity contention published but not applied | `engine/contractor-capacity.ts#bookContractor`, `runner/competitors.ts#shareArenaCapacity`, `tools/registry/foundation.ts#sharedMarketReport` |
| F109-03 | **Medium** | NPC supply does not move the shared basis in any settlement path | `runner/competitors.ts#clearSharedMarket`, `tools/registry/logistics.ts#deriveBuyerTerms` |
| F109-05 | **Medium** | Shared elevator is permanently saturated; contention is static | `engine/competitor-arena.ts#elevatorSlots` / `#competitorBookedUnits` |
| NPC-02 | **Low** | Buyer remaining-capacity readout ignores NPC elevator occupancy that the booking gate enforces | `tools/registry/logistics.ts#remainingReceivingBu` / `#receivingDestinationCapacities` / `getElevatorMatrixTool` |
| F109-04 | **Low** | `FarmState.contractorCapacityPct` has no writer; farm share is derived from a constant | `runner/competitors.ts#shareArenaCapacity` (caller `advanced-systems.ts:2982`) |
| F109-06 | **Low** | `farmBookedUnits` mirror is never released after delivery | `tools/registry/logistics.ts#withFarmSlotReservation`, `engine/competitor-arena.ts#elevatorSlots` |
| F109-07 | **Low** | Design doc names a no-caller runner helper as the live tick authority | `lat.md/runner-internals.md:59–61`, `runner/competitors.ts#advanceCompetitorArena` |

Counts: **Critical 0 · High 1 · Medium 2 · Low 4** (7 total).

Resolved items from the prior audit are **not** re-reported as open; see
`findings-and-fixes.md#Resolved-since-prior-audit` and `verification.md`.

## Document index

- `01-opening.md` — Opening stage.
- `02-tick.md` — Tick stage.
- `03-contention.md` — Contention stage.
- `04-choice.md` — Choice stage.
- `05-reporting.md` — Reporting stage.
- `findings-and-fixes.md` — ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit.
- `verification.md` — traceability, method, labels, probes skipped, re-audit guard.
