# Stage 5 - Health and biosecurity (reportable disease, withdrawal, quarantine)

**Status: Partially functional (source-verified).** ASF/PRRS orders persist a 3-mile radius and a 30-day lock, treatments and withdrawals gate live sales, and quarantine is a real persisted deadline. The reported lock can be cleared early by a paid vet visit, and the radius fails open for a second swine herd.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| ASF/PRRS are reportable swine pathogens | `manage_livestock action:report_disease` | `livestock-reportable.ts#SWINE_REPORTABLE_PATHOGENS`, `#REPORTABLE_PATHOGENS`; `registry-livestock-followups.ts#reportDiseaseFollowup` | `herd.disease` | `STANDSTILL_ORDER` notice | none | source-verified |
| 3-mile radius and 30-day lock are calibrated, not caller-set | report | `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE.asfSwine` (`standstillMiles 3`, `traceBackLockDays 30`); `orderStandstill` ignores `standstillDays` | `disease.standstillRadiusMiles`, `daysRemaining` | standstill status | sale/movement blocks | source-verified |
| Lock survives ticks and blocks sale/movement | tick, sale, movement | `livestock-disease.ts#advanceHerdDisease` decrements `daysRemaining`; `livestockSaleGate` `QUARANTINE_BLOCK`; `insideStandstillRadius`; `livestock-movements.ts#issueMovementCertificate` | disease record | gate codes | none | source-verified |
| Radius is enforced across herds | sale | `livestock-sale-gate.ts#persistedZoneDistanceMiles` (0 only for same premises or a recorded movement); fail-closed branch `isAvianFlockSpecies` only | premises, movements | block reason | none | source-verified |
| Treatment + withdrawal gate | `treat`, `drench`, sale | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `checkLivestockSaleAllowed` | treatments | withdrawal alert | sale refusal | source-verified |
| Bought-in quarantine is a real deadline | `quarantine_herd` | `registry-livestock-sales.ts#quarantineHerd` (14 default, 90 max) -> `quarantineUntilDay`; gate reads it | `quarantineUntilDay` | status | sale refusal | source-verified |
| Reportable disease is not caller-cleared | `call_vet`, `issue_vet_script` | `livestock/call-vet.ts#callVetLivestock` -> `clearHerdDisease`; `animal-care.ts#issue_vet_script` has no reportable guard | disease removed | cleared disease in result | 8,000 c vet | source-verified |
| DON refusal | `feed` | see stage 3 (SW-M3) | lot assay | notice | health | source-verified |

## Trace

`report_disease asf` (or `prrs`) produces a state-owned order: quarantined, 3-mile
radius, 30 days, severity, no caller shortening. The sale gate refuses the herd
itself (same premises => distance 0) and any herd with a recorded movement row to
that premises. Each Night decrements the lock; at zero the disease record is
removed and sales resume. A paid vet script plus `call_vet` can also remove the
record immediately. `quarantine_herd` sets an independent deadline for bought-in
stock (manual, not automatic at purchase).

## Findings

- **SW-H1 (High):** a reportable ASF/PRRS lock can be cleared early by a paid vet
  visit. `callVetLivestock` calls `clearHerdDisease` with no reportable-disease
  guard, so the 30-day trace-back lock, 3-mile radius and quarantine all disappear
  after an 8,000 c visit. Fix: in `clearHerdDisease` (or `callVetLivestock`) refuse
  to clear `asf`/`prrs`/`high_path_ai` orders; require the order to expire or a
  depopulation path. Positive: a vet call on an ASF herd returns a refusal naming
  `depopulate`. Negative: a respiratory infection is still cleared.
- **SW-M5 (Medium):** the 3-mile radius fails open for a second swine herd.
  `persistedZoneDistanceMiles` returns `undefined` unless the herds share a premises
  or a movement row, and the fail-closed branch covers only poultry, so another
  swine herd on the same farm can sell during an ASF lock. Fix: for swine
  reportable orders, treat an unresolved distance as inside the radius (or resolve
  all herds on the same farm to 0). Positive: the second herd is blocked.
  Negative: unrelated species are unchanged.
- Prior SW-06 (no bought-in quarantine) is now resolved at source: `quarantine_herd`
  exists with a bounded deadline (it is manual, not applied at purchase).
