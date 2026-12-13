# Stage 3: Best and worst field conditions

Verdict: **Functional**.

Best: dry, firm field, uniformly dried windrow, no rain forecast. Worst: wet or
muddy field, rained-on windrow, humidity keeping forage above the safe band.

Trace: `get_field_status`/`manage_forage status`
(`src/farmbench/tools/registry-work-order-forage.ts:261-310`) →
field-work window gate (`src/farmbench/tools/registry/field-work.ts:195-205`) →
`advanceForageNight` curing (`src/farmbench/engine/forage.ts:579-596`) →
`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Agent sees windrow moisture and forecast | `registry-work-order-forage.ts:261-310` publishes `moisturePct`, safe band and `moistureBandReason`; weather through the forecast tools | Yes | source-verified |
| Rain raises moisture and lowers quality | `forage.ts:579-587` | `+9%` moisture, `−6` quality per rain hit | source-verified |
| Wet field refused | field-work gate; `FIELD_NOT_TRAFFICABLE` | Refused unless `trafficOverride` | source-verified |
| Frozen field paused | `machinery-system.ts:300-310, 539-548` | Pause + notice | source-verified |
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:218-241` | Matches | source-verified |
| Grounded machine refuses | `machinery.ts:689, 758`; `machine-capability.ts:186-197` | `MACHINE_OUT_OF_SERVICE` | source-verified |
