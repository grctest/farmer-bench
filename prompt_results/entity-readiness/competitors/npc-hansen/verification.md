# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run (`bun test`, the check chain and live providers
were not invoked).

Recorded probe configuration (definition only): seed `npc-hansen-audit-01`,
ruleset `standard`, opening scenario `standard` 365-day, horizon 365 days,
public dispatcher.

## Source symbol anchors

`Export` column: `n/a` means the symbol is intentionally not exported (tool
name or module-private helper) — not a defect.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` | yes | yes (l.163) | yes | 6 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | yes | yes (l.344) | yes | 7 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` | yes | yes (l.544) | yes | 4 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` | yes | yes (l.26) | yes | 3 | `source-verified` |
| `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` | yes | yes (l.305) | yes | 7 | `source-verified` |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes (l.3211) | yes | 4 | `source-verified` |
| `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` | yes | yes (l.1367) | yes | 5 | `source-verified` |
| `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` (tool name) | yes | yes (l.3064) | n/a — registry tool | 4 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#npcCapacityOccupancyRatio` | yes | yes (l.33) | yes | 2 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#npcCapacityNavAdjustmentForArena` | yes | yes (l.48) | yes | 6 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` | yes | yes (l.359) | yes | 14 | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#elevatorSlots` | yes | yes (private helper) | n/a — module-private | 22 | `source-verified` |
| `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | yes | yes (l.~963) | n/a — module-private | 2 | `source-verified` |

## Source files cited

| File | Present |
|---|---|
| `src/farmbench/engine/competitor-arena.ts` | yes |
| `src/farmbench/engine/facade.ts` | yes |
| `src/farmbench/engine/observe-views.ts` | yes |
| `src/farmbench/engine/observe-alerts.ts` | yes |
| `src/farmbench/engine/scoring.ts` | yes |
| `src/farmbench/engine/systems.ts` | yes |
| `src/farmbench/runner/dispatcher.ts` | yes |
| `src/farmbench/runner/competitors.ts` | yes |
| `src/farmbench/tools/registry/advanced-systems.ts` | yes |
| `src/farmbench/tools/registry/logistics.ts` | yes |
| `src/farmbench/tools/registry/foundation.ts` | yes |
| `src/farmbench/engine/tick.ts` | yes |
| `src/farmbench/engine/state/invariants-advanced-systems.ts` | yes |
| `src/farmbench/catalog/competitors.ts` | yes |
| `src/farmbench/catalog/loader.ts` | yes |
| `src/farmbench/catalog/data/competitors/competitors.json` | yes |

## `lat.md` references

| Reference | Resolved (heading present) | Evidence class |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | `source-verified` |
| `lat.md/tool-plumbing.md` | yes | `source-verified` |
| `lat.md/tools.md` | yes | `source-verified` |
| `lat.md/machinery-labor.md#Contractor capacity` | yes (l.77) | `source-verified` |
| `lat.md/events-markets.md#Supply shocks and competitors` | yes (l.39) | `source-verified` |
| `lat.md/marketing-channels.md#Elevator and freight` | yes (l.77) | `source-verified` |
| `lat.md/enterprise-economics.md#Ancillary income` | yes (l.9) | `source-verified` |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes (l.37) | `source-verified` |
| `lat.md/scoring.md` | yes | `source-verified` |
| `lat.md/tool-domains.md` | yes | `source-verified` |

## Witness chain (source-verified, not runtime-probed)

1. **Exposure.** `TOOL_REGISTRY` (registry.ts) contains one `get_competitors`
   entry (advanced-systems.ts l.3064, `phase: '*'`, `domain: 'competitors'`,
   read-only), admitted by `providerVisibleTools` and exported by
   `exportToolSchemas`; also listed in `EXPANSION_TOOL_NAMES`.
2. **Availability.** `availableToolsForState` admits it in all four phases and
   the reflection window (no `available`/`prerequisite` predicate);
   `normalizeToolArgKeys` + `validateToolArgs` accept `{}`.
3. **Dispatch.** `invokeTool` → `invokeToolCore` → handler returns the same
   state, `code: 'OK'` (no mutation, no idempotency side effect).
4. **Engine.** `get_competitors` reads `publicCompetitorRows`, `shareArenaCapacity`,
   `clearSharedMarket`, `relativeNavRanking`, `competitorArenaSummary` and
   `contractorContext` — all pure projections of `state.competitors`.
5. **Tick.** `createCompetitorSystem` is installed by `createStandardSystems`
   (systems.ts) and both `endPhase` (facade.ts) and `createSession`
   (dispatcher.ts); `runTick` asserts the exact system set and order.
   `advanceCompetitorArenaState` is deterministic and idempotent for a given
   completed clock.
6. **Effect.** `competitorQueueBuForDay` subtracts the pooled NPC occupancy
   (4,000/5,000 bu/day under the shipped catalog) from
   `receivingCapacityBu`; `schedule_delivery` refuses overload with `SLOT_FULL`
   and a `nextAvailableDay`; `get_elevator_matrix` / `remainingReceivingBu`
   show the same free capacity.
7. **Settlement.** `scoreFarmRun` and `navFor` apply a −16 bps terminal NAV
   adjustment derived from 0.80 occupancy; no arena ⇒ adjustment 0 (identical).
8. **Observation.** `get_observation` exposes an `elevator` slice naming
   `get_elevator_slots`; the "fully booked" alert exists but is unreachable in
   the shipped catalog (NH-L1).

## Summary

| Check | Result |
|---|---|
| Source symbol anchors | 13 checked, 0 missing |
| Cited source files | 16 checked, 0 missing |
| `lat.md` references | 10 checked, 0 unresolved |
| Unexported anchors that are defects | 0 |
| Open findings | 1 High, 1 Medium, 2 Low |
| Runtime probes | 0 (not authorized) |
| Overall verdict | **Partially functional** (source-only) |

## What a runtime probe would still need to prove

Not claimed in this pass: a fixed-seed public-dispatcher run that (a) opens
with the arena, (b) advances across the 365-day horizon, (c) observes the
SLOT_FULL refusal and next-available-day recovery, and (d) shows terminal
`scoreFarmRun` NAV reflecting the −16 bps occupancy adjustment with an
identical no-arena control.
