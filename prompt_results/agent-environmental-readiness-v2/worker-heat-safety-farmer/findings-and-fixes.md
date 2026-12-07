# Findings and fixes - worker heat safety

Ranked. Source-verified unless labelled otherwise. Nothing was reproduced at runtime.

## F-58-01 - `get_safety_status` incident count excludes Night-rolled injuries

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/observe.ts:1454-1473`; `src/farmbench/engine/safety.ts:171,215`; `src/farmbench/engine/labor-system.ts:809-834,1093`.
- **Why:** status reports `state.safety.incidents`, written only by `recordSafetyIncident`. The heat/strain injury roll increments `labour.injuries` and posts comp claims but never touches that counter, so the agent's hazard readout misses the very events this lens produces.
- **Exact fix:** surface both counters (e.g. `recordedIncidents` and `nightInjuryEvents`) or have the Night roll increment `state.safety.incidents` too.
- **Positive regression:** a Night strain injury increases the surfaced incident total on the same day.
- **Negative regression:** a clean night leaves the total unchanged; bin-entry denials still count once.

## F-58-02 - The owner is excluded from heat and strain exposure

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/labor-system.ts:666-679` (owner early return), `:347-359` (`advanceOwnerWellbeingTick`).
- **Why:** the injury roll runs only for non-owner workers; owner wellbeing never reads `heatInjuryFactor` or the strain rate. An owner-only farm therefore has no heat consequence and no owner-workload delta, contradicting the lens's "owner work capacity" focus.
- **Exact fix:** apply `heatInjuryFactor` and `ergonomicInjuryRate` to the owner's wellbeing hours (or include `W-owner` in the roll with the same guards).
- **Positive regression:** a hot, long owner shift raises owner fatigue/stress (or risk) while a short shift does not.
- **Negative regression:** hired-worker injuries are unchanged and the owner still accrues no wages.

## F-58-03 - Certification discount is 0.5 on the incident rate but 0.75 on the strain rate

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/safety-system.ts:34`; `src/farmbench/engine/safety.ts:6-16`; `lat.md/environmental-systems.md:45-47`.
- **Why:** `certifiedRateMultiplier` returns 0.5 and the docs say certification halves the hazard, but the ergonomic path applies a 0.75 factor. The common injury path gets a quarter off, the rare one gets half off.
- **Exact fix:** pass `certifiedRateMultiplier(certified)` into `ergonomicInjuryRate` (or explicitly document the 0.75 as intentional and update the doc).
- **Positive regression:** a certified hand's strain rate is exactly half an uncertified hand's for identical hours/fatigue/PPE.
- **Negative regression:** uncertified rates are unchanged.

## F-58-04 - Heat has no observable expected-loss readout and a near-zero weekly effect

- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **File / symbol:** `src/farmbench/engine/safety-system.ts:7-18,73-76`; `src/farmbench/engine/labor-system.ts:253-255`.
- **Why:** at 38 °C the heat factor is 1.48 on a 0.0002 base rate; a five-worker hot week expects ~0.02 incidents. The agent cannot learn to mitigate heat because nothing visible changes most weeks, and the status exposes only a bare multiplier.
- **Exact fix:** publish an expected-loss figure (rate x exposure x workers) in `get_safety_status`, and calibrate the coefficient so a heat wave produces a bounded but demonstrable increase.
- **Positive regression:** a hot week's expected-loss readout is visibly higher than a cool week's, even with zero incidents.
- **Negative regression:** a cool week keeps the factor at 1.

## F-58-05 - PPE mitigation is single-item and `fall_harness` never lowers hazard

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/labour-compliance.ts:172-189`.
- **Why:** `ppeHazardFactor` takes the minimum over stock, so only the strongest item counts and extra PPE is wasted; `fall_harness` has `hazardFactor: 1`; `usablePPEQuantity` uses `Math.max(1, eligibleWorkers)` so PPE always counts even with no workers.
- **Exact fix:** compound PPE factors with a floor (or document single-item semantics), give `fall_harness` a real hazard factor, and use `Math.max(0, eligibleWorkers)`.
- **Positive regression:** buying a second complementary PPE line lowers the factor; zero workers means zero allocated.
- **Negative regression:** one respirator still gives 0.5.

## F-58-06 - Heat-stress injury kind is chosen by day index, not by heat

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/labor-system.ts:264-270`.
- **Why:** `kinds[day % kinds.length]` makes `heat_stress` equally likely on a cool day; the heat factor only scales the overall probability.
- **Exact fix:** choose `heat_stress` when the roll came through the heat-scaled branch and `heatFactor > 1`, otherwise pick among the mechanical kinds.
- **Positive regression:** hot-day heat incidents are labelled `heat_stress`.
- **Negative regression:** the overall rate formula is unchanged.

## F-58-07 - Status strain estimate uses scheduled shift hours, not actual worked hours

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/safety-system.ts:42-67`; `src/farmbench/engine/labor-system.ts:781-788`.
- **Why:** the roll uses `approxDayHours` (capped actual hours), status uses `worker.shiftHours`, so overtime is understated in the readout.
- **Exact fix:** pass the same accrued-hours estimate into `workerStrainExposure`.
- **Positive regression:** an overtime hand shows the same strain rate in status as at night.
- **Negative regression:** normal-shift workers are unchanged.

## F-58-08 - A denied bin entry books a $50 safety incident

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bin-entry.ts:219-224`; `src/farmbench/engine/safety.ts:156,164-228`.
- **Why:** the gate refusing entry (the safe outcome, no exposure) is what triggers `recordSafetyIncident`; a successful safe entry books nothing. It penalizes correct refusal and pollutes the incident count.
- **Exact fix:** record a denial notice (with reasons) instead of an incident cost; book an incident only on actual exposure/loss.
- **Positive regression:** a denied entry increments a `denials` counter but no cash.
- **Negative regression:** a real dust-fire loss still posts its incident cost.
