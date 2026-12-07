# NPC competitor `npc-prairie` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-03-npc-prairie.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog row: `npc-prairie`, "Prairie Grain Partners", 1,120 acres, NAV 780,000,000c, crops corn/soybean, crew 5, 9 machines, contractor capacity 55%, `aggressive` (`src/farmbench/catalog/data/competitors/competitors.json`). This is the largest and most aggressive NPC, so it books the most contractor units and elevator volume in the shared arena.

The arena evidence is shared and verified for `npc-hansen`: live tick system, opening economics, summary through `get_competitors`, and `competitorQueueBuForDay` elevator contention. `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` prices NPC capacity into scoring only when the arena is live.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` |
| 4 | Capacity priced | Fully functional | 55% contractor share -> largest booked-units share in `bookedUnitsByOwner` |
| 5 | Elevator contention | Fully functional | `competitorQueueBuForDay` |
| 6 | Redaction | Fully functional | public rows |
| 7 | Reachability | Fully functional | `get_competitors` reports the queue and enabling tool |
| 8 | Scoring effect | Fully functional | relative NAV ranking; arena-live only |
| 9 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CP-N1 (absolute NPC NAV disclosed) applies; and note CP-N2: the `aggressive` behaviour is catalog metadata - its concrete effect on arena actions should be visible to the agent if it changes pressure materially (not verified this session).

Method: [verification.md](verification.md).
