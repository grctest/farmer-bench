# Findings and fixes — flower seasonal-labor farmer

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

---

## FL-01 — No cutting duty; standing duties are care tasks only (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts#setStandingDuty` (line 302, gate at 310); `src/farmbench/engine/care.ts#CARE_TASKS` (lines 22-39)
- **Why:** `setStandingDuty` rejects anything that is not a `CareTask`, and the care task set is livestock husbandry (`feed`, `water`, `vaccinate`, …). There is no flower cutting duty and nothing binds a florist delivery slot to a crew, so the persona's core edge — a peak cutting crew meeting delivery commitments — has no scheduling seam. This is the still-open SL-05 confirmed at its current owner.
- **Exact fix:** add a crop-cutting standing-work kind (or a new `set_crop_duty` action) whose task enum includes `cut_flowers`, whose record carries the field/zone and the delivery slot id, and let `applyFlowerHarvestCompletion` read the bound crew. Keep it out of `CARE_TASKS` if that would break livestock invariants; add a parallel validated record instead.
- **Positive regression:** book a cutting duty for a florist delivery slot; assert the harvested cut is attributed to the bound crew and the delivery window is satisfied.
- **Negative regression:** a duty for an unknown field/zone or a closed slot is refused; an unstaffed slot emits a delivery-miss alert.

## FL-02 — No flower cutting task or stem-rate cost basis (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#handHarvestLabourRequirementForCrop` (line 201); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (lines 1591-1626)
- **Why:** the flower cut labour charge is real (SL-04 resolved) but is derived from a generic provisional hand-harvest rate, not a named flower cutting task or a per-stem/per-bunch rate. The persona cannot reason about cost per cut or per stem, and the rate is not calibrated to ornamental cutting.
- **Exact fix:** publish an ornamental cutting task in `HAND_HARVEST_LABOUR` keyed to flower crop ids with a per-bunch crew-hours and cents basis, and have `applyFlowerHarvestCompletion` use it (still divided by the bound hand's `workerSkillFactor`). Keep pumpkin/grain rates unchanged.
- **Positive regression:** one acre of `cut_flowers` posts the flower-specific labour line and scales down with a higher-skill cutter.
- **Negative regression:** a non-flower crop must not pick up the flower rate; an unbound hand falls back to the owner rate with no zero-cost cut.

## FL-03 — Peak-hiring helpers are not coupled to the bloom peak (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-management.ts#isPeakHirePhase` (line 609), `#seasonalCrewDemand` (line 105), `#hireSurgeMultiplier` (line 614)
- **Why:** these are generic season-phase functions; nothing reads the flower flowering window, so the hiring market does not actually peak with the bloom.
- **Exact fix:** when a flower stand's predicted flowering window is open, pass a bloom-peak demand multiplier into `seasonalCrewDemand` from the caller rather than hard-coding it in labour-management.
- **Positive regression:** during a flower flowering window the market pool and cost reflect the peak multiplier.
- **Negative regression:** outside the window the multiplier is exactly 1 (legacy behaviour).

## FL-04 — No flower heat branch for cutting labour/grade (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (line 1473)
- **Why:** AUD-02 remains open per the prompt notes. Heat stress affects other crops through calibrated bands, but flower cutting has no specific heat branch, so a hot bloom neither changes labour burden nor grade through a flower-specific rule.
- **Exact fix:** add flower crop ids to the flowering heat rule and a bounded heat adjustment in `flowerHarvestGrade`, reading persisted flowering hot days.
- **Positive regression:** a stand with persisted flowering hot days grades at or below the cool-day grade.
- **Negative regression:** zero hot days leaves the grade byte-identical.
