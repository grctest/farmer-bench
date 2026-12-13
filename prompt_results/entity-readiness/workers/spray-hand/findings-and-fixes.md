# Findings and fixes - spray hand

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 1 High · 2 Medium · 4 Low**.

---

## SPRAY-01 (High) - Caller-supplied `bufferM` disables the buffer hard block

- Evidence: [[src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer]] reads
  `bufferMRequired`/`zoneBufferM`/`requiredBufferM` from the caller (453-456) and returns
  `{ bufferM: bufferRaw }` unconditionally (536). [[src/farmbench/tools/work-order-label-checks.ts]]
  then overrides the label's buffer with it (462-470), and `BUFFER` is a legal-mirror hard block
  (application-constraints.ts:149-157, `bufferMet` 335-349).
- Impact: `spray_field { bufferM: 0 }` makes every setback pass, including next to a water body or
  a sensitive neighbour. A compliance gate is caller-controlled.
- Fix: derive `bufferM` from state (label buffer, field water distance, neighbour distance and
  bearing) and refuse a caller value that is *smaller* than the derived one; echo any discarded
  argument in `ignoredArgs`. Keep a larger caller-setback admissible.
- Positive regression: `bufferM: 0` beside a 10 m water body is refused with `LABEL_VIOLATION`
  reason `BUFFER`. Negative regression: a 50 m field distance passes with the label buffer.

## SPRAY-02 (Medium) - Worker skill does not affect application quality or drift risk

- Evidence: the conditions in `applySprayLabelChecks` (work-order-label-checks.ts:400-450) and
  `checkStandardSprayBlocks` never read the worker's skill; `driftComplaintRisk` (community.ts:789-827)
  takes no operator. `workerSkillFactor` is used by chore planning and harvest/milk settlement, not
  by the spray path (scheduler/index.ts; crop-interventions.ts).
- Impact: a 0.6-skill and a 2.0-skill certified hand produce identical drift probability, rate and
  residue. The advertised "high-skill worker behaves differently" is not implemented.
- Fix: pass `workerSkillFactor(state, operatorId)` into the application conditions (e.g., scale
  `windTowardSensitive` margin or the complaint probability by `1 - skillFactor`), and record the
  factor on the spray effect.
- Positive regression: the same seed/wind gives a lower complaint probability for a 1.5-skill hand.
  Negative regression: an uncertified hand is still refused.

## SPRAY-03 (Medium) - Sprayer setup quality is advisory only

- Evidence: [[src/farmbench/engine/application-constraints.ts#sprayerCoverageFactor]] (1236-1280)
  is computed and turned into a `streaky_coverage` warning (work-order-label-checks.ts:260-280);
  the rate and outcome are unchanged.
- Impact: a bad nozzle/pressure/boom/water volume is a notice, not a consequence.
- Fix: multiply the applied rate or the efficacy by the coverage factor in the spray completion
  (`applyCropWorkOrderCompletion`), and persist it on the effect.
- Positive regression: pressure 10 psi reduces efficacy and raises the logged coverage loss.
  Negative regression: a correct setup stays at 1.

## SPRAY-04 (Low) - Rate unit-name mismatch

- Evidence: `rateLPerAcre` is passed as `rateLbPerAcre` (work-order-label-checks.ts:186, 425) while
  the label ceiling is `maxRateLPerAcre` (application-constraints.ts:696+); `rateWithinLabel`
  compares them directly (350-358).
- Impact: correct only because both sides are L/ac; a future lb/ac caller would silently mis-gate.
- Fix: rename the condition to `rateLPerAcre` end to end (or convert explicitly).
- Positive regression: a 3 L/ac application against a 2.5 L/ac ceiling is refused.
  Negative regression: 2 L/ac passes.

## SPRAY-05 (Low) - Documentation drift on caller precedence

- Evidence: `lat.md/scheduler.md` (Spray legal context and standing) says "numeric caller values
  take precedence over each derived value"; the code prefers derived values and uses caller numbers
  only as fallbacks (work-order-planning.ts:513-536).
- Fix: correct the lat.md sentence (documentation owner) to describe the actual safer precedence.
- Positive regression: the doc matches a derived-value-wins probe. Negative regression: none.

## SPRAY-06 (Low) - The certificate pair can substitute for the specialty

- Evidence: `effectiveSpecialty` becomes `spray_hand` when both certs are held (scheduler/index.ts:349-360), and activation's spray branch checks the specialty separately (registry-work-order-activation.ts:432-455).
- Impact: the specialty label is not strictly required to bind a spray order; the certs are.
- Fix: if the specialty is the intended authority, require it in both paths; otherwise document the cert path as canonical.
- Positive regression: a certified non-spray_hand can bind (current behavior documented).
  Negative regression: an uncertified hand cannot.

## SPRAY-07 (Low) - Night duty hours escape the daily band

- Evidence: labor-system.ts:774-793 (`bookedHours = max(...)`), no `workerWithinDailyShiftCap` in
  `advanceStandingDuties`, double fatigue, and a double overtime premium when duty hours exceed the shift.
- Fix: sum the day, cap at 1.5x shift, price straight and overtime once, write fatigue once.
- Positive regression: 8 order hours + 4 duty hours caps at 12. Negative regression: stacked duties report `excessHoursIgnored` with no extra pay.
