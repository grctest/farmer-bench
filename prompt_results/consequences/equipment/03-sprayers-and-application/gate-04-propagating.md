# Gate 4 — Propagating

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#contaminationByField]]` via `contaminationFactor`; `[[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]]` (342); `[[src/farmbench/engine/weather.ts#driftSetbackDistanceM]]` (1619) |
| Spread path | field contamination → later crops on that field; drift → neighbour/water complaints; shared sprayer → other fields |
| Evidence class | source-verified (helpers exist) / unverified (economic reach) |

Assessment: contamination is explicitly scoped per machine and per field, which
is the correct propagation shape. Drift complaint and setback helpers exist. I did
not verify that neighbour/water complaints post economic liabilities end to end.
