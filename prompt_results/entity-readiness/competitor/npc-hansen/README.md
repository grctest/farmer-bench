# NPC competitor `npc-hansen` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-01-npc-hansen.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json`): `npc-hansen`, "Hansen Family Farm", 640 acres, starting NAV 420,000,000c, crops corn/soybean/winter_wheat, crew 3, 6 machines, contractor capacity 35%, `conservative`.

The arena is real, not a decorative list: `createCompetitorSystem` is assembled into the run's systems (`src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`), `advanceCompetitorArenaState` runs each tick, `competitorArenaSummary` is spread into `get_competitors`, and `competitorQueueBuForDay` feeds elevator scheduling (`src/farmbench/tools/registry/logistics.ts:479,570`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above, distinct id and behaviour |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` (line 57) seeds NAV, cash and booked units |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` (259) called by the tick system |
| 4 | Capacity priced | Fully functional | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20`; `competitorBookedUnits` (34) and `bookedUnitsForContractorPct` derive booked units from `contractorCapacityPct` |
| 5 | Elevator contention | Fully functional | `competitorQueueBuForDay` reserves NPC bushels against the daily elevator cap in logistics |
| 6 | Redaction | Fully functional | `get_competitors` description states no hidden NAV or sale price; rows carry public standing fields (`publicCompetitorRows`, 181) |
| 7 | Reachability | Fully functional | `get_competitors` in `advancedSystemsToolEntries` reports the queue and enabling tool |
| 8 | Scoring effect | Fully functional | relative NAV ranking computed beside the farm (`relativeNavRanking`), NPC capacity priced only when the arena is live; absent arena is bit-identical |
| 9 | Profit/invariants | Not established | NPC pressure changes farm economics; the magnitude needs a seeded run |

## Findings

No material finding. Note CP-N1: the tool row discloses absolute `navCents` and `cashCents` for each NPC - useful standings, but if the design intends only relative rank, that is more than needed. Method: [verification.md](verification.md).
