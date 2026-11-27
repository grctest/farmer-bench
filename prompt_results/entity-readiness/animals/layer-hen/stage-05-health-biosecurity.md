# Stage 5 — Health and biosecurity, best and worst

**Stage verdict: Partially functional.** Treatments, withdrawal gating, disease progression, quarantine, welfare and a paid vet call are live and enforceable. The defining HPAI case is only partly implemented: manual `report_disease high_path_ai` + `depopulate` pays a state-derived 50% indemnity and removes the herd, but the published 6.2-mile control zone, `depopulate` flag and `indemnityApplies` flag have **no live consumer**, HPAI is not a natural disease draw, and the standstill length is caller-controlled. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `recordTreatment` persists a bounded treatment with label withdrawal | source-verified | `livestock-health.ts:33-61`; handler `registry-livestock-husbandry.ts:1061-1067` | pass |
| Withdrawal cannot be shortened below label minimum | source-verified | `registry-livestock-husbandry.ts:1009-1033` (`WITHDRAWAL_TOO_SHORT`) | pass |
| `withdrawalTicksRemaining` blocks egg / spent-hen sale | source-verified | `livestock-health.ts:64-72, 90-134`; `livestock-sale-gate.ts:292-310`; applied at `registry-livestock-sales.ts:442-452` | pass |
| `advanceHerdDisease` progresses disease and quarantines | source-verified | `livestock-disease.ts:133-207`; called `livestock-tick.ts:751-764` | pass |
| `herdWelfare` reflects condition/health/bedding | source-verified | `livestock-welfare.ts:87-280`; priced at `registry-livestock-sales.ts:616-628` | pass |
| `callVetLivestock` reachable, fee posted to ledger | source-verified | `registry-livestock-husbandry.ts:835-893`, action table `:1506+` | pass |
| HPAI triggers depopulation, 6.2-mile zone, indemnity from source truth | source-verified | `calibrated-livestock.ts:392-396` (constants only); `livestock-reportable.ts:17-28, 101-132, 182-231`; consumers of `poultryHpai`: unit test only | **partial (LH-04)** |
| Depopulated herd cannot keep laying or be sold | source-verified | `registry-livestock-followups.ts:471-481` (herd spliced when head 0); sale gate `livestock-sale-gate.ts:281-290` | pass |
| Indemnity paid once, caller rate ignored | source-verified | `livestock-reportable.ts:219-229`; `registry-livestock-followups.ts:482-541` | pass |
| Standstill length cannot be caller-forged | source-verified | `livestock-reportable.ts:114-117`; `registry-livestock-followups.ts:375-379` | **fail (LH-12)** |

## Public tool / action and exact schema

- `manage_livestock action:treat` — `herdId`, `product`, `withdrawalTicks`, `doseMlPerHead`, `doseMgPerKg`, `route`, `durationDays`, `animalIds[]`, `vetScriptId`, `moldRisk` (`tools/livestock/livestock.ts:17`; fallback keys `input-schema-fallbacks.ts:328-330`).
- `manage_livestock action:call_vet` — `herdId`; handler `callVetLivestock` (`registry-livestock-husbandry.ts:835`, action table at `:1506`).
- `manage_livestock action:report_disease|reportable_disease|disease_order` — `pathogen`, `standstillDays`, `severity` (`registry-livestock-followups.ts:366-379, 1311-1313`).
- `manage_livestock action:depopulate|depopulation|depopulation_order` — `reason`, optional `head`/`headCount`, ignored `indemnityRate` (`:452-463, 1316-1318`, `registry-types.ts:231`).
- `husbandry_task task=vaccinate` — `pathogen`, cost 5,000¢ (`animal-care.ts:294-299`, `care.ts:71-76`).
- `get_herd_status`, `get_welfare_report`, `get_herd_health_status` — read-only.

## Registration / availability predicate

All are actions on `manage_livestock`, available when `state.livestock.length > 0`, phase M/A/E, domain livestock (`tools/livestock/livestock.ts:8-21`). The action enum advertises them (`registry-livestock.ts:1704-1725`) and routing falls through `LIVESTOCK_ACTION_HANDLERS` to followups → husbandry → depth (`:200-214`). `get_herd_health_status` is in `LIVESTOCK_ONLY_TOOLS` and gated on the livestock domain (`registry.ts:485-517`).

## Handler

`manageLivestock` → `manageLivestockHusbandry` for treat/call_vet (`registry-livestock-husbandry.ts:68`), → `manageLivestockFollowups` for report_disease/depopulate (`registry-livestock-followups.ts:74`). `reportDiseaseFollowup` calls `orderStandstill` with **caller-supplied** `standstillDays` and `severity` and writes a `STANDSTILL_ORDER` notice plus chain-audit record (`:375-420`). `depopulateFollowup` calls `depopulationPlan` and posts the indemnity once (`:453-545`).

## Engine mutation

`herd.treatments[]` with withdrawal ticks (`registry-livestock-husbandry.ts:1061` onward); for individual scope, `withdrawalUntilDay/YearIndex` on animals (`:1095-1104`). `herd.disease = { pathogen, severity, daysRemaining, quarantined: true }` on natural infection (`livestock-disease.ts:200-206`) or standstill (`livestock-reportable.ts:119-126`). Vet clears disease and adds +10 health (`registry-livestock-husbandry.ts:871-873`). Depopulation removes head and value and splices the herd at zero (`:471-481`).

## Scheduler / Night caller

`advanceHerdDisease` runs at Night inside `advanceHerdForTick` (`livestock-tick.ts:751-787`), with density, ranging and predation-introduction multipliers. Disease days remaining decay nightly (`livestock-disease.ts:150-168`). Vet/treatment/depopulate are synchronous tool mutations; no scheduler work order binds them (consistent with `lat.md/scheduler.md`: livestock chores mutate directly).

## Persisted state + invariants

`herd.treatments`, `herd.vaccinations`, `herd.disease`, `herd.healthPct`, `herd.predation`, individual withdrawal stamps. `assertStateInvariants` validates veterinary/treatment seams (`invariants.ts:73-75, 116-118`; `invariants-extra.ts`), poultry and predation seams (`invariants-livestock.ts:180-260`). No invariant checks a control-zone geometry because none is stored.

## Observation / alert

`herdCare` publishes `withdrawalTicks`, `disease {pathogen, severity, quarantined}`, `due: ['vet', ...]` (`observe-views.ts:1942-1982`); `herdHealthAlerts` and `speciesChoreAlerts` feed `buildObservation` (`:2137, 2143`); sale-gate rejections return `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK` with `enablingTool` and `daysRemaining` (`livestock-sale-gate.ts:271-310`, `registry-livestock.ts:1383-1402`).

## Ledger / NAV settlement

Vet: debit `veterinary` / credit `cash` 8,000¢ (`registry-livestock-husbandry.ts:860-868`). Molt: 2,500¢ (stage 4). Depopulation indemnity: debit `cash` / credit `gov_payments` for `round(herd.valueCents_removed × 0.5)` (`livestock-reportable.ts:227`, `registry-livestock-followups.ts:482-500`), with caller `indemnityRate` reported as ignored (`:539-541`). Quarantine/withdrawal block all product outlets through `livestockProductGateBlock` (`registry-livestock-sales.ts:214-255, 442-452`) and `send_to_processing` (`markets.ts:995-1023`). NAV loses the herd's `valueCents` on depopulation (`scoring.ts:469-473`).

## Exact source symbols

`livestock-health.ts#recordTreatment:33`, `#withdrawalTicksRemaining:64`, `#checkLivestockSaleAllowed:90`; `livestock-disease.ts#HERD_PATHOGENS:13`, `#advanceHerdDisease:133`; `livestock-welfare.ts#herdWelfare:88`; `livestock-reportable.ts#REPORTABLE_PATHOGENS:17`, `#orderStandstill:101`, `#depopulationPlan:182`; `calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE:383`; `registry-livestock-husbandry.ts#callVetLivestock:835`, `#treatLivestock` handler `:1061`; `registry-livestock-followups.ts#reportDiseaseFollowup:366`, `#depopulateFollowup:453`; `livestock-sale-gate.ts#livestockSaleGate:236`.

## Gaps

- **LH-04 (High)** — `poultryHpai.{depopulate, controlZoneMiles: 6.2, indemnityApplies}` is read only by `tests/unit/engine/calibrated-livestock.test.ts:151`. No control-zone state, no automatic depopulation on natural HPAI (HPAI is not in `HERD_PATHOGENS`), no zone-based sale block. Manual `report_disease` + `depopulate` does work and pays once from `herd.valueCents`.
- **LH-12 (Medium)** — `orderStandstill` accepts `Math.max(1, floor(input.standstillDays ?? 30))`; the handler passes the caller's `standstillDays` directly, so a 1-day HPAI standstill is legal. Severity likewise caller-set (clamped 0.1–1).
