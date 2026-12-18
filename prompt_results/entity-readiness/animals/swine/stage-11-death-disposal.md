# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Dead stock must never become cash or inventory. Mortality removes the animal
from the herd, disposal (rendering, burial, composting) is a real work path with a
cost, and the invariants/ledger reject a receivable for a dead or quarantined
animal. A failed biosecurity response, an overdue ASF trace-back or an ignored
DON refusal must leave a durable, observable failure state, not a silent
recovery. A sale attempted after death must roll back.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `husbandry_task task=dispose` | animal-care 90 | care handler | care record, disposal stamp | Night disposal clock | `CareTaskRecord` bounded | `DISPOSAL_DUE` preview | 2,500-cent loss cost | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | source-verified |
| Exposed | `manage_predation action=dispose/choose_disposal` for predator kills | `src/farmbench/tools/registry/predation.ts#predationToolEntries` | predation handlers | disposal method, care stamp | Night | event cap 24 | predation alerts | rendering/compost/burial differences | `src/farmbench/engine/predation.ts#chooseDisposalMethod` | source-verified |
| Reachable | Night mortality settles head, value and mortality debt once through `settleMortality` | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | Night tick | head loss, value write-down | `advanceHerdForTick` | head/value non-negative | HERD_ATTRITION | write-off entries | same | source-verified |
| Executed | death movements are appended so the disposal clock sees every carcass | `appendHerdMovement` in the tick | Night | movement rows | Night | movement cap 256, earliest purchase retained | n/a | none | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Executed | a paid disposal pairs one disposal ordinal to one death ordinal; several deaths need several disposals | `src/farmbench/engine/care.ts#pairedDisposalClear` | care handler | clears pairs | Night | none | n/a | disposal cost | same | source-verified |
| Executed | undisposed dead stock compounds nightly toward the cap with an outbreak probability | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` | Night finance close | fine, outbreak pressure | Night | single-writer settlement keys, bounded 512 | `DISPOSAL_DUE` preview | fine / payable | same | source-verified |
| Effective | dead individual ids are refused for sale with `DEADSTOCK_NOT_SALEABLE`; scoped dead ids are rejected before cash | `saleGateForHerd`, `liveHeadSaleGateBlock` | sale handlers | none | none | animal status `dead` | coded refusal + disposal enabling tool | none | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Effective | a quarantined herd cannot sell; a dead herd's value is written off, not receivabled | gate + write-off | sale/Night | write-off | Night | ledger balances | QUARANTINE_BLOCK | no receivable for dead stock | `src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries` | source-verified |
| Effective | a vet visit clears a reportable standstill early; an ASF lock then silently disappears | `callVetLivestock` | tool | removes disease | none | none | `clearedDisease` echo | fee | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | source-verified |
| Effective | an ASF/PRRS standstill expires by timer after 30 Nights with no trace-back completion requirement | `advanceHerdDisease` | Night | removes disease at zero | Night | none | none | none | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Effective | DON/mouldy lot refusal is priced into health/mortality and leaves a named notice; no persisted "ignored" failure flag | `feedHazardHealthFactor` block | Night | health, mortality | Night | active lot id | `NOTICE-FEEDHAZARD-*` | none | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` | source-verified |
| Observable | `herd status` publishes disease, deadstock/withdrawal, care neglect and disposal preview | `observe-alerts.ts`, `get_herd_status` | read paths | none | none | persisted | alerts | none | `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Settled | `assertLivestock` validates reserves/health/sow bound; ledger stays balanced after death and disposal | invariant hub | Night | none | Night | invariants | n/a | balanced | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Repeatable | a second death/disposal cycle reuses the bounded keys and the cap; no double posting on a Night re-run | once-key guards | Night | idempotent | Night | `disposalCompoundedMovementIds` | n/a | once | `src/farmbench/engine/livestock-husbandry.ts#MAX_DISPOSAL_SETTLEMENT_KEYS` | source-verified |

## Trace

1. A Night mortality event reduces head through `settleMortality`; the herd
   value is written down proportionally and a death movement is recorded.
2. The dead individual rows (detail mode) keep status `dead`; any sale scoped to
   them returns `DEADSTOCK_NOT_SALEABLE` before cash.
3. The disposal clock reads death movements not paired with a later `dispose`
   care record. Past the severity-based deadline it compounds a fine (capped)
   with an outbreak probability.
4. `husbandry_task task=dispose` pays 2,500 cents and records the care task,
   clearing one carcass per record.
5. A reportable disease order is a timer: 30 Nights, then `advanceHerdDisease`
   removes it. A vet script plus vet visit removes it sooner (SW-05).

## Findings

- **SW-05** (High): the reportable standstill can be cleared by a paid vet path
  before its 30 days, so disease failure is not durable.
- **SW-12** (Medium): reportable disease can be self-declared and has no natural
  introduction, so the failure state is not outbreak-derived.
- Deadstock sale refusal and disposal compounding are closed and
  source-verified.

## Stage verdict rationale

Death bookkeeping, deadstock refusal, disposal cost, compounding and invariants
are real. The "durable failure state" for a reportable disease is not: it is a
timer that a vet visit can end. Partial.
