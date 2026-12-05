# Stage 1 — Orientation (weed)

Tools: `get_field_status` (observability.ts:458), `scout_field` (field-work.ts:643), `scout_field_visit focus=weed` (info-economy.ts:581), `get_scouting_history` (:691).

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | get_field_status publishes weed seedbank/resistance/carryover alerts (lat crops.md Soil; observe-alerts.ts weed alerts :2103+); scout_field returns weedLadder cost-ordered with catalog/constants source + note "scouting itself charges no weed tool cost" (field-work.ts:901-914) |
| Registration | phase `*` reads; scout_field `*`, visit `*` |
| Handler/mutation | scout_field writes field.scoutingHistory (free, see 40 M-40-1); visit focus=weed truth = {weedPressure, weedSeedbank: field.weedSeedbank??0} (scouting.ts:87-91), noise abs SD 0.08/0.06 (:153-156), paid 1500+25/ac + hours |
| Night caller | Night agronomy advances seedbank/carryover every tick (agronomy.ts:1371-1387); projectWeedSeedbank advisory via observe-alerts.ts:2121 (L-41-3 resolved: wired to status read, writes no seedbank) |
| Persisted | field.weedSeedbank, field.herbicideCarryover, field.weedResistance stamp; history slice 12 |
| Observation | buildObservation alerts from weedStageFromSeedbank + sprayResistanceDecision (lat crops.md); carryover alert message (observe-alerts.ts:2163) |
| Ledger/NAV | n/a reads; paid visit posts cash |
| file:symbol | observability.ts get_field_status; scouting.ts#scoutingTruth; soil.ts#projectWeedSeedbank:1273; observe-alerts.ts weed alerts |
| Evidence | source-verified |
| **Gate verdict** | **Partial** — seedbank/carryover/resistance visible before a pass, but get_scouting_history reads only the paid-visit info store (40 M-40-1 applies), and scout weedPressure is seeded pestPressureComponents.weeds (agronomy.ts:879-885), not a direct seedbank read except in the paid truth vector |
