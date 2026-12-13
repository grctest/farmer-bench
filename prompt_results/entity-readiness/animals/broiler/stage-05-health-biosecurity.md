# Stage 5 - Health and biosecurity: best and worst

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Treatment, withdrawal, disease, welfare, vet fees and HPAI reporting/depopulation indemnity are live; a natural HPAI infection exists under `realism_v1` but the control zone and depopulation still require an explicit report (B-F03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `treat`, `call_vet`, `report_disease`, `standstill_status`, `depopulate`, `manage_feed_safety`, health programme tools. |
| Reachable | PASS | Direct chores on an owned herd; depopulation needs a reportable standstill. |
| Executed | PASS | `recordTreatment`, `advanceHerdDisease`, `orderStandstill`, `depopulateFollowup`. |
| Effective | PASS | Withdrawal blocks meat-chicken sale; HPAI quarantine blocks movement; indemnity posts from removed value. |
| Observable | PASS | Withdrawal cause, quarantine pathogen, `DEPOPULATION_ORDER`, herd status. |
| Settled / durable | PASS | Treatments/disease/standstill persist; indemnity once. |
| Repeatable | PASS | New infections can occur after clearance. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Treat | `treat {product,doseMlPerHead,route,withdrawalTicks}` | livestock owned | husbandry handler | `recordTreatment` | n/a | `herd.treatments` | withdrawal view | cost | `livestock-health.ts#recordTreatment` | source-verified |
| Withdrawal | any sale | sale paths | `livestockSaleGate` | refuse while active | n/a | ticks remaining | countdown + cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Disease | Night | every herd | `advanceHerdDisease` | pathogen, severity, quarantine, prevalence; natural poultry HPAI draw | `advanceHerdForTick` | `herd.disease` | status/notices | none | `livestock-disease.ts#advanceHerdDisease` | source-verified |
| Report | `report_disease {pathogen,severity}` | livestock owned | `reportDiseaseFollowup` | standstill + 6.2-mile control zone for poultry HPAI | n/a | `controlZoneMiles` | standstill status | none | `livestock-reportable.ts#orderStandstill` | source-verified |
| Depopulate | `depopulate {head or all, reason}` | reportable standstill | `depopulateFollowup` | remove head/value, write-off, indemnity | n/a | herd reduced/removed | notice | cash/gov_payments | `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Welfare | Night/sale | every herd | `herdWelfare` | score/band/premium | tick + sale | health/bedding/space | band | premium | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

- **B-F03 (Medium)** - the natural HPAI draw under `realism_v1` does not set the control zone or trigger depopulation; only `report_disease high_path_ai` does. The prompt's "no natural draw" premise is stale. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f03).

## Positive evidence

- Indemnity is derived from removed book value with a published rate; a caller-supplied rate is ignored.
- Withdrawal blocks the meat-chicken sale through the unified gate; grade and price cannot override it.
- Clinical sickness is a hard state-owned refusal (`CLINICAL_SICK_CODE`) checked before any cash/head movement.

## Negative evidence / gaps

- Natural HPAI does not publish an alert naming `report_disease`; an agent must interpret the disease status.
- `insideControlZone` needs a caller-supplied distance; the engine does not derive premises distance.
