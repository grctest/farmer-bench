# Stage 1 — Opening

Does the arena get created once, at run open, from the catalog definitions and
the shared seed, for every competitor?

## Outcome

**Fully functional (source-verified).** The arena is built at run open by
`createRun` (`src/farmbench/engine/facade.ts`), which calls
`createCompetitorArenaState(catalog.competitors, options.seed)` when a competitor
catalog is loaded and competitors are not disabled. Each definition is seeded
exactly once through `competitorOpeningEconomics` and its elevator units are
derived through `competitorBookedUnits`.

## Evidence matrix

| Field | Detail |
|---|---|
| Public tool / action | None kindled at open; opening values are first observed through `get_competitors` (domain `competitors`, `phase: '*'`, `readOnly: true`, order 112), `get_shared_market` (order 136), `get_elevator_slots` (order 137) |
| Registration / availability predicate | `advancedSystemsToolEntries` registers `get_competitors`; `foundationToolEntries` registers `get_shared_market` and `get_elevator_slots`. All are phase `'*'`, read-only, and invoke only read state. |
| Handler | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` → `publicCompetitorRows`, `competitorArenaSummary`, `relativeNavRanking`; `src/farmbench/tools/registry/foundation.ts#invokeE2` (`get_shared_market`, `get_elevator_slots`) → `sharedMarketReport` / `elevatorSlotReport` |
| Engine mutation | `src/farmbench/engine/facade.ts#createRun` (lines ~200–207): `state.competitors = createCompetitorArenaState(catalog.competitors, options.seed)` |
| Exact symbols | `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState`, `competitorOpeningEconomics`, `competitorBookedUnits`, `competitorBookedUnitsForPct`, `competitorElevatorQueueUnits`, `elevatorSlots` |
| Scheduler / Night caller | No Night caller: opening is a `createRun` step, not a tick; a restored run keeps its persisted arena (`restoreRun` deep-clones state). |
| Persisted state and invariants | `state.competitors` (`CompetitorArenaState` in `src/farmbench/engine/state/advanced-systems-state.ts`, re-exported by `state/types.ts`): `sharedMarketId`, `competitors[]` (`NpcCompetitorState`), `elevatorSlots[]` (`SharedElevatorSlotState`), `lastUpdateYearIndex`, `lastUpdateDay`. `assertCompetitors` in `src/farmbench/engine/state/invariants-advanced-systems.ts` enforces unique competitor ids, positive acres, bounded standing, unique slot ids, `bookedUnits <= capacityUnits`, and a valid date. |
| Observation / alert | No opening alert. The observation `elevator` slice (see stage 4) exposes slots, owners and `bookedUnitsByOwner` from field 1. |
| Ledger / NAV settlement | None at open. At settlement, the pooled occupancy ratio prices the terminal NAV adjustment (stage 5). |
| Evidence class | `source-verified` |

## Seed arithmetic (catalog, current data)

`src/farmbench/catalog/data/competitors/competitors.json` defines four
competitors: `npc-hansen` (contractor 35%), `npc-orchard` (20%),
`npc-prairie` (55%), `npc-willow` (10%). Total NPC contractor share = 120%.

- `competitorBookedUnits` per competitor against `ELEVATOR_DAILY_CAPACITY_UNITS = 5000`:
  1750 + 1000 + 2750 + 500 = 6000.
- `competitorElevatorQueueUnits` reserves the farm's equal participant slot
  (`floor(5000 / (4 + 1)) = 1000`), so the pool is capped at **4000** bu/day per
  slot.
- `npcContractorSharePct(arena, 100)` = round(120 / 220 × 10 000) / 100 =
  **54.55%**.
- The seven-day slot window is `SLOT-<year>-<day>`; the same pooled 4000
  `bookedUnits` is written on each slot.

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass — no shadow actor; every competitor row, its contractor share and its elevator booking are published |
| Reachable | Pass — `createRun` builds the arena whenever a competitor catalog is present |
| Executed / Effective / Settled | Covered in stages 2–5 |

## Findings touched

- **NPC-01** (High): the opening contractor share is computed and published, but
  the immediate booking path does not consume it. See [03-contention.md](03-contention.md).
- **NPC-03** (Medium): `standing` is seeded here and never advanced.

---

## Implementation status (2026-12-31)

Stage 1 remains **fully functional**. NPC-01 and NPC-03 are closed in the
current tree; opening values are unchanged and competitor `standing` now
advances only after opening via the daily tick.
