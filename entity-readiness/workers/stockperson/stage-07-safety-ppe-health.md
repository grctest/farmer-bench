# Stage 7 — Safety, PPE and health

**Verdict:** Partially functional. Worker injury, availability gating and PPE are real; PPE/biosecurity consequences are priced, but there is no vet/vaccinate credential path and the night-work exposure that `night_check`/`lambing_watch` record is owner-scoped rather than a worker attribute.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `buy_ppe`, `manage_workforce(action='certify')`, `assign_task`, `manage_livestock_husbandry` registered | `registry/compliance.ts`; `registry/workforce.ts:149`; `registry/labor.ts:728` | source-verified |
| Reachable | Pass | Injury roll Night-only; `workerAvailable` gates injured/exhausted hands; PPE reduces hazard | `labor-system.ts:777-812`; `labor.ts:191-198`; `labour-compliance.ts#ppeHazardFactor` | source-verified |
| Executed | Pass | `rollInjury` uses seeded ergonomic/safety rates and fatigue; `routineProcedureQualified` gates dehorn/castrate on stockperson cert/specialty | `labor-system.ts:110-167`; `routine-husbandry.ts:116-132,184-189` | source-verified |
| Effective | Partial | Injury blocks binding, comp claim posts; no vet/vaccinate cert; deadstock/biosecurity consequences exist but are not specialty-bound | `delegation.ts:472`; `labor-system.ts:921-963`; SP-08, SP-12 | source-verified |
| Observable + recoverable | Pass | `WORKER_INJURY`, `WORKER_COMP_CLAIM`, biohazard notices; injured worker unavailable until recovery | `labor-system.ts:792-812,727-733` | source-verified |
| Settled + durable | Pass | Comp claim posts to `insurance`/`cash` once per injury; injury `daysRemaining` persists | `labor-system.ts:927-963`; `labor.ts:34` | source-verified |
| Repeatable + economical | Partial | Recovery deterministic; no runtime season | `labor.ts#WorkerInjuryState:4`; SP-11 | source-verified |

## Full trace

**Public tool / action + exact schema.** `buy_ppe`, `get_labour_compliance_status` (`lat.md/compliance-trade.md:53`); `manage_workforce(action='certify')` (`registry/workforce.ts:149`); `assign_task(kind='night_check'|'lambing_watch')` (`registry/labor.ts:736`); `manage_livestock_husbandry` for dehorn/castrate/hoof_trim (`tools/livestock/registry-livestock-husbandry.ts:1511-1515`).

**Registration / availability predicate.** As stages 1/4/5. `manage_livestock_husbandry` requires a herd (livestock domain availability in the livestock registry).

**Handler.** `assign_task` records night exposure when `kind` is `night_check`/`lambing_watch` (`registry/labor.ts:945-959`); routine procedures dispatch through `routineProcedureHusbandry` (`registry-livestock-husbandry.ts:1309-1343`) which derives skill with `routineOperatorSkill` (`:717-721,1334`) and passes `operatorId` to the engine gate.

**Engine mutation.** `rollInjury` (`labor-system.ts:110`): skips injured workers and `<6h`; `isSafetyCertified`, `ppeStatus().factor`, `ergonomicInjuryRate`, `safetyIncidentRate` and heat factor drive seeded draws (`:120-166`). `workerAvailable` (`labor.ts:191`) requires employed, no injury, fatigue<90, requested hours <= 1.5*shift. `routineProcedureQualified` (`routine-husbandry.ts:116`) returns true for owner, for a worker with `ROUTINE_SAFETY_CERTIFICATION`, or for `seam.specialty === 'stockperson'` (`:129-131`); dehorn/castrate return `OPERATOR_NOT_QUALIFIED` otherwise (`workforce.ts:184-189`). `applyRoutineProcedure` posts cost, rolls complications and can record a withdrawal-bearing treatment (`:195-223`). `disposalCompoundCharge` (`livestock-husbandry.ts:1240`) is called in the nightly finance lifecycle pass (`finance/lifecycle-night.ts#disposalCompoundingNight`); `herdQuarantined` (`livestock-disease.ts:128`) gates sales via `livestock-sale-gate.ts:281`; `checkLivestockSaleAllowed` (`livestock-health.ts:90`) enforces withdrawal across sale outlets.

**Scheduler/Night caller.** Injury and comp claims are Night-only in `createLaborSystem` (`labor-system.ts:727-812,920-967`). `blockedCapabilitiesFor` maps owner exposure `night_work` → owner capability `night_work` (`:212-230`), which the dispatcher blocks via `OWNER_CAPABILITY_TOOLS` (`dispatcher.ts:1037-1071`). No hired-worker night-work seam exists (SP-11).

**Persisted state + invariants.** `WorkerInjuryState` on `WorkerState` (`labor.ts:4-8,34`); `ppeStatus` seam in labour compliance; `assertStateInvariants` (`state/invariants.ts:89`) and `assertOwnerWorkState` (`invariants-extra.ts`) validate exposure/injury seams.

**Observation / alert.** Injury/comp notices as above; `get_worker_exposure` (`registry/labor.ts:1550`) and owner status view expose blocked capabilities; `get_herd_status` publishes quarantine/withdrawal eligibility (`registry/foundation.ts:246`).

**Ledger / NAV settlement.** Comp claims `workersCompClaimCents` + `workersCompFarmCostCents` post to `insurance` debit / `cash` credit (`labor-system.ts:921-963`); PPE purchases and vet fees post through their handlers; herd health/condition changes reach NAV via `livestockNavValueCents` (`zone-observability.ts:304`).

**Exact source symbols.** `labor-system.ts#rollInjury:110`, `#blockedCapabilitiesFor:212`, `#createLaborSystem:623`; `labor.ts#workerAvailable:191`, `#WorkerInjuryState:4`; `routine-husbandry.ts#ROUTINE_SAFETY_CERTIFICATION:100`, `#routineProcedureQualified:116`, `#applyRoutineProcedure:164`; `workforce.ts#attemptCertification:529`, `#CERT_EXAM_IDS:642`; `livestock-husbandry.ts#disposalCompoundCharge:1240`, `#drenchEfficacy:717`; `livestock-disease.ts#herdQuarantined:128`, `#vaccinateHerd:210`; `livestock-health.ts#checkLivestockSaleAllowed:90`; `livestock-sale-gate.ts:281`; `scheduler/index.ts#operatorQualifiedForOperation:239`.

**Evidence class.** **source-verified**; no runtime probe of injury frequency or biosecurity breach outcome.

## Findings

`SP-08` (Medium): no vet/vaccinate cert; `SP-11` (Low): `night_work` exposure owner-scoped; `SP-12` (High): core stock-health tools not worker-bound. See [findings-and-fixes.md](findings-and-fixes.md).
