# Gate 6 — Observable and actionable

**Verdict: pass with the species-chore gap (source-verified).**

| Cause | Surface | Enabling tool | Source |
|---|---|---|---|
| Feed/water neglect | `get_herd_status` → `careStatus.reasons/neglected/healthPenaltyPerDay` | `manage_livestock action=feed` | `care.ts#careStatus` |
| Ration gap / bunk | ration notices and `RATION_INCOMPLETE` | `manage_livestock action=feed` | `livestock-husbandry.ts#herdDiscipline` |
| Hunger / thirst | `HERD_HUNGER_THIRST` with hungry/thirsty heads | feed/water | `livestock.ts`:600-605 |
| Pen cleaning due | **no swine alert**: `penCleaningDueDays` returns null for non-feedlot | n/a | `care.ts#penCleaningDueDays` |
| Disease | `DISEASE_OUTBREAK`, `HERD_PREVALENCE`, quarantine gate code | treat / standstill status | `livestock-disease.ts`; `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Clinical sickness | `CLINICAL_SICK` code and reason | `manage_livestock action:treat` | `livestock-health.ts#CLINICAL_SICK_CODE` |
| Withdrawal | herd-detail `withdrawal`, sale receipt countdown | treat / wait | `observe-views.ts#herdWithdrawalClocks` |
| Cold-wet / creep | discipline notices on the Night tick | warm creep, bedding | `livestock-husbandry.ts#herdDiscipline` |
| Ammonia | discipline notice above 25 ppm | muck out / ventilation | `livestock-husbandry.ts#ammoniaPpmForHerd` |
| Manure / compliance | MMP deadline notices, violations, winter-ban warnings | file MMP, spread legally | `compliance.ts#sweepMmpDeadlines`; `grazing.ts#penManureZoneSpread` |
| Predation/dead stock | predation alerts, `DEAD_STOCK_OVERDUE` | `manage_predation action=dispose` | `predation.ts#predationAlerts` |
| Sale gate | stable code + `enablingTool` | `livestockSaleEnablingTool` | `livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Species chores | **none for swine**: no detail kind, no alerts | `husbandry_task task=dispose` alternative | `species-husbandry.ts#speciesChoreAlerts` |

The gap: the advertised universal `mortality_pickup` chore is rejected for swine and swine produces no species-chore alerts (see F-SW-01). Evidence class: source-verified; no runtime probe.
