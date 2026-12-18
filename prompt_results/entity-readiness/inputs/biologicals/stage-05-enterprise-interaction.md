# Stage 5 — Interaction with the enterprise

**Stage verdict: fully functional.** The amendment record persists on
`FieldState`, the agronomy tick reads it to scale crop quality, and downstream
yield/harvest/NAV reads consume that settled state rather than a caller's claim.
Treated-seed recording is idempotent and posts no second charge (resolved since
prior audit).

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | `get_amendment_status` and field observation expose the persisted record and factors. |
| Reachable | pass | Effect is active whenever `isActiveAmendment(record, clock)` holds. |
| Executed | pass | Agronomy system reads the factor on every tick; no separate activation call. |
| Effective | pass | Factor multiplies the daily quality product used by yield and growing-crop valuation. |
| Observable and recoverable | pass | Field observation and status read the same records settlement reads. |
| Settled and durable | pass | Records survive ticks and the day-365 rollover via authored `durationDays`/`untilYearIndex`. |
| Repeatable and economical | pass for mechanics; economics not verifiable | Same record drives harvest and NAV; no profitability proof (BIO-4). |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| Uptake factor multiplies the agronomy daily quality product | `engine/agronomy.ts` (line 1844) | source-verified |
| Physical quality is clamped into `[0,1]` before kill/valuation | `engine/agronomy.ts` (lines 1850–1853); design `crop-operations.md#Specialty post-harvest and protected cultivation` | source-verified |
| Water factor is a live agronomy consumer (0 for both biological ids) | `engine/agronomy.ts` (line 2015); `soil-amendments.ts#AMENDMENT_PROFILES` | source-verified |
| Amendment N credit is amortised per tick by a separate authority (0 for these ids) | `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`; `crop-operations.md#Nutrient uptake and settlement` | source-verified |
| Stand stage authority used by the window gate | `engine/phenology.ts#stageForStandGdd`, `#advanceCropStandTick` (line 761) | source-verified |
| Treated seed records a prepaid amendment at planting without a second charge | `engine/crop-completion.ts#applyPlantCompletion` (1255–1270) → `soil-amendments.ts#recordPrepaidAmendment` (440–476) | source-verified |
| Dependent reads use persisted state, not caller labels | `tools/registry/soil-amendments.ts#get_amendment_status` (92–114); `observe-alerts.ts` (3658–3713) | source-verified |
| Growing crop is valued from biological yield × cumulative quality and read in NAV | `engine/crop-valuation.ts#growingCropValueCents`; `scoring.ts#computeNav` (design `scoring.md`) | source-verified (design doc) |

## Complete trace

- **Public tool/action and exact schema.** No new tool at this stage. The
  consumer is the `scheduler` TickSystem and `agronomy` TickSystem registered in
  `createStandardSystems`; the agent only supplies the application once (stage 3).
- **Registration and availability predicate.** `amendmentUptakeFactor` is not a
  tool; it is a pure engine helper with a live caller in `agronomy.ts`, so it
  satisfies the "no dead helper" requirement.
- **Handler / engine mutation.** No tool handler here. At each tick, agronomy
  multiplies the stand's daily quality by the factor computed from
  `field.amendments` and `context.completedClock`; `amendmentWaterFactor` is
  consumed at agronomy.ts line 2015; `amendmentNitrogenCredit` is a read-only
  status helper (the live N credit path is
  `crop-nutrients.ts#amendmentNitrogenCreditPerTick`, and both biological ids
  publish zero N).
- **Scheduler/Night caller.** `runTick` runs the canonical system order
  (clock → climate → scheduler → agronomy → … → finance), so the factor is
  applied on every phase of every day while the record is active. The
  `advanceCropStandTick` call uses `stageForStandGdd` (phenology.ts:761), which
  is the current stand-stage authority; `coverFractionForField`
  (soil.ts:1383) is the current soil-cover authority but has no biological
  linkage for these two profiles (0 water uplift).
- **Persisted state and invariants.** `FieldState.amendments` is written only by
  `applySoilAmendment` and `recordPrepaidAmendment` (grep across `src/farmbench`
  found exactly two assignments), and validated by
  `invariants-extra.ts#assertSoilAmendmentState`. The factor is derived, never
  persisted as a caller-editable number.
- **Observation / alert.** `get_amendment_status` and
  `buildObservation → buildObservationTail → field.amendmentProfile` read the
  same `field.amendments` and the same factor helpers, so a projected value
  cannot disagree with settlement.
- **Ledger / NAV settlement.** The only cash movement is the stage-2/3 posting.
  The production effect reaches NAV through `growingCropValueCents` and graded
  harvest lots; `scoreFarmRun`/`computeNav` read those values. Scoring has no
  separate "amendment asset" bucket, which is correct for an expensed input.
- **Exact source symbols.** `agronomy.ts:1844, 2015`;
  `soil-amendments.ts#amendmentUptakeFactor`, `#amendmentWaterFactor`,
  `#isActiveAmendment`; `crop-completion.ts#applyPlantCompletion`;
  `crop-valuation.ts#growingCropValueCents`; `scoring.ts#scoreFarmRun`.

## Findings

- BIO-2 (High) — the prepaid seam's record is persisted and consumed correctly,
  but its upsert lacks the cap/penalty guards the paid path has.
- BIO-5 (Low) — no production writer of `seedTreatment`, so the treated-seed
  variant of this stage is not reachable from the agent tool surface; the
  generic `seed_treatment` application remains fully functional.
