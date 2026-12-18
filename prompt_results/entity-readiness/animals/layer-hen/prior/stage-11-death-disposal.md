# Stage 11 - Death, disposal and disease failure

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Mortality is 0.0002/day, but HPAI, predation and disease can end the flock.
Normal mortality must remove birds from the herd and saleable inventory; a
depopulation under HPAI must remove the whole herd, apply the 6.2-mile control
zone and pay indemnity once; no bird from a control zone may be sold;
`assertStateInvariants` must prevent a dead or depopulated hen from remaining in
inventory or being sold twice; the failure must be observable with a specific,
non-destructive rejection code.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | No direct death tool. Read/mutate surface: `manage_livestock action=standstill_status`, `action=depopulate`, `action=movement`, `action=sell`, `manage_feed_safety action=dispose`, `process_livestock`, `cull_livestock`. |
| Registration / availability | Herd-scoped actions on the live `manage_livestock`. |
| Handler | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#livestockWriteOffEntries`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (552); `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`. |
| Engine mutation | Night `settleMortality` computes integer head loss plus a carry debt, writes `tickMortalityDebt`; `updateLivestock` removes head and health; `settleHerdBookValue` writes down value proportionally; death movements are appended. `depopulationPlan` removes head/value, writes off book value and posts the indemnity. |
| Scheduler / Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `advanceHerdForTick` (Night) -> `settleMortality`; `finance-system.ts` -> `disposalCompoundingNight`; `labor-system.ts` -> `advanceDelegationNight` and incident passes. |
| Persisted state / invariants | `herd.head`, `valueCents`, `tickMortalityDebt`, `movements[]` (death rows + animal ids), `individuals[].status/healthStatus`, `herd.disease`, `deadStock` handling; `assertStateInvariants` -> `assertLivestock`, `assertPoultryState`, `assertLedger`, `assertNonNegative`. `saleGateForHerd` refuses dead/inactive ids. |
| Observation | `HERD_INFECTION`, `HERD_PREVALENCE`, `STANDSTILL_ORDER`, `DEPOPULATION_ORDER`, `DEADSTOCK_NOT_SALEABLE`, `HERD_ATTRITION`, disposal compounding notices. |
| Ledger / NAV | Mortality write-off `losses`/`livestock`; depopulation write-off plus `cash`/`gov_payments` indemnity; disposal `losses`/`cash`; dead herd value leaves the NAV livestock bucket. |
| Exact source symbols | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock.ts#settleHerdBookValue`, `#updateLivestock`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#livestockWriteOffEntries`; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `#insideControlZone`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `#isDeadAnimal`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `#assertPoultryState`. |
| Evidence class | source-verified. |

## Verified mechanics

- Normal mortality is real for a 60-head flock through the mortality debt
  (`head * rate - headLost` accumulates; while the debt >= 1 a bird is removed),
  rather than rounding to zero every tick.
- Dead individuals persist as `status: 'dead'` until disposal; every sale outlet
  refuses them (`DEADSTOCK_NOT_SALEABLE`), and a paid disposal retires the rows.
- Depopulation is explicit (`head` or `all: true`), refuses a missing count, and
  computes indemnity from the removed herd value.

## Defects

- The 6.2-mile control zone is not durable. It is stored only on
  `herd.disease.controlZoneMiles`; `depopulateFollowup` splices the herd when
  head reaches zero, and `livestockSaleGate`'s `activeZone` search only reads
  live herds. The zone therefore ends at depopulation, and egg lots from the
  infected flock have no live-herd gate after removal (**LH-03**).
- HPAI can be declared on any existing disease record (**LH-05**), and indemnity
  is paid for any notifiable standstill with no HPAI gating (**LH-06**).
- The natural HPAI draw does not itself trigger depopulation or a zone; those
  need the agent to report.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | the relevant actions are on live tools. |
| Reachable | pass | mortality occurs from the first Night; depopulation after a reportable standstill. |
| Executed | pass (source) | head/value removal and postings are live. |
| Effective | partial | mortality and write-off are real; the control zone does not survive the event it belongs to. |
| Observable / recoverable | pass | specific codes and enabling tools. |
| Settled / durable | partial | balanced postings, but zone state is not durable (LH-03). |
| Repeatable / economical | partial | indemnity at 50% of book value can exceed salvage. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-03 (High)**, **LH-05 (Medium)**, **LH-06 (Medium)**.

## Runtime status

Not re-probed.
