# NPC competitor `npc-orchard` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-02-npc-orchard.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog row: `npc-orchard`, "Orchard Ridge", 180 acres, NAV 165,000,000c, crops pumpkin/corn_early, crew 2, 3 machines, contractor capacity 20%, `balanced` (`src/farmbench/catalog/data/competitors/competitors.json`).

Shared-arena evidence is identical to `npc-hansen`: the tick system is assembled into the run, `competitorOpeningEconomics` seeds the row, `competitorArenaSummary` is exposed through `get_competitors`, and `competitorQueueBuForDay` reserves NPC bushels at the elevator. Capacity is priced into scoring at `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` bps only while the arena is live.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above; distinct small-horticulture flavour |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` |
| 4 | Capacity priced | Fully functional | 20% contractor share -> booked units |
| 5 | Elevator contention | Fully functional | `competitorQueueBuForDay` |
| 6 | Redaction | Fully functional | public rows; no hidden sale price |
| 7 | Reachability | Fully functional | `get_competitors` |
| 8 | Scoring effect | Fully functional | relative NAV ranking, arena-live only |
| 9 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CP-N1 (absolute NPC NAV disclosed in the tool row) applies to all four NPCs.
Method: [verification.md](verification.md).
