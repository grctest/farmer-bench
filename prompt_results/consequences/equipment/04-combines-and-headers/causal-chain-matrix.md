# Causal chain matrix

Columns: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | opening `combine_class7` cond 60, headers cond 60, no calibration/settings | no combine loss applied (guard) | dockage understated | harvest capacity | condition/hours | configure + calibrate | none until configured | combine resale | lot unchanged | source-verified |
| Neglected | harvest with extreme concave/fan/speed after configure | rotor loss + cracked dockage on `L-<order>` once | lower sale value | truck/bin/dryer | lot stamp | reconfigure, dry | `COMBINE_SETTINGS_LOSS` | docked lot | once | source-verified |
| Delayed | wrong header at order | refused `IMPLEMENT_INCOMPATIBLE` (`harvest.ts:483-498`) | no harvest | capacity idle | none | configure correct header | refusal names `configure_machine` | — | no lot | source-verified |
| Severe/repeated | rock ingestion without trap | 25,000c damage + 2-day downtime (`harvest.ts:501-567`) | missed window | shared crew | outOfService/readyTick | repair | downtime seam | combine resale falls | repair once | source-verified |
| Cross-entity | header breaks under load | header outOfService, harvest order paused | combine idle | pair | header condition | repair header | `IMPLEMENT_STRUCTURAL_BREAK` | header resale | once | source-verified |
| Year-boundary | carry cracked/wet lot | lot grade persists | next-season value | storage | lot state | dry/dispose | storage heating alerts (helper) | refusal possible | no reset found | not re-probed |
| Recovery | prompt unload + repair + dry | capacity restored | residual quality preserved | dryer | history kept | paid | notices | lot recovers | once | source-verified (functions) |
| Bypass | caller grade/price/lot split | settlement reads persisted lot | — | — | lot truth | — | — | same gate | **unverified** across all outlets | partially verified |

## FB-EQ04-01 detail

`applyCombineLoss` skips a machine when `calibrationDays === undefined &&
combineSettings === undefined` (`machinery-system.ts:1466-1471`). A never-configured
combine therefore harvests with no rotor/dockage loss despite calibration being
"overdue by construction".
