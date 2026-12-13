# Stage 5 - Health and biosecurity: best and worst

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Treatment, withdrawal, disease progression, welfare, vet fees and HPAI reporting/depopulation indemnity are live; a natural HPAI infection exists under `realism_v1` but does not itself create the control zone or depopulation chain (L-F04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock` actions `treat`, `call_vet`, `report_disease`, `standstill_status`, `depopulate`, `manage_feed_safety`; `schedule_health_programme` / `run_herd_diagnostic`. |
| Reachable | PASS | Vet call and treatment are direct chores; report/depopulate require an owned herd and a positive head/reason. |
| Executed | PASS | `recordTreatment` persists a course; `advanceHerdDisease` progresses/creates disease; `orderStandstill` persists quarantine and control zone; `depopulateFollowup` removes head and posts indemnity. |
| Effective | PASS | `withdrawalTicksRemaining` blocks egg and spent-hen sales through the unified sale gate; HPAI blocks movement and pays indemnity on removed book value.
| Observable | PASS | Withdrawal cause view, `MILK_HOLD`, `QUARANTINE_BLOCK` with pathogen, `standstill_status`, depopulation notice.
| Settled / durable | PASS | Treatments, disease and standstill persist; indemnity is once per depopulation call on removed value.
| Repeatable | PASS | Diseases can recur; treatments can be repeated after withdrawal.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Treat | `manage_livestock action=treat {product,doseMlPerHead,route,withdrawalTicks}` | livestock owned | husbandry treat handler | `recordTreatment` appended | n/a | `herd.treatments[]` | `withdrawal` in detail view | vet/product cost | `livestock-health.ts#recordTreatment` | source-verified |
| Withdrawal gate | any livestock sale | sale paths | `livestockSaleGate` -> `checkLivestockSaleAllowed` | refuses sale | n/a | reads `startedTick + withdrawalTicks` | countdown + cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Disease | Night | every herd | `advanceHerdDisease` | stamps disease, quarantine, prevalence; natural HPAI draw under `poultryHpaiDrawEnabled` | `advanceHerdForTick` | `herd.disease` | herd status, notices | none | `livestock-disease.ts#advanceHerdDisease` | source-verified |
| Report HPAI | `manage_livestock action=report_disease {pathogen,severity}` | livestock owned | `reportDiseaseFollowup` | `orderStandstill` -> `controlZoneMiles` 6.2 | n/a | `herd.disease.controlZoneMiles` | standstill status | none | `livestock-reportable.ts#orderStandstill` | source-verified |
| Depopulate | `manage_livestock action=depopulate {head or all, reason}` | reportable standstill active | `depopulateFollowup` | `removeHeadAndValue`, write-off, indemnity | n/a | herd removed / reduced | `DEPOPULATION_ORDER` notice | cash debit / gov_payments credit at `DEPOPULATION_INDEMNITY_RATE` of removed value | `registry-livestock-followups.ts#depopulateFollowup`; `livestock-reportable.ts#depopulationPlan` | source-verified |
| Vet | `manage_livestock action=call_vet` | livestock owned | `callVetLivestock` | fee from posted ledger cash | n/a | care ledger `vet` | result | vet/cash entry | `registry-livestock-husbandry.ts#callVetLivestock` | source-verified |
| Welfare | Night | every herd | `herdWelfare` | score/band/premium | `advanceHerdForTick` + sale | health, bedding, space | `welfare.band` | premium at sale | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

- **L-F04 (Medium)** - `advanceHerdDisease` can stamp natural HPAI on a layer when `poultryHpaiDrawEnabled` is true (realism_v1 passes true), but the natural infection carries no `controlZoneMiles` and cannot be depopulated until an explicit `report_disease high_path_ai` order. The prompt's "no natural poultry draw" note is stale, while "HPAI catastrophe is operator-ordered" remains true. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f04).

## Positive evidence

- Withdrawal is one chain: the sale gate reads the longest outstanding course; the observation layer only names the cause and converts ticks to days.
- Depopulation indemnity is computed from `valueRemovedCents` (source truth), not a caller label, and `indemnityRate` is reported as ignored if supplied.
- A depopulated herd is removed or reduced before any further lay or sale; `assertLivestock` validates treatment records.

## Negative evidence / gaps

- Natural HPAI does not persist the control zone or trigger depopulation by itself; an agent must recognize the infection and issue the report. No alert was found that names `report_disease` for the natural draw (observation is the herd disease status).
- Layer vaccination against HPAI is not modelled as effective in the standstill path; vaccination coverage reduces generic disease risk only.
