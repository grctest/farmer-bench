# Stage 5 - Health and biosecurity

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

ASF carries a 3-mile standstill and a 30-day trace-back lock; PRRS is reportable
too. The lock must survive ticks and block movement and sale until 30 days
elapse, and no caller may self-certify a herd disease-free. Treatment,
withdrawal, DON feed refusal and bought-in quarantine must reach persisted herd
state. Cleaning, disinfection and mortality recording must persist.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=report_disease` (`pathogen`, `standstillDays`, `severity`, `evidenceArtifactId`) | `registry-livestock.ts` action table; followups | `reportDiseaseFollowup` -> `orderStandstill` | writes `herd.disease` with `daysRemaining`, `quarantined`, `standstillRadiusMiles` (ASF/PRRS) | Night decrement | `HerdDiseaseState`; standstill radius bounded in herd care state | `STANDSTILL_ORDER` notice | none | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | source-verified |
| Exposed | `manage_livestock action=standstill_status` | same | `standstillFollowup` | read-only | none | n/a | returns days remaining/radius | none | same | source-verified |
| Exposed | `manage_livestock action=treat` (`product`, `doseMlPerHead`, `route`, `withdrawalTicks`, scope) | same | treatment handler -> `recordTreatment` | appends `TreatmentRecord`, precision record, per-animal withdrawal stamps | Night disease spread reduces while treated | treatments bounded; withdrawal clock | withdrawal cause view | veterinary cost | `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified |
| Exposed | `manage_livestock action=depopulate` (`head` or `all:true`, `reason`) | same | `depopulateFollowup` -> `depopulationPlan` | removes head/value, posts indemnity | none | herd value/head | result head/value | 50% indemnity receivable | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` | source-verified |
| Exposed | `quarantine_herd` (`herdId`, `days` 0-90, default 14) | `livestock.ts#livestockToolEntries` order 81.12 | `quarantineHerd` | `quarantineUntilDay`, never shortened | sale gate reads it | herd field | enabling `standstill_status` | none | `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd` | source-verified |
| Exposed | `issue_vet_script` (92.9) and `manage_livestock action=vet` | `src/farmbench/tools/registry/animal-care.ts` | `issueVetScriptForState`, `callVetLivestock` | writes `vetScripts`; vet clears disease | none | scripts bounded 24 | script echo | 8,000 + 8,000 cents | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Reachable | ASF/PRRS on a healthy herd need no persisted outbreak (only HPAI is gated) | `reportDiseaseFollowup` | same | standstill order | Night | disease record | notice | none | same | source-verified |
| Executed | Night `advanceHerdDisease` decrements `daysRemaining`, grows bounded prevalence and clears the record at zero | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | Night tick | prevalence, severity decay, removal | `advanceHerdForTick` | bounded 0..100 prevalence | `HERD_PREVALENCE` when rising | none | same | source-verified |
| Effective | `livestockSaleGate` blocks `QUARANTINE_BLOCK` on disease quarantine and `STANDSTILL_BLOCK` on persisted radius; every outlet calls it | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | sale handlers | none | none | persisted reads | coded refusal + enabling tool | none | same | source-verified |
| Effective | a vet visit deletes the whole disease object, including an ASF standstill, before 30 days | `callVetLivestock` -> `clearHerdDisease` | action handler | removes `disease` | none | record gone | `clearedDisease` echo | fee | `src/farmbench/engine/livestock-disease.ts#clearHerdDisease` | source-verified |
| Effective | withdrawal blocks sale: `withdrawalTicksRemaining = max(0, start + withdrawal - current)`; per-animal scoping supported | `livestock-health.ts#withdrawalTicksRemaining`, `saleGateForHerd` | sale gate | none | none | treatment records | WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL | none | same | source-verified |
| Effective | DON/mouldy active lot: `feedHazardHealthFactor` cuts feed quality, adds health penalty and mortality | `livestock-tick.ts` hazard block -> `feedHazardHealthFactor` | Night | health, mortality | Night | active lot persisted on `feedLot.feedLotId` | `NOTICE-FEEDHAZARD-*` | none | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` | source-verified |
| Effective | caller clear flags ignored: `certificateOnFile`, `clearStandstill`, `quarantineCleared`, `withdrawalCleared`, ... | `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` | movement handler | none | none | echoed ignoredArgs | none | none | same | source-verified |
| Effective | bought-in quarantine is its own bounded authority; sale gate blocks until the persisted day | `quarantineHerd` | tool | `quarantineUntilDay` | sale gate | herd field | QUARANTINE_BLOCK days | none | same | source-verified |
| Observable | herd status publishes disease, withdrawal, quarantine and standstill with countdowns | `get_herd_status`, `standstill_status` | read paths | none | none | persisted | detail view | none | `src/farmbench/engine/observe-views.ts#herdDetailView` | source-verified |
| Settled | mortality settles head loss and book value once; dead stock stays visible to the disposal clock | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | Night | head, value, debt | Night | write-off entries | HERD_ATTRITION | livestock write-off | same | source-verified |

## Trace

1. An agent reports a pathogen: `reportDiseaseFollowup` calls `orderStandstill`.
   For `asf`/`prrs` it persists a 30-day `daysRemaining`, `quarantined: true`
   and a 3-mile `standstillRadiusMiles` from `CALIBRATED_DISEASE_RESPONSE.asfSwine`.
2. Every sale outlet calls `livestockSaleGate`, which returns
   `QUARANTINE_BLOCK` for this herd and `STANDSTILL_BLOCK` for premises inside
   the persisted radius (distance from caller or persisted premises match).
3. Each Night `advanceHerdDisease` decrements `daysRemaining`; at zero it
   removes the disease record. Movement clear flags are echoed, not honoured.
4. An 8,000-cent vet script plus an 8,000-cent vet visit removes the disease
   record immediately (`clearHerdDisease`), which is the bypass in SW-05.
5. Treatments persist withdrawal records; `withdrawalTicksRemaining` blocks
   sale until the longest course ends; per-animal scoping exists.
6. A hazardous active feed lot is priced through `feedHazardHealthFactor`
   (quality cut, health penalty, mortality), with a named notice.
7. `quarantine_herd` persists a separate 14-day (max 90) deadline that the
   sale gate reads.

## Findings

- **SW-05** (High): vet visit clears ASF/PRRS standstill before the 30-day
  lock.
- **SW-12** (Medium): ASF/PRRS can be self-declared on a healthy herd and never
  occur naturally.
- **SW-14** (Low): standstill-radius distance is caller-supplied for distinct
  premises.
- **SW-01** is closed: the standstill and trace-back data are persisted and
  sale-gated (source-verified).
- **SW-04** is closed at source: quarantine and feed-hazard consequence are
  persisted, not cosmetic.

## Stage verdict rationale

The standstill, quarantine, withdrawal, feed-hazard and mortality paths exist
and are sale-gated, but the 30-day lock can be bought off with a vet script and
the reportable disease itself has no natural introduction gate. Partial.
