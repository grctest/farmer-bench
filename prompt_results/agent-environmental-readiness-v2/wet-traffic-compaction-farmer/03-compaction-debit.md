# Stage 3 — Compaction debit

**Lens question:** do `compactionUplift` and the implement's stamped weight add persistent
compaction on the wet pass, rather than a notice that expires?

## Design intent (docs)

- `lat.md/crops.md#Soil` — compaction is part of per-field soil truth and grades yield.
- `lat.md/enterprise-economics.md` — `compactionUplift` is capped at 0.25, activates above
  0.85 WFPS and halves under a traffic lane; `compactionYieldFactor` floors at 0.75.
- `lat.md/environmental-systems.md#Night-bound inspection and advisory separation` —
  "compaction projections stay advisory while only persisted carryover settles" (this is
  the wording the current code now contradicts — see F6).
- `lat.md/crop-operations.md#Operation handlers` — completion handlers translate accepted
  operations into crop-state changes; stamped implement weight prices compaction.

## Source evidence (source-verified)

- `src/farmbench/engine/soil-grading.ts:97-123` `compactionUplift`: clamps implement weight
  to 20,000 kg and pressure to 0..1 band, wet gate `wetness > 0.85`, wet base
  `0.02 + weightTerm + pressureTerm`, halves under a `trafficLaneId`, clamps to [0, 0.25].
- `src/farmbench/engine/crop-operations.ts:448-466` `compactionAfterPass`: wetBase is
  `compaction + 0.15` when dynamic WFPS > 0.85, and calls `compactionUplift` with the live
  WFPS and machine physics (`dynamicWaterFilledPoreSpace`, `crop-zones.ts:1718-1728`).
- `src/farmbench/engine/crop-operations.ts:384-440` `machinePhysicsForOrder`: resolves
  `implementWeightKg`, `tyrePressureKpa` and `trafficLaneId` from the order effect first,
  then the bound implement's stamped `configure`, then the power unit.
- **Till writer** `src/farmbench/engine/crop-operations.ts:1833-2039`: computes
  `{wetBase, uplift}` (`:1837`), retention `0.7 - seedbedQuality*0.15 +
  (1-conditionFactor)*0.15` (`:1901`), `compacted = min(1, relieved + uplift)` (`:1956`),
  and writes `compaction`, `deepCompaction` and `rootingDepthCm` into field state
  (`:1979-1981`, `:2024-2026`).
- **Plant writer** `src/farmbench/engine/crop-completion.ts:1184-1254`: `stampedWeightKg`
  from the fitted implement, catalog floor fallback, `compactionAfterPass`, then
  `compacted = min(1, wetBase + uplift)` persisted as `compaction` (`:1225`, `:1253`).
- Additional wet/frozen writers: stone pick `:2058-2072` and mulch `:2111-2139` add
  compaction on saturated/frozen ground; tillage-policy compaction multipliers in
  `src/farmbench/engine/tillage-policy.ts:19-47`.
- **Resolved live caller:** `compactionUplift` is consumed at settlement by
  `soilGradingQualityFactor` (`soil-grading.ts:526-533`), not merely computed by a dead
  helper. **Resolved single value:** harvest reads `field.compaction`
  (`crop-completion-harvest.ts:918-952`) and observation does too (`observe-views.ts:3175-3209`).

## What works

This is the core of the lens and it is genuinely live: a heavy implement on a wet field
writes a bounded compaction value into `field.compaction`, retained across ticks and read
by yield settlement. The stamped weight wins over caller claims, lanes halve the uplift,
and both till and plant handlers write it. It is a real state mutation, not a notice.

## What is broken or missing for an AI agent

- **Whole-field charge (finding F3):** both writers start from `field.compaction ?? 0` and
  use the field-level `field.soil` at *completion*. A zone-scoped wet pass therefore
  charges the whole field (`zone-fanout.ts` has no compaction path), and a field that
  drains between booking and completion avoids the wet charge. The charge is not
  proportional to acres actually worked wet.
- **Cliff (finding F2):** the +0.15 flat wet base and wet uplift turn on at WFPS > 0.85 in
  one step; a marginal soil state just below the threshold pays much less.
- **Stale comment (finding F6):** `soil-grading.ts:127-129` still calls `compactionUplift`
  "advisory and not read by settlement," contradicted by the live call at `:528`.

## How to fix

F3: accumulate compaction per zone/acres worked and price each pass's own progress-time WFPS
instead of completion-day whole-field soil. F2: smooth the wet response. F6: update the
comment and the `environmental-systems.md` wording to name the live settlement caller.

## Verdict for this stage

**Exposed, reachable and functional** — persistent compaction is live; the remaining
problems are granularity (whole-field) and calibration (cliff), not a dead seam.
