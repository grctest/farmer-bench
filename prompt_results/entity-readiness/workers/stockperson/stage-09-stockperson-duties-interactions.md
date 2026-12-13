# Stage 9 - Stockperson duties and interactions with herds, crops, machines and stakeholders

Stage verdict: **Partially functional** - the core-loop defect.

Where the stockperson does run a care task, the manual path reaches real herd state; the Night duty round does not settle the same way, and the drench does not clear the FEC it claims to clear.

## Trace

| Duty | Manual path (source-verified) | Night duty path |
|---|---|---|
| vaccinate | 5,000 c, cold chain, `vaccinateHerd` (animal-care.ts:588-620) | +1 health and a stamp, no cost, no immunity (workforce.ts:730) |
| deworm/vet/foot_trim | 1,500/15,000/3,000 c, diagnostics (`recordStateDiagnostics`, care.ts:541-545) | +1/+1/+5 health, no cost, no diagnostic |
| shear | wool clip via `applyWoolClip` (animal-care.ts:620-635) | stamp only, no wool |
| inspect | diagnostics stamp | stamp only |
| FEC drench | fee, efficacy, treatment/withdrawal, `drenchPlanId` (registry-livestock-parasites.ts:111-190) | - |
| Footbath | fee, `recordFootbath` clears lameness for 21 days (animal-care.ts:1853-1900; livestock-husbandry.ts:904-918) | - |
| Health programme | skill-gated, cert-gated, records SCC/FEC/BCS (herd-health-programme.ts:206-330) | - |

## Findings

- **STK-01 (High)** - [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] (730) records
  stockperson care tasks without `CARE_TASK_SPECS[task].costCents` or the husbandry domain logic;
  [[src/farmbench/engine/workforce.ts#runDutyRound]] (517-529) charges the cost manually.
  `recordCareTask` still applies the health delta (care.ts:582-592).
- **STK-05 (Medium)** - `manage_livestock action:drench` sets `drenchPlanId` and raises health but
  never lowers the persisted `parasiteProgramme.fecEpg` (registry-livestock-parasites.ts:143-190);
  the only writer of `fecEpg` is `fec_test` (registry-livestock-parasites.ts:40-105). The paddock
  parasite load (`parasiteLoadForHerd`, livestock-husbandry.ts:999-1028) is a separate field with
  no treatment writer, so "burden cleared" is not written to any state.
- **STK-04 (Medium)** - BCS, footbath, quarantine and movement do not bind the stockperson.
