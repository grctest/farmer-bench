# Stage 5 - Health and biosecurity: best and worst

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Treatment/withdrawal, disease progression, pen welfare, clinical-sickness hold and vet fees are live and enforceable at both carcass outlets and the live outlet.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `treat`, `call_vet`, `report_disease`, `depopulate`, `manage_feed_safety`, health programme tools. |
| Reachable | PASS | Direct chores on an owned herd. |
| Executed | PASS | `recordTreatment`, `advanceHerdDisease`, `callVetLivestock`, `herdWelfare`. |
| Effective | PASS | Withdrawal blocks sale; clinical sick is a hard refusal; quarantine blocks; disease lowers grade/welfare. |
| Observable | PASS | Withdrawal cause/countdown, `CLINICAL_SICK_CODE`, quarantine pathogen, welfare band. |
| Settled / durable | PASS | Treatments and disease persist; vet fee posts once. |
| Repeatable | PASS | Recurrence and retreatment. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Treat | `treat {product,doseMlPerHead,route,withdrawalTicks}` | livestock owned | husbandry handler | `recordTreatment` | n/a | `herd.treatments` | withdrawal view | cost | `livestock-health.ts#recordTreatment` | source-verified |
| Withdrawal | sale | sale paths | unified gate | refuse | n/a | ticks remaining | cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Clinical sick | Night | every herd | `deriveClinicalSick` | persisted flag | `advanceHerdForTick` | `clinicalSick` | hard refusal | none | `livestock-health.ts#deriveClinicalSick`; `#isClinicallySick` | source-verified |
| Disease | Night | every herd | `advanceHerdDisease` | infection/quarantine/prevalence | same | `disease` | status | none | `livestock-disease.ts#advanceHerdDisease` | source-verified |
| Vet | `call_vet` | livestock owned | `callVetLivestock` | fee from posted ledger | n/a | care `vet` | result | vet/cash | `registry-livestock-husbandry.ts#callVetLivestock` | source-verified |
| Welfare | Night/sale | every herd | `herdWelfare` | score/band | tick + sale | health | band | premium | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

None.

## Positive evidence

- A medicated animal cannot be routed to a carcass outlet: both `process_livestock` and `send_to_processing` pass the unified gate (withdrawal/quarantine/clinical sick/standstill).
- The clinical-sickness flag is derived from persisted severity/treatment/condition/prevalence and cleared only after withdrawal and precision records clear; no caller grade can clear it.
- Vet fees are read from the freshly posted ledger, keeping the cash/ledger invariant intact.

## Negative evidence / gaps

- No feedlot-specific HPAI/BVD controls beyond the generic disease model; the pen is a high-density environment and gets the standard density risk.
- The control zone check needs a caller-supplied distance (shared with other species).
