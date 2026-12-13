# Dry beans (`dry_bean`) - individual-entity readiness audit

- **Entity:** the `dry_bean` field crop ("Dry beans"), catalog handling class `grain`, lot unit `lb`, `storage_sensitive`.
- **Prompt:** `prompts/plan-prompt/crops-10-dry-bean.md`.
- **Evidence base:** source-only audit of the current `/workspace/farmer-bench` tree. Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing is runtime-probed. Recorded probe context for a future run: seed `farmbench`, ruleset `realism_v1`, canonical opening, horizon 365 days.
- **Units:** 105,000 seeds/ac x 0.875 = 91,875 plants/ac; 2,000 lb/ac ceiling x 35 c/lb = $700/ac gross at the ceiling; 60 lb/bu test weight; harvest moisture 16-22%, safe 15%, severe 22%.

## Overall verdict

**Partially functional.**

**Technical support - partially supported.** Identity, planting, stand advance, Sclerotinia (shared with sunflower), pod-set Ky, pod shatter, splits/foreign-matter docking, the 22% severe refusal, storage-sensitive Night shrink, mycotoxin, bin prep/bait, bin entry and the sale outlets are wired. Three structural problems: wet dry-bean lots cannot be dried at all (the 35 C ceiling and heat-damage branch are unreachable), the default zoned path drops the daily quality channels and the harvest Sclerotinia branch, and the 0.875 stand fraction is not priced.

**Economic result - not established and doubtful.** No fixed-seed 365-day run was performed. Source arithmetic: `seed-dry_bean` costs 1 c/seed x 105,000 = $1,050/ac, above the $700/ac gross at the yield ceiling and ~15x the 10%-of-gross provisional floor. Unless that provisional SKU price is replaced, dry beans are structurally unprofitable at the opening economics. The scripted reference year is unprofitable on seeds 1-3 (committed artifact).

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 105,000 seeds/ac, 60 lb/bu, storage flag |
| 02 Site and soil | Fully functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability live; sunflower Sclerotinia pressure live |
| 03 Nutrition | Fully functional | [stage-03](stage-03-nutrition.md) - 40 lb/ac reference, fixation 0.64, excess-N fruit-set penalty |
| 04 Weather and climate | Fully functional | [stage-04](stage-04-weather-and-climate.md) - GDD, heat, crusting, pod-set Ky, wet-harvest risk |
| 05 Management practices | Fully functional | [stage-05](stage-05-management-practices.md) - seedbed, header, fungicide window, no-till refusal |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - window, 10 C gate, day 170 live; 0.875 stand unpriced (DRY-05) |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - whole-field quality live; zoned stands skip quality (DRY-03) |
| 08 Harvest timing | Fully functional | [stage-08](stage-08-harvest-timing.md) - moisture, drydown, shatter, pod drop |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - whole-field complete; zoned drops Sclerotinia (DRY-04) |
| 10 Sale economics | Fully functional | [stage-10](stage-10-sale-economics.md) - lb quote, grade, splits/FM dock, caller price ignored |
| 11 Storage | Partially functional | [stage-11](stage-11-storage.md) - rot/ageing live; `dry_batch` refuses lb lots (DRY-01) |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - 22% refusal, sample grade, 0.8 fallback, zero-pay disposal |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation durable; seed cost exceeds gross (DRY-02) |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| DRY-01 | High | `dry_batch` and the Night dryer refuse lb dry-bean lots, so the 35 C drying ceiling is unreachable |
| DRY-02 | High | `seed-dry_bean` at 1 c/seed x 105,000 seeds/ac costs $1,050/ac, above the $700/ac gross ceiling |
| DRY-03 | Medium | Zoned stand growth bypasses every daily quality channel on the default opening |
| DRY-04 | Medium | Zoned harvest settlement omits the Sclerotinia disease branch |
| DRY-05 | Medium | Published 0.875 final-stand fraction is not applied to dry-bean yield |
| DRY-06 | Low | Market quote unit for dry bean is `bu` while its price and lots are pounds |
| DRY-07 | Low | Catalog declares no pollination effect but the engine applies a 0.6 pollination sensitivity |
| DRY-08 | Low | `get_field_status` has no generic next-enabling-tool for the crop |
| DRY-09 | Low | No dry-bean varieties exist in the engine or catalog |

Severity counts: 0 Critical, 2 High, 3 Medium, 4 Low. Full fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
