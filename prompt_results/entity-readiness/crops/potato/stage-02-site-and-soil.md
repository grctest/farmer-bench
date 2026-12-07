# Stage 02 - Site and soil: best and worst ground (potato)

**Stage question:** Does potato yield respond to deep, loose, stone-free, well-drained, trafficable soil versus shallow, compacted, stony, waterlogged ground, and are pH, compaction and stone read and shown before the agent commits? Is the 3-year rotation and next-season plow real?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Soil/field reads through `get_field_status`, `get_fields`, `get_soil_report`. |
| Reachable | Pass | source-verified | Reads are phase `'*'`. |
| Executed | Pass | source-verified | Soil state advances in the agronomy tick. |
| Effective | Pass | source-verified | Multipliers reach yield/quality. |
| Observable & recoverable | Pass | source-verified | `soilTrafficabilityReason` explains a block. |
| Settled & durable | Pass | source-verified | Soil persists across ticks. |
| Repeatable & economical | Partial | source-verified | Rotation/plow durable; no executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Soil-class yield multiplier read | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` consumed in `crop-completion.ts` planting and harvest grading | source-verified | confirmed |
| pH factor | `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified | confirmed |
| Trafficability gate | `src/farmbench/engine/soil.ts#isTrafficable`; reason `#soilTrafficabilityReason` | source-verified | confirmed |
| Compaction priced | `field.compaction`/`deepCompaction` read by `soilGradingQualityFactor` (`soil-grading.ts`) in harvest path | source-verified | confirmed |
| Stone is a bruise hazard | `crop-completion-harvest.ts` stone load -> `stoneBruiseDockagePct` x `stoneDockageSensitivityForCrop`; `harvestQualityOverlay` potato bruise branch `crop-quality.ts:860-871` | source-verified | confirmed |
| Rotation interval 3 | `src/farmbench/engine/crop-quality.ts:1643-1645` `ROTATION_INTERVAL_YEARS.potato = 3` | source-verified | confirmed |
| Rotation enforced | warned at planting (`registry-work-order-planting.ts:314-329`) and priced at harvest via `refinedRotationQualityFactor` -> `rotationPathogenPressure` | source-verified | confirmed (priced free will, not hard block) |
| Solanaceous succulence pressure | `crop-quality.ts:1612-1617` `ROTATION_PATHOGEN_HOST_GROUPS.potato='solanaceae'`; `solanaceousSuccessorPressure` | source-verified | confirmed |
| Plow required next season | set at harvest `crop-completion-harvest.ts:230`; priced `crop-completion.ts:1002` (0.85); cleared by till `crop-operations.ts:1881-1894`; alerts `observe-alerts.ts:1079`; carried by `plowObligationResumeDecision` (`scheduler/carry-over.ts:76`) | source-verified | confirmed |
| Prompt: "shallow, compacted, stony, waterlogged" | represented by compaction, stone, WFPS/saturation, trafficability | source-required | confirmed |

## End-to-end trace

1. **Public tool** - `get_field_status` / `get_fields` / `get_soil_report`.
2. **Schema/registration** - observe domain, phase `'*'`.
3. **Handler** - field rows project soil texture, pH, compaction, stone, trafficability.
4. **Engine mutation** - `src/farmbench/engine/agronomy.ts#createAgronomySystem` advances soil water/temperature/nutrients per tick.
5. **Scheduler/Night** - trafficability gates fieldwork in the scheduler.
6. **Observation** - reason string for a blocked field.
7. **Ledger/NAV** - tillage/amendments post costs; standing value in NAV.
8. **Invariants** - field seams validated in `state/invariants-foundation.ts`.

## Source-verified specifics

- Rotation is surfaced as `rotation_interval_short:potato:<n>of3y:inoculum_<x>` and simultaneously priced, matching the design that the agent keeps free will.
- `rotationPathogenPressure` is also exposed to the agent through `observability.ts:651`.
- Stone load adds a `stone_load:<n>:pick_before_lifting` warning for potato/sugar-beet/dry-bean at planting.

## Gaps

- No Critical/High gap. The rotation interval is a warning + economic penalty rather than a hard lock; this matches the documented "priced free will" intent, not a defect.
- No runtime probe confirms the trafficability gate fires in a wet seedbed.
