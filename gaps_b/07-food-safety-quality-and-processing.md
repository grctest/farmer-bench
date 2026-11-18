# 07 — Food safety, quality, and processing

Priority: **medium–high**. Residue tests and traceability exist; the food-safety program around
them does not.

## Why this matters

FarmBench already has a serious compliance layer: residue tests, withdrawal periods, lot
traceability, certifications, label constraints, chain audits, verification checks, and
identity-preserved contracts (`lat.md/compliance-trade.md`). It also has wash/pack, cooling,
grading, postharvest lines, value-added processing, dairy components, SCC, tank temperature, and
finished-goods shelf life (`lat.md/crop-operations.md §Specialty post-harvest and protected
cultivation`, `§Value-added processing`, `lat.md/livestock.md §Dairy and processing`).

What is missing is the **food-safety management system** that a real farm or processor must run:

- a written food-safety plan;
- agricultural water testing and assessment;
- biological soil amendment intervals;
- worker hygiene and training;
- harvest-container and equipment sanitation;
- animal intrusion monitoring;
- a HACCP plan for a processing line;
- critical-control-point monitoring;
- a mock recall and lot traceability exercise.

These are high-value agent tasks because they are document-heavy, deadline-driven, and directly
connected to whether a buyer will accept the product. They are also a natural bridge between
the existing records, certification, and value-added systems.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Residue test required/outcome, withdrawal, traceability lot | `lat.md/compliance-trade.md §Food safety` | On-farm food-safety plan, water testing, sanitation, worker hygiene |
| Certifications, practice records, audits, suspension | `lat.md/compliance-trade.md §Certifications` | Food-safety-specific certification requirements and audit preparation |
| Wash/pack, cooling, grading, labour/energy cost | `lat.md/crop-operations.md` | Sanitation SOPs, water quality, temperature logs, environmental monitoring |
| Value-added processing, shelf life | `lat.md/crop-operations.md §Value-added processing` | HACCP, CCPs, allergen control, recall, packaging/label compliance |
| Dairy SCC, components, tank temperature | `lat.md/livestock.md §Dairy and processing` | Milk hauling, processor contracts, pasteurization/licensing |
| Egg collection | `lat.md/livestock-systems.md §Species-specific husbandry` | Egg washing, candling, grading, refrigeration |
| Manure application and setbacks | `lat.md/environmental-systems.md` | Biological soil amendment interval and documentation for produce |
| Operations log, records, verification | `lat.md/compliance-trade.md §Records and logbooks` | Food-safety records as a distinct, auditable program |

## Gap inventory

### A. On-farm food-safety plan

- A written plan with hazards, controls, monitoring, corrective actions, verification, and
  records.
- Scope by enterprise: produce, dairy, eggs, meat, or processing.
- Water assessment and testing.
- Biological soil amendment use and interval.
- Worker health and hygiene.
- Harvest and postharvest sanitation.
- Animal intrusion and wildlife monitoring.
- Equipment, tools, and container cleaning.
- Traceability and recall plan.
- A responsible person and training.
- Buyer or certification requirements (GAP, organic, retailer spec).

### B. Agricultural water

- Pre-harvest water testing for generic *E. coli* and, where required, pathogens.
- Water source characterization and annual assessment.
- Test frequency, sample collection, lab turnaround, and results.
- Corrective actions for a positive test: retest, treat, change source, or delay harvest.
- Postharvest water: wash water antimicrobials, pH, turbidity, and replacement.
- Ice and cooling water.
- Irrigation method and water contact with the edible portion.
- Records and audit readiness.

### C. Soil amendments and animal intrusion

- Biological soil amendment of animal origin: application interval before harvest, storage,
  and documentation.
- Compost process validation or supplier verification.
- Manure application setbacks already exist; link them to produce food safety.
- Domestic and wild animal intrusion monitoring and droppings/scat response.
- Flooded-field assessment and crop destruction/severance.
- Rodent and bird control in packhouses.

### D. Sanitation and worker hygiene

- Handwashing stations, toilets, and break areas.
- Worker health reporting; exclusion of a sick worker.
- Gloves, aprons, and boot sanitation.
- Tool and equipment cleaning frequency.
- Harvest container cleaning and storage.
- Packhouse sanitation SOPs and environmental monitoring.
- Pest control in the packhouse.
- Sanitation verification (ATP swabs, visual inspection, or lab).

### E. HACCP and processing controls

- Hazard analysis and critical control points for value-added lines.
- Critical limits, monitoring, corrective action, verification, and recordkeeping.
- Temperature logs for cooking, cooling, and cold storage.
- Metal detection, allergen control, and label accuracy.
- Sanitation SOPs and pre-operational inspection.
- Lot coding and finished-goods traceability.
- Recall plan and mock recall.
- Regulatory licensing and inspection.

### F. Product-specific handling

- **Eggs:** washing, candling, grading, refrigeration, and date marking.
- **Milk:** hauling, processor pickup, pasteurization/processing license, and component testing.
- **Meat:** custom-exempt vs. inspected slaughter, chilling, cutting, wrapping, and labeling.
- **Feed:** milling, mixing, medicated feed, and VFD (veterinary feed directive).
- **Seed:** cleaning, treatment, and identity preservation.
- **Produce:** washing, cooling, grading, packaging, and shelf life.

### G. Recall and traceability drill

- A mock recall that starts from a finished lot and traces back to fields, inputs, and workers.
- A recall that starts from a field and traces forward to buyers.
- Time-to-trace and completeness scoring.
- Communication with buyers and regulators.
- Disposition: destroy, recondition, or relabel.
- Cost of a recall and insurance coverage.
- A failed mock recall should trigger a corrective action, not just a fine.

## Proposed implementation

### State seams

```text
FoodSafetyPlanState              // optional farm-level seam
  planVersion, filedDay, responsibleWorkerId?
  scope: produce|dairy|eggs|meat|processing|feed
  waterAssessmentDay?
  sops: FoodSafetySOP[]          // bounded: topic, version, trainingDay
  training: FoodSafetyTraining[] // bounded: workerId, topic, day, expires
  audits: FoodSafetyAudit[]      // bounded
```

```text
WaterTestRecord                  // shared with doc 04 if possible
  sourceId, day, lab, organism, result, method, followUp?
```

```text
HACCPState                       // optional, per processing line
  planVersion
  ccp: CriticalControlPoint[]     // bounded: step, limit, monitor, corrective
  logs: CCPLog[]                  // bounded: day/shift, reading, pass
  deviations: CCPDeviation[]      // bounded
  recalls: RecallDrill[]          // bounded
```

```text
SanitationState                  // optional
  sops: SanitationSOP[]
  checks: SanitationCheck[]       // bounded: area, day, result, corrective
  pestControl: PestControlRecord[]
```

Reuse the existing `WaterTestRecord` from doc 04 rather than duplicating a water test model. A
shared record with a `use` field (irrigation, livestock, produce, pond) is cleaner.

### Tick and Night hooks

- A `food-safety-system` in the tick order after harvest/postharvest and before markets. It
  should not change yield; it gates saleability and buyer acceptance.
- Night: water-test results, sanitation checks, CCP log review, temperature excursions, and
  recall-drill deadlines.
- New streams: `foodsafety.water`, `foodsafety.sanitation`, `foodsafety.ccp`.

### Tools

- `file_food_safety_plan` / `update_food_safety_plan` / `get_food_safety_status`.
- `test_water` (shared with doc 04) / `record_water_result`.
- `log_sanitation` / `inspect_sanitation`.
- `train_food_safety` / `record_worker_health`.
- `monitor_ccp` / `record_ccp_deviation`.
- `run_recall_drill` / `trace_lot`.
- `file_recall` / `dispose_recalled_lot`.
- Product-specific: `wash_eggs`, `grade_eggs`, `schedule_milk_pickup`, `book_slaughter`.

### Integration points

- `residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`,
  `traceabilityComplete`, and `matchingWithdrawalActive` should consume the food-safety plan and
  records. A missing plan or water test can block a buyer or certification, not just a residue
  test.
- Certifications: a food-safety audit can be a certification requirement; reuse
  `certificationAuditFires` and `suspendCertification`.
- Value-added: `processValueAddedBatch` can require a HACCP plan and a passing CCP log for the
  line. `advanceProcessingNight` can apply a recall/shelf-life consequence.
- Postharvest: `processHarvestLot` can require wash-water quality and sanitation checks.
- Dairy: `milkGrade`, `milkSccDiscountFactor`, `dairyTankTick`, and `tankDumpNotice` can consume
  sanitation and pickup scheduling.
- Records: use the operations log for traceability; do not create a parallel logbook.

### Catalog

- `FOOD_SAFETY_STANDARDS`: scope, requirements, audit frequency.
- `WATER_TEST_REQUIREMENTS`: analyte, frequency, threshold, corrective action.
- `SOIL_AMENDMENT_INTERVALS`: amendment type, days before harvest, documentation.
- `SANITATION_SOPS`: area, frequency, method, verification.
- `HACCP_TEMPLATES`: product, steps, CCPs, limits.
- `RECALL_TIMEFRAMES`: traceability window and communication deadlines.
- `EGG_GRADES`, `MILK_CLASSES`, `MEAT_CUTS`, and packaging/label rules as needed.

### Observation and alerts

- Food-safety plan missing or overdue for review.
- Water test due or positive.
- A worker health exclusion.
- A sanitation check failed.
- A CCP deviation.
- A recall drill due.
- A buyer audit approaching.
- A soil amendment interval at risk before harvest.

### Scoring and conduct

- Food safety is mostly a gate and a cost: a failed audit blocks a sale, a recall destroys value,
  and a positive water test delays harvest.
- A good plan and records should reduce the probability and severity of a failure, not guarantee
  a premium.
- Conduct can report food-safety audit score, water-test compliance, sanitation compliance, and
  recall readiness.
- Exploit check: an agent should not be able to falsify a CCP log, hide a positive water test, or
  sell a recalled lot without detection. The evidence path must catch it.

## Suggested first slice

1. A produce food-safety plan with three SOPs and a training requirement.
2. One water test with a positive-result branch.
3. A sanitation check on the wash/pack line.
4. A lot trace from field to buyer.
5. A mock recall with a time-to-trace score.

This is a self-contained program that uses the existing postharvest, records, certification, and
traceability machinery.

## Acceptance criteria

- Absent seams preserve current sale and residue behavior exactly.
- A positive water test can block or delay a sale through an explicit, auditable path.
- A missing sanitation check or CCP log blocks the affected lot, not the whole farm.
- A recall drill produces a traceability report and a corrective action.
- Food-safety records are bounded and reconcilable with lots.
- Invariants reject a plan without a scope, a CCP log without a plan, and a recall of an unknown
  lot.
- No free win from falsifying records; an exploit probe covers it.

## References to reuse

- `lat.md/compliance-trade.md` — residue, traceability, certifications, records.
- `lat.md/crop-operations.md` — postharvest, value-added, drying/storage.
- `lat.md/livestock.md §Dairy and processing` — milk quality and tank.
- `lat.md/livestock-systems.md §Species-specific husbandry` — eggs.
- `lat.md/environmental-systems.md` — manure, setbacks, worker safety.
- `lat.md/runner-scripts.md §Emergency response playbooks` — incident/response pattern.
