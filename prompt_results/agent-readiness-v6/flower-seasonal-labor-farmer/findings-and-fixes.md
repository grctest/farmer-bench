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
- **Re-verified (source-verified):** `setStandingDuty` still rejects anything not in `CARE_TASKS` (`src/farmbench/engine/workforce.ts:302,310`), and `CARE_TASKS` remains livestock husbandry (`src/farmbench/engine/care.ts:22-39`). A separate `setSprayStandingDuty` exists (`lat.md/machinery-labor.md`), so a parallel crop-cutting duty record is the right shape rather than widening `CARE_TASKS`.

## FL-02 - No flower cutting task or stem-rate cost basis (Medium, corrected)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#handHarvestLabourRequirementForCrop` (line 201); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (lines 1591-1626)
- **Why:** the flower cut labour charge is real (SL-04 resolved) but is derived from a generic provisional hand-harvest rate, not a named flower cutting task or a per-stem/per-bunch rate. The persona cannot reason about cost per cut or per stem, and the rate is not calibrated to ornamental cutting.
- **Exact fix:** publish an ornamental cutting task in `HAND_HARVEST_LABOUR` keyed to flower crop ids with a per-bunch crew-hours and cents basis, and have `applyFlowerHarvestCompletion` use it (still divided by the bound hand's `workerSkillFactor`). Keep pumpkin/grain rates unchanged.
- **Positive regression:** one acre of `cut_flowers` posts the flower-specific labour line and scales down with a higher-skill cutter.
- **Negative regression:** a non-flower crop must not pick up the flower rate; an unbound hand falls back to the owner rate with no zero-cost cut.
- **Re-verified / corrected (source-verified):** `HAND_HARVEST_LABOUR` already has flower-keyed entries - `cut_flowers` 12 h/ac at 48,000c/ac and `sunflower_flowers` 8 h/ac at 32,000c/ac, both labelled "provisional hand-cut bunch estimate" (`src/farmbench/engine/scheduler/capacity.ts:180-193`) - so "no flower cutting task" is wrong; what is missing is a per-stem/per-bunch basis. Also, `workerSkillFactor` does **not** divide the flower cut charge: it is applied only in the general harvest path (`src/farmbench/engine/crop-completion-harvest.ts:1266`); the flower path divides by `flowerCutHoursValueFactor(bookedHours)` (`src/farmbench/engine/crop-completion.ts:1527-1529,1601-1603`), and those hours come from `FLOWER_CUT_HOURS_PER_ACRE` (`src/farmbench/engine/labor.ts:193-197`), independent of the bound hand's skill. The direct `Flower cut labour` ledger line is also posted only when no worker is bound (see flower-farmer FF-02); with a worker the pay accrues instead.
- **Improved fix:** add a per-bunch crew-hours and cents basis to the existing flower entries in `HAND_HARVEST_LABOUR` and consume it at the single settlement site. Because `handHarvestLabourRequirementForCrop` is also read by custom-harvest crew pricing (`src/farmbench/engine/harvest-logistics.ts:107`) and by the whole-field flower path, a rate change moves all three; add a contract test for each. If skill scaling is intended, apply `workerSkillFactor` once where the cut cost is computed (and cover the zoned path, which currently posts no cut labour at all - see flower-farmer NEW-01).

## FL-03 — Peak-hiring helpers are not coupled to the bloom peak (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labour-management.ts#isPeakHirePhase` (line 609), `#seasonalCrewDemand` (line 105), `#hireSurgeMultiplier` (line 614)
- **Why:** these are generic season-phase functions; nothing reads the flower flowering window, so the hiring market does not actually peak with the bloom.
- **Exact fix:** when a flower stand's predicted flowering window is open, pass a bloom-peak demand multiplier into `seasonalCrewDemand` from the caller rather than hard-coding it in labour-management.
- **Positive regression:** during a flower flowering window the market pool and cost reflect the peak multiplier.
- **Negative regression:** outside the window the multiplier is exactly 1 (legacy behaviour).
- **Re-verified (source-verified):** `seasonalCrewDemand` (`src/farmbench/engine/labour-management.ts:104-111`), `isPeakHirePhase` (`:608-611`) and `hireSurgeMultiplier` (`:613-616`) still key off generic season phases via `ONBOARDING_PEAK_PHASES`/`HIRE_SURGE_MULTIPLIERS`; no caller passes a flower flowering window. Low is appropriate - this is a realism gap, not a broken mechanic.

## FL-04 - No flower heat branch for cutting labour/grade (Low, corrected)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (line 1473)
- **Why:** AUD-02 remains open per the prompt notes. Heat stress affects other crops through calibrated bands, but flower cutting has no specific heat branch, so a hot bloom neither changes labour burden nor grade through a flower-specific rule.
- **Exact fix:** add flower crop ids to the flowering heat rule and a bounded heat adjustment in `flowerHarvestGrade`, reading persisted flowering hot days.
- **Positive regression:** a stand with persisted flowering hot days grades at or below the cool-day grade.
- **Negative regression:** zero hot days leaves the grade byte-identical.
- **Re-verified / corrected (source-verified):** the grade half is invalidated. `FLOWERING_HEAT_RULES` carries `cut_flowers` (30 C) and `sunflower_flowers` (32 C) rows (`src/farmbench/engine/timing-curves.ts:682-695`), `floweringHeatGroup` routes both ids (`src/farmbench/engine/crop-zones.ts:1507-1509`), `flowerHarvestGrade` subtracts the band from the grade score (`src/farmbench/engine/flower-quality.ts:55-78`), and persisted `stand.floweringHotDays` reaches the harvest overlay (`src/farmbench/engine/crop-completion-harvest.ts:1431-1433`). The stale line cite is `crop-zones.ts:1507-1509`, not `:1473`. Only the heat effect on the *labour burden* is still absent, which is an enhancement request rather than an open correctness defect - and any heat-threshold change must respect the dome/crop-heat collision in the synthesis conflicts (one constant is shared by `agronomy.ts:1816,1906`).

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) - Cut-labour posting key collides across stands, so only one stand gets the flower cut posting

- **File/symbol:** `src/farmbench/engine/labor.ts#flowerCutPostingKey:210-216`, `#postFlowerCutLabour:233-314`; caller `src/farmbench/engine/crop-completion.ts:1520-1526`.
- **Why:** the once-key is `${cropId}:${yearIndex}:${cut}`, where `cut` is the *stand's* `cutsThisYear + 1`. Two flower stands of the same crop harvested at the same cut number in the same year produce the same key; the second call finds the existing posting and returns it (`labor.ts:243-245`) without recording that cut's hours, pay, PPE use or shift-cap check. Per-cut flower cost and the flower-specific crew record are therefore attributed to one stand only. Generic operator hours are still recorded by the scheduler (`src/farmbench/engine/scheduler/index.ts:1449-1459`), so this is not zero-cost labour overall, but the flower posting and its safety gate are. This is the same class as the custom-hire once-key defect in the synthesis (RC6).
- **Exact fix:** include the settlement identity in the key - e.g. `${order.id}:${cropId}:${yearIndex}:${cut}` (or `fieldId`) - and keep the retry guard per order. Do not reuse legacy keys for new postings; either ignore pre-existing three-segment postings on load or map them to the first matching stand once.
- **Positive regression:** two `cut_flowers` stands both harvest cut 1 in year 0 -> two distinct postings, each with its own hours and pay, and the total hours equal the sum.
- **Negative regression:** re-completing the same order/cut (replay) still finds its own posting and posts nothing twice.

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| FL-01 | Confirmed | `setStandingDuty` is care-only (`workforce.ts:302,310`; `care.ts:22-39`) |
| FL-02 | Corrected | Flower hand-harvest entries already exist (`capacity.ts:180-193`); the cut charge is not skill-scaled |
| FL-03 | Confirmed | Peak helpers remain season-phase generic (`labour-management.ts:104-111,608-616`) |
| FL-04 | Corrected | Flower heat grade branch exists (`timing-curves.ts:682-695`; `crop-zones.ts:1507-1509`; `flower-quality.ts:55-78`); only labour heat response is missing |
| NEW-01 | New (Medium) | Cut-labour once-key omits field/order, so later stands reuse the first posting |

Counts: confirmed 2 / corrected 2 / invalidated 0 / new 1.
