# Stage 11 — Death, disposal and disease failure

**Stage verdict: Partially functional.** Normal mortality removes head and appends death movements; HPAI can be manually reported and depopulated with a one-time state-derived indemnity; the common sale gate blocks quarantined/withdrawal stock and rejects deadstock with a specific code. The missing 6.2-mile control zone and automatic HPAI response (LH-04) and caller-controlled standstill length (LH-12) carry over from stage 5. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Mortality 0.0002/day base rate | source-verified | `livestock-reserves.ts#dailyMortality:194-212`; `calibrated-livestock.ts:71` | pass |
| Normal mortality removes birds from herd and saleable inventory | source-verified | `livestock.ts:254-260, 509-515`; `livestock-tick.ts:1174-1187` (death movement); `registry-livestock.ts:1546-1567` deadstock sale rejection | pass |
| HPAI depopulation removes entire herd, zone, indemnity once | source-verified | `registry-livestock-followups.ts#depopulateFollowup:453-545`; `livestock-reportable.ts:182-231`; zone constant `calibrated-livestock.ts:392-396` has no live consumer | **partial (LH-04)** |
| No bird from a control zone can be sold | source-verified | only quarantine/standstill gates `livestock-sale-gate.ts:266-290`; no zone state | **fail (LH-04)** |
| `assertStateInvariants` prevents double sale / dead hen in inventory | source-verified | `invariants.ts:89-118`; `invariants-livestock.ts:262-279`; sale gate `liveHeadSaleGateBlock` `registry-livestock.ts:1365-1431`; deadstock code `:104, 1556-1565` | pass for scoped dead individuals and zero-head removal; no cross-cutting "sold twice" ledger beyond head reduction |
| Failure observable with specific non-destructive rejection | source-verified | `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `DEADSTOCK_NOT_SALEABLE`, `HOUSING_FULL`, `INSUFFICIENT_FUNDS` in `livestock-sale-gate.ts:40-56`, `registry-livestock.ts:104` | pass |

## Public tool / action and exact schema

- `manage_livestock action=report_disease` (`pathogen`, `standstillDays`, `severity`), `action=depopulate` (`reason`, `head|headCount`, ignored `indemnityRate`), `action=standstill_status` (`tools/livestock/livestock.ts:17`, `registry-livestock-followups.ts:1311-1318`).
- `euthanize_livestock`, `rehome_livestock`, `husbandry_task task=dispose`, `manage_predation choose_disposal|barn_hygiene` (`tools/registry/animal-care.ts:950, 1056`; `tools/registry/predation.ts:26`).
- `manage_livestock action:treat` / `call_vet` (stage 5).

## Registration / availability predicate

All are actions on `manage_livestock` (herd-gated) or separate herd-gated tools. `depopulateFollowup` additionally requires `depopulationPlan.allowed`, i.e. an active **reportable** standstill and a non-empty reason (`livestock-reportable.ts:187-212`). `chooseDisposalMethod` is gated on a registered predation seam (`predation.ts:416`).

## Handler

Mortality is settled in `settleMortality` (`livestock-tick-helpers.ts:369-472`) using `dailyMortality`, health/thermal/disease/overstock/deficiency terms and a bounded mortality debt. `reportDiseaseFollowup`/`depopulateFollowup` are in `registry-livestock-followups.ts:366, 453`. `issueMovementCertificate` allows an `unreported:true` HPAI move with a recorded evasion and fine (`livestock-movements.ts:245-282`).

## Engine mutation

Head reduction, `herd.valueCents` write-down, `appendHerdMovement(kind:'death')` at Night (`livestock-tick.ts:1174-1187`), `NOTICE-HERD-ATTRITION` (`livestock.ts:554-592`). Depopulation splices the herd when head reaches zero and posts the indemnity (`registry-livestock-followups.ts:471-514`). Predation kills/injuries post bounded events with death movements (`predation.ts:492+`).

## Scheduler / Night caller

Mortality, attrition notices and death movements are Night-driven (`createLivestockSystem`, `livestock.ts:554-592`, `livestock-tick.ts:1174-1187`). `advancePredationNight` runs at Night (`labor-system.ts:600`). HPAI report/depop are synchronous tool calls.

## Persisted state + invariants

`herd.movements[]` (bounded by `HERD_MOVEMENT_CAP`, `livestock-movements.ts`), `herd.disease`, `herd.treatments`, `herd.individuals[].healthStatus/status`, `herd.head`. `isDeadAnimal` recognises `dead`/`healthStatus:'dead'`/`culled` (`livestock-cohorts.ts:1233-1239`); `saleGateForHerd` blocks dead scoped ids (`livestock-cohorts.ts:1330+`); `assertStateInvariants` validates movement and depth seams (`invariants.ts:116-118`).

## Observation / alert

`NOTICE-HERD-ATTRITION`, `NOTICE-INFECTION`, `NOTICE-STANDSTILL`, `NOTICE-DEPOPULATION`, `NOTICE-EVASION` etc. reach `Observation.notices` and `herdCare.disease` (`observe-views.ts:1969-1977`). Rejections are non-destructive: the gate returns the original state on a block (`livestock-sale-gate.ts:271-322`, `registry-livestock.ts:1379-1405`).

## Ledger / NAV settlement

Indemnity = `round(valueRemovedCents × 0.5)` debited to `cash`, credited to `gov_payments` (`livestock-reportable.ts:227`, `registry-livestock-followups.ts:482-500`); caller `indemnityRate` ignored (`:539-541`). Movement evasion fine = 25,000¢ (`livestock-sale-gate.ts:56`, `postEvasionFine:173`). Head loss reduces `herd.valueCents` and NAV (`scoring.ts:393-394, 469-473`).

## Exact source symbols

`livestock-reserves.ts#dailyMortality:194`; `livestock-tick-helpers.ts#settleMortality:369`; `livestock.ts#createLivestockSystem:332`, attrition `:554`; `livestock-tick.ts#advanceHerdForTick:536`, death movements `:1174`; `livestock-reportable.ts#REPORTABLE_PATHOGENS:17`, `#standstillStatus:144`, `#depopulationPlan:182`, `#DEPOPULATION_INDEMNITY_RATE:50`; `registry-livestock-followups.ts#depopulateFollowup:453`; `registry-livestock.ts#liveHeadSaleGateBlock:1365`; `livestock-sale-gate.ts#livestockSaleGate:236`; `livestock-movements.ts#issueMovementCertificate:226`.

## Gaps

- **LH-04 (High)** — no control-zone state, no zone-based sale block, no automatic HPAI depopulation. A manual report followed by `depopulate` is the only live path.
- **LH-12 (Medium)** — caller-controlled standstill length permits a 1-day HPAI standstill; natural HPAI infection is impossible because `HERD_PATHOGENS` excludes it.
- The "sold twice" invariant is enforced operationally by head removal and the sale gate rather than by a dedicated ledger invariant; once head is zero the herd is spliced from state, so a second live sale returns `UNKNOWN_ID`.
