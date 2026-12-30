# Stage 3 — Strain and mitigation

**Question (prompt §3.3):** Does repetitive work beyond six hours add strain hazard,
PPE clamp the rate, and certified operators halve it?

## The maths

- `ERGONOMIC_HOURS_THRESHOLD = 6`
  ([safety-system.ts:21](../../../src/farmbench/engine/safety-system.ts#L21));
  `ergonomicInjuryRate(hoursWorked, fatigue, ppeFactor, certified)`
  ([safety-system.ts:24](../../../src/farmbench/engine/safety-system.ts#L24)) returns
  `min(0.002, max(0, hours - 6) × 0.00008 × (1 + fatigue/100) × mitigation)`.
- `mitigation = clamp(ppeFactor, 0.2, 1) × (certified ? 0.75 : 1)`.
- `certifiedRateMultiplier` returns 0.5 for certified
  ([safety.ts:7](../../../src/farmbench/engine/safety.ts#L7)) and is the published
  authority; `applyCertifiedDiscount` is used by `safetyHazardRate` and
  `safetyIncidentRate`.
- Docs: [environmental-systems.md](../../../lat.md/environmental-systems.md#worker-safety)
  ("`certifiedRateMultiplier` returns 0.5 ...", "`ERGONOMIC_HOURS_THRESHOLD` (6 hours),
  capped at 0.002", "PPE clamped into 0.2–1") and
  [compliance-trade.md](../../../lat.md/compliance-trade.md#employment-compliance-and-ppe).

## What the probe showed (seed "1")

Probe: `probes/probe-strain-mitigation.seed1.ts` → `.out`.

- Hours table (fatigue 0, no PPE): 4 h → 0, 6 h → 0, 6.5 h → 0.00004, 8 h → 0.00016,
  10 h → 0.00032, 12 h → 0.00048, 18 h → 0.00096. Threshold and linear ramp are live
  and the 0.002 cap is only reached far above any reachable shift.
- Fatigue multiplier: 10 h uncertified 0 → 0.00032, 50 → 0.00048, 100 → 0.00064.
- PPE clamp: `ppeFactor` 0.05 and 0.2 both give 0.000064 (clamped to 0.2);
  0.35 → 0.000112; 0.8 → 0.000256; 1 and 1.5 both → 0.00032 (clamped to 1).
- Dispatcher path: hire → shift 10 h → `strainExposure 0.00032`; `buy_ppe gloves`
  → `ppe.factor 0.8`, `strainExposure 0.000256`; certify (`manage_workforce
  action=certify equipment_training`, 6,000 c) → `strainExposure 0.000192`.
- Incident path certification ratio is exactly **0.5** (`incidentRatio: 0.5`).

## What is broken

1. **Certified ergonomic mitigation is 0.75, not 0.5.** In
   `ergonomicInjuryRate` the multiplier is hard-coded `(certified ? 0.75 : 1)`
   ([safety-system.ts:38](../../../src/farmbench/engine/safety-system.ts#L38)).
   Probe `certifiedRatio`: `ergonomicRatio: 0.75`, `incidentRatio: 0.5`,
   `certifiedRateMultiplier: 0.5`. The docs and `certifiedRateMultiplier` say
   certified operators halve the hazard, and this is the one branch where they do not.
2. **`strainExposure` reports scheduled `shiftHours`, not worked hours**
   ([safety-system.ts:61](../../../src/farmbench/engine/safety-system.ts#L61)).
   The readout never reflects the day's actual booked hours, so it cannot show the
   effect of a short or missed shift.
3. **The strain roll only counts work-order hours.** `rollInjury` uses
   `approxDayHours = cycle.cappedHours`, which comes from
   `bookedHours = max(operatorHoursWorkedOnDay(...), orderHours + dutyHours)`
   (`labor-system.ts:795–810`); one-off chore hours (`assign_task`) sit in
   `choreHoursToday` and never reach the roll. See finding F5.
4. The PPE and certification gates on machine work also enforce much of the
   mitigation before the roll runs (activation refuses without PPE/specialty/cert),
   so the *reachable* strain range is narrower than the raw formula suggests.

## Fixes

- In `ergonomicInjuryRate`, replace `(certified ? 0.75 : 1)` with
  `certifiedRateMultiplier(certified)` (import from `./safety.ts`).
- Pass actual worked hours into `workerStrainExposure` (default to `shiftHours`
  only when no booked-hours seam exists).
- Include the day's chore hours in the Night `bookedHours` in
  `engine/labor-system.ts` (read `choreHoursToday`/`choreHoursTodayDay` from
  `workerSeams`).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-strain-mitigation.seed1.ts` (exit 0)
- Outcome: threshold, PPE clamp and incident certification are live; certified
  ergonomic mitigation deviates from the published 0.5 (Medium finding F4)

