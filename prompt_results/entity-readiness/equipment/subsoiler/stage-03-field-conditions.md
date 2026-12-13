# Stage 3: Best and worst field conditions

Verdict: **Functional**.

Best: dry, trafficable field with a compacted layer in reach. Worst: wet,
smeary or frozen ground where deep work is impossible or counterproductive.

Trace: `get_field_status` (`src/farmbench/tools/registry/observability.ts:505-650`)
→ field-work window gate (`src/farmbench/tools/registry/field-work.ts:195-205`)
→ frozen pause (`src/farmbench/engine/machinery-system.ts:300-310, 539-548`) →
`compactionAfterPass` (`src/farmbench/engine/crop-operations.ts:454-472, 1830-1845`)
→ `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Agent sees moisture, compaction, trafficability | `observability.ts:589-643` | `soilWaterMm`, `waterFilledPoreSpace`, `compaction`, `trafficable`, `trafficabilityReason` | source-verified |
| Compaction depth in reach | `field.deepCompaction` published in field views (`src/farmbench/engine/observe-views.ts:2581-2586`); deep relief reads it `crop-operations.ts:1925-1945` | Yes | source-verified |
| Wet field refused | field-work gate; `FIELD_NOT_TRAFFICABLE` | Refused unless `trafficOverride` | source-verified |
| Frozen field refused/paused | `machinery-system.ts:300-310, 539-548`; cold-start gate `machine-capability.ts:273-300` | Paused / refused | source-verified |
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:218-241` | Matches | source-verified |
| Wet deep pass smears | `crop-operations.ts:454-472, 1830-1845` | Wet base + uplift; relief scaled by retention | source-verified |
| Grounded machine refuses | `machinery.ts:689, 758`; `machine-capability.ts:186-197` | `MACHINE_OUT_OF_SERVICE` | source-verified |
