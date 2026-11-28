# Stage 4 — Application

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/manure.ts#manureToolEntries; schema: field_id, herd_id, manure_kg, application_method; optional incorporation/water-class/setback/snow/AU-capacity/emergency-variance | source-verified |
| Reachable | Partially functional | * phase; mutation blocked during non-interactive Night | source-verified |
| Executed | Partially functional | calculateManureNutrients (:456), validateManureProfile (:349), validateManureApplicationRecordUnits (:388), manureSetbackCheck (:630), manureVolatilizationLossFraction (:313), manureWinterSpreadAssessment (:205), manureIncorporationTiming (:701); Night caller: Direct tool mutation at M/A/E; Night reads records for drawdown | source-verified |
| Effective | Partially functional | Records manureApplicationRecords; calculateManureNutrients distinguishes gross totalN from efficacy-scaled appliedN | source-verified |
| Observable and recoverable | Partially functional | manureAlerts surfaces setback/winter exposure; source symbols: tools/registry/manure.ts#manureToolEntries | source-verified |
| Settled and durable | Partially functional | No direct sale; nutrient value emerges through yield at harvest; state/invariants: Application seam persisted; validateManureApplicationRecordUnits guards units | source-verified |
| Repeatable and economical | Partially functional | Current behavior is free will with reduced efficacy and inspection exposure, not a hard winter/setback refusal; MANURE_SETBACK_M (:560) and isWithinProvisionalWinterManureBan (:118) are advisory gates. All named nutrient helpers exist (source-verified); no labor/machinery/spreading cost is modeled. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | apply_manure (*) | source-verified |
| Exact schema (aliases / required / alternatives) | field_id, herd_id, manure_kg, application_method; optional incorporation/water-class/setback/snow/AU-capacity/emergency-variance | source-verified |
| Registration entry (exactly one) | tools/registry/manure.ts#manureToolEntries | source-verified |
| Availability predicate | * phase; mutation blocked during non-interactive Night | source-verified |
| Handler | calculateManureNutrients (:456), validateManureProfile (:349), validateManureApplicationRecordUnits (:388), manureSetbackCheck (:630), manureVolatilizationLossFraction (:313), manureWinterSpreadAssessment (:205), manureIncorporationTiming (:701) | source-verified |
| Engine mutation | Records manureApplicationRecords; calculateManureNutrients distinguishes gross totalN from efficacy-scaled appliedN | source-verified |
| Scheduler / Night caller | Direct tool mutation at M/A/E; Night reads records for drawdown | source-verified |
| Persisted state and invariants | Application seam persisted; validateManureApplicationRecordUnits guards units | source-verified |
| Observation / alert | manureAlerts surfaces setback/winter exposure | source-verified |
| Ledger / NAV settlement | No direct sale; nutrient value emerges through yield at harvest | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Current behavior is free will with reduced efficacy and inspection exposure, not a hard winter/setback refusal; MANURE_SETBACK_M (:560) and isWithinProvisionalWinterManureBan (:118) are advisory gates. All named nutrient helpers exist (source-verified); no labor/machinery/spreading cost is modeled. source-verified.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — MMP status advertises unconfigured cadence while a live Night sweep enforces it

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
