# NPC competitor `npc-willow` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-04-npc-willow.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

Catalog row: `npc-willow`, "Willow Creek Apiary", 60 acres, NAV 52,000,000c, crops alfalfa/canola, crew 1, 2 machines, contractor capacity 10%, `conservative` (`src/farmbench/catalog/data/competitors/competitors.json`). The smallest NPC: it books the fewest contractor units but is still a real row in the arena, the elevator queue and the relative-NAV ranking.

Arena evidence is shared and verified for `npc-hansen`: live tick system, opening economics, summary through `get_competitors`, `competitorQueueBuForDay` contention, and 20 bps capacity pricing only while the arena is live.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | row above |
| 2 | Opening economics | Fully functional | `competitorOpeningEconomics` |
| 3 | Arena tick | Fully functional | `advanceCompetitorArenaState` |
| 4 | Capacity priced | Fully functional | 10% contractor share -> smallest booked units |
| 5 | Elevator contention | Fully functional | `competitorQueueBuForDay` |
| 6 | Redaction | Fully functional | public rows |
| 7 | Reachability | Fully functional | `get_competitors` |
| 8 | Scoring effect | Fully functional | relative NAV ranking; arena-live only |
| 9 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CP-N1 (absolute NPC NAV disclosed) applies. The small apiary is still a real arena participant, so "small but real" pressure holds.
Method: [verification.md](verification.md).
