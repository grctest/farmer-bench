# Stage 11 — Death, disposal and disease failure

**Stage verdict: Partially functional.** Mortality removes head and writes a death movement that starts the disposal clock; `livestockSaleGate` blocks dead/quarantined/withdrawal animals; `depopulationPlan` and disposal work carry real costs; disease/quarantine persist across ticks. But a failed biosecurity response can be truncated by the caller-controlled standstill length, and an aged sow cannot be culled through a lifespan path. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Mortality removes animal from herd | source-verified | `livestock-tick.ts:1174-1189` (`deaths = headAfterFox - updated.head`, death movement); `livestock.ts#mortalityCheck:158` | pass |
| Dead stock cannot become cash/inventory | source-verified | `livestockSaleGate` codes incl. `DEADSTOCK_NOT_SALEABLE:47`; `lotFoodSafetyBlock:89-102`; sale paths call the gate | pass |
| Disposal (rendering/burial/composting) is a real work path with a cost | source-verified | `care.ts#CARE_TASK_SPECS.dispose:111-115` (2,500¢), `#recordDisposalCareTask:500`; `animal-care.ts:1003-1014` (vet + disposal cents); `predation.ts#chooseDisposalMethod`; `livestock-husbandry.ts#disposalCompoundCharge` | pass |
| Ledger/invariants reject a receivable for dead/quarantined animal | source-verified | `livestockSaleGate:236-337` before payout; `assertStateInvariants:89` non-negative head/value; no explicit "dead receivable" invariant | pass via gate, no invariant |
| Failed biosecurity / overdue ASF trace-back / ignored DON refusal produce durable observable failure | source-verified | `advanceHerdDisease:150-167` decrements days; `observe-alerts.ts:1109,1280,1317`; `livestock-tick.ts:907-940` hazard health cut | partial (**SW-02**) |
| Rollback path for sale attempted after death | source-verified | dispatch `invokeBatch` transactional rollback (`tools.md#Dispatcher sessions`); sale gate rejects before any state write (`markets.ts:991-1023`) | pass |
| Aged/unproductive sow cull (900 d, 0.4 replacement) | source-verified | `cullClassForHerd:1242-1295` no age branch | **fail (SW-03)** |
| Caller can shorten ASF failure window | source-verified | `registry-livestock-followups.ts:375-379`; `livestock-reportable.ts:114-117` | **fail (SW-02)** |

## Public tool / action and exact schema

- `manage_livestock action:depopulate` — `reason`, `headCount` (`livestock.ts:17`; `depopulationPlan` at `livestock-reportable.ts:182+`).
- `husbandry_task task=dispose` — `herdId`, `disposalMethod` (`animal-care.ts:247-289`, `care.ts:111-115`).
- `manage_livestock action:report_disease`, `action:standstill_status`, `action:treat`.
- `manage_predation action:dispose` (`tools/registry/predation.ts`) uses `chooseDisposalMethod`.

## Registration / availability predicate

`manage_livestock` gated on herd existence; `husbandry_task` gated on herd; `manage_predation` requires a registered predation seam (`predation.ts#registerPredation`); all M/A/E.

## Handler

Death bookkeeping appends a movement of kind death with `daysSinceDeath`; `depopulate` computes indemnity at `DEPOPULATION_INDEMNITY_RATE = 0.5` and removes head/value via `removeHeadAndValue` (`livestock-value.ts`); `recordDisposalCareTask` stamps the disposal; `livestockSaleGate` refuses any sale whose herd is quarantined, in withdrawal, under standstill, or lacks a certificate.

## Engine mutation

`herd.head`, `herd.valueCents`, `herd.disease`, `herd.treatments`, `herd.movements`, care disposal stamps, `state.ledger` indemnity/cost postings, `finance.cashCents`.

## Scheduler / Night caller

`advanceHerdForTick` death/mortality at Night (`livestock-tick.ts:609-611,1174-1189`); `advanceHerdDisease` Night only (`:751-764`); `disposalCompoundCharge` nightly (`livestock-husbandry.ts`, `labor-system.ts#runNightDomainPasses`); dispatch rollback in `runner/dispatcher.ts#invokeBatch`.

## Persisted state + invariants

`invariants.ts:854+` non-negative safe-integer sweep; `:807-812` unique ids; `invariants-livestock.ts:123-168` bounded movement records; `observe-views.ts:1942-1982` publishes withdrawal/standstill/disease.

## Observation / alert

`observe-alerts.ts:1103-1109` disease/critical-health alert, `:1280` withdrawal, `:1317` standstill; `standstill_status` action; disposal-due notices via care ledger and `waste-system.ts#deadStockDeadlineHours`.

## Ledger / NAV settlement

Disposal cost and depopulation indemnity post balanced ledger entries (`animal-care.ts:1003-1040`, `livestock-reportable.ts:182+`); head loss reduces herd NAV through `livestockNavValueCents` delta (`scoring.ts:387-394`); no receivable is posted by a rejected sale.

## Exact source symbols

`livestock-tick.ts#advanceHerdForTick:536` (`:609-611,1174-1189`); `livestock.ts#mortalityCheck:158`; `livestock-sale-gate.ts#livestockSaleGate:236`; `livestock-reportable.ts#depopulationPlan:182`; `livestock-value.ts#removeHeadAndValue`; `care.ts#recordDisposalCareTask:500`; `animal-care.ts:1003-1040`; `livestock-husbandry.ts#disposalCompoundCharge`; `dispatcher.ts#invokeBatch`.

## Gaps

- **SW-02 (High)** — caller standstill length can end an ASF/PRRS failure early; 3-mile radius unwired.
- **SW-03 (High)** — no lifespan/age-based cull for a 900-day sow.
