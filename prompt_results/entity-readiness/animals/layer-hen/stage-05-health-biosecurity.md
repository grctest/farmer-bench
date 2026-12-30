# Stage 05 — Health and biosecurity (best and worst)

**Verdict: Partially functional (source-verified).**

Treatment/withdrawal, disease progression, welfare, vet call, HPAI control
zone and depopulation-indemnity are all present and live. Two open behavioral
gaps: natural HPAI does not stop lay or auto-depopulate (L-F1), and HPAI's
severity-1 state still feeds only the generic disease penalty (L-F5).

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Treatment record | `manage_livestock action=treat` | `treat` handler | `recordTreatment(groupId, product, startedTick, withdrawalTicks, animalIds?)` | tick ages treatment | `herd.treatments[]` | withdrawal clocks in observation | — | `engine/livestock-health.ts#recordTreatment` | source-verified |
| Withdrawal block | `manage_livestock action=sell`, `sell_product` (eggs) | sale gates | `withdrawalTicksRemaining` / `checkLivestockSaleAllowed` → `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` | — | `herd.treatments` | rejection `withdrawalTicksRemaining`, `blockingTreatmentId` | no cash before gate | `livestock-health.ts#withdrawalTicksRemaining`; `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Disease progression | `manage_livestock action=report_disease` (operator), natural draw | `advanceHerdDisease` nightly | decrements `daysRemaining`, rolls within-herd spread, clears at 0 | `advanceHerdForTick` night | `herd.disease` | `HERD_INFECTION` notice | — | `engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Welfare score | `get_herd_status` / observation | `herdWelfare` | density/housing/bedding/health/facility/scc score | read-only | derived | `welfare` band in observation | informs welfare sale multiplier | `engine/livestock-welfare.ts#herdWelfare` | source-verified |
| Vet call | `manage_livestock action=call_vet` | `call_vet` mapped to `callVetLivestock` | requires a `vet_visit` script; charges FEE 8,000c × reputation; clears non-reportable disease; +10 health; refuse if reportable | — | `herd.healthPct`, `herd.disease` cleared | `VET_SCRIPT_REQUIRED`, `REPORTABLE_DISEASE_HOLD` | debit `veterinary`, credit `cash` | `engine/livestock/call-vet.ts#callVetLivestock`; `registry-livestock-husbandry.ts` `call_vet` | source-verified |
| HPAI draw | — | `POULTRY_HPAI_ANNUAL_RISK = 0.001/yr`, enabled via `poultryHpaiDrawEnabled: true` | night draw for layer/broiler → `pathogen: high_path_ai`, `severity:1`, `controlZoneMiles:6.2`, `quarantined:true` | `advanceHerdForTick` night | `herd.disease` | `HERD_INFECTION` notice | — | `livestock-disease.ts#advanceHerdDisease`; `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE.poultryHpai` | source-verified |
| HPAI report/depopulate | `manage_livestock action=report_disease`, `action=depopulate` | HPAI report requires live outbreak or approved evidence (no caller minting) | `depopulationPlan` values from persisted `herd.valueCents`; indemnity = 50%; `removeHeadAndValue` | — | herd removed when remaining 0 | `DEPOPULATION_ORDER` notice | credit `cash` / credit `gov_payments` (50% of value), write-off rest | `livestock-reportable.ts#depopulationPlan`; `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Control zone blocks sales | all sale outlets | `insideControlZone` | `livestockSaleGate` → `CONTROL_ZONE_BLOCK`; product gate also runs `livestockSaleGate` per herd | — | `disease.controlZoneMiles` | rejection `CONTROL_ZONE_BLOCK` | no cash | `livestock-sale-gate.ts#livestockSaleGate` | source-verified |

## Trace

1. **Treatment**: `recordTreatment` persists `startedTick + withdrawalTicks`.
   `withdrawalTicksRemaining` is consulted by every sale outlet
   (`checkLivestockSaleAllowed` → `livestockSaleGate` → `sellLivestockProduct`).
   Eggs are listed in `RESIDUE_TESTED_PRODUCTS` (`eggs → ['layer']`), so an
   active withdrawal blocks egg sale.
2. **Disease**: `advanceHerdDisease` runs each Night, rolls new infections with
   density/ranging/shared-water inputs, decrements `daysRemaining`, and clears
   disease at 0. Layer is included in the natural HPAI draw.
3. **Welfare**: `herdWelfare` returns a 0-100 score used by the processor/welfare
   premium and observation.
4. **Vet**: `callVetLivestock` is reachable via `manage_livestock action=call_vet`
   and settles through the ledger. It refuses reportable pathogens.
5. **HPAI**: the natural draw sets `severity: 1`, quarantine and a 6.2-mile
   control zone. `report_disease` then issues standstill; `depopulate` removes
   the flock and pays 50% indemnity from persisted `valueCents`. Products and
   live heads from a control-zone flock are blocked at every outlet.

## Findings

- **L-F1 (High)**: the natural HPAI draw does not zero egg output and does not
  itself depopulate the flock. `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate`
  is only read inside `depopulationPlan`, so infection reduces health/mortality
  but the flock keeps accruing `productUnits` until the agent acts.
- **L-F5 (Medium)**: severity-1 HPAI feeds only the generic `diseasePenalties`
  path; there is no explicit HPAI mortality surge or immediate quarantine
  length (`REPORTABLE_STANDSTILL_DAYS`) applied by the natural draw beyond the
  queue flag.
