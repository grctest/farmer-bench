# Stage 5 — Health and biosecurity (best and worst)

**Stage verdict:** Partially functional. Treatment persistence, withdrawal gating, disease progression, welfare and vet settlement are live; the HPAI control-zone radius is an unwired constant and HPAI cannot arise from the natural disease roll.

## What the stage must do

Clean brooder, fresh bedding, prompt vet care, full withdrawal; ignored illness/stale bedding/biosecurity breach are the bad cases. `recordTreatment` persists care and `withdrawalTicksRemaining` blocks a meat-chicken sale; `advanceHerdDisease` progresses disease; `herdWelfare` reflects condition/health; HPAI triggers depopulation, a 6.2-mile control zone and a once-only indemnity; a depopulated batch cannot gain or sell; `callVetLivestock` is reachable and settles its fee through the ledger.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Treatment records + withdrawal gate | `livestock-health.ts:33-61,64-80,90-134`; `livestock-sale-gate.ts:292-310` | source-verified |
| Disease progression Night + quarantine | `livestock-disease.ts:133-207,128-130`; `livestock-tick.ts:751-777` | source-verified |
| Natural pathogen set excludes HPAI | `livestock-disease.ts:13-18` | source-verified |
| `herdWelfare` from health/space/bedding/care | `livestock-welfare.ts:88-205` | source-verified |
| `callVetLivestock` reachable + ledger fee | `registry-livestock-husbandry.ts:835-893`, action table `:1506` | source-verified |
| HPAI in reportable set; depop + indemnity live | `livestock-reportable.ts:17-31,182-231`; `registry-livestock-followups.ts:453-529` | source-verified |
| 6.2-mile control zone constant, no caller | `calibrated-livestock.ts:392-396`; grep shows only `asfSwine.traceBackLockDays` consumed (`livestock-reportable.ts:80`) | source-verified (gap) |
| HPAI can be caller-declared without outbreak | `registry-livestock-followups.ts:366-434` (`fromLiveOutbreak` only labels response) | source-verified |
| Runtime withdrawal-blocked sale | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `manage_livestock action:treat` (keys `product`, `doseMlPerHead`, `route`, `withdrawalTicks`) — `livestock.ts:17`; fallback keys `withdrawal_ticks`→`withdrawalTicks` (`registry-types.ts:232`), `dose_ml_per_head`→`doseMlPerHead` (`:240`). `manage_livestock action:call_vet`, `report_disease`, `standstill_status`, `depopulate` — same tool/table (`registry-livestock-husbandry.ts:1506`; `registry-livestock-followups.ts:1311-1313`). `get_herd_health_status`/`run_herd_diagnostic`/`schedule_health_programme` (`tool-catalog.md:41`; `registry/herd-health.ts`). Schemas generated with `pathogen`, `standstillDays`, `severity`, `reason`, `head`/`headCount`.

**Registration / availability predicate.** All behind `manage_livestock` (one entry, `available: state.livestock.length > 0`). Follow-up action table dispatches aliases `reportable_disease`, `disease_order` to the same handler (`followups.ts:1311-1313`) — no duplicate registry entry.

**Handler.** `recordTreatment` (`livestock-health.ts:33`); `assessTreatmentPrecision` (`livestock-husbandry.ts:874-1024`) gates species/route/dose and computes withdrawal (broiler `antibiotic` rule at `:808-822`); `callVetLivestock` (`:835-893`); `reportDiseaseFollowup` (`followups.ts:366`); `depopulateFollowup` (`:453`).

**Engine mutation.** Treatment rows on `herd.treatments`; disease `{pathogen, severity, daysRemaining, quarantined}` on `herd.disease` (`livestock-disease.ts:200-206`); vet visit clears disease and raises health (`:869-873`); depop removes head/value (`followups.ts:471-481`). `advanceHerdDisease` decrements days and severity at Night (`livestock-tick.ts:751-777`).

**Scheduler / Night caller.** Disease advances only on Night inside `advanceHerdForTick` (`livestock-tick.ts:751-764`); `runNightDomainPasses` runs predation/species chores (`labor-system.ts:600,605`). No Night HPAI roll — only natural pathogens (BR-09).

**Persisted state + invariants.** `herd.treatments`, `herd.disease`, `herd.vaccinations`, `herd.care`, `herd.healthPct` — bounded by `assertLivestock` (`invariants-livestock.ts:262-279`); `herd.movements ≤ 256` (`:123-165`); poultry seam by `assertPoultryState` (`:228-260`).

**Observation / alert.** `herdDecisionProjection.withdrawal` (`observe-alerts.ts:1473-1476`); withdrawal/standstill alerts (`:1275-1278,1309-1315`); `poultryAlerts` hatch/housing (stage 6); `get_herd_status` publishes care ages/neglect (`lat.md/livestock.md:11`).

**Ledger / NAV settlement.** Vet fee posts `{veterinary debit, cash credit}` 8000¢ (`registry-livestock-husbandry.ts:860-868`); depopulation posts `{cash debit, gov_payments credit}` indemnity = 50% of value removed (`followups.ts:482-501`; `livestock-reportable.ts:50,227`). Health loss lowers NAV via `livestockNavValueCents` health factor (`zone-observability.ts:324-333`). No daily cash from a live batch.

**Exact source symbols.** `recordTreatment` `livestock-health.ts:33`; `withdrawalTicksRemaining` `:64`; `checkLivestockSaleAllowed` `:90`; `advanceHerdDisease` `livestock-disease.ts:133`; `herdQuarantined` `:128`; `herdWelfare` `livestock-welfare.ts:88`; `callVetLivestock` `registry-livestock-husbandry.ts:835`; `depopulationPlan` `livestock-reportable.ts:182`; `CALIBRATED_DISEASE_RESPONSE` `calibrated-livestock.ts:383`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed:** pass — all helpers have live callers and action-table aliases.
- **Effective:** partial — withdrawal/quarantine/health are real; control zone unwired and HPAI not naturally rollable (BR-09).
- **Observable/recoverable:** pass — withdrawal ticks, standstill, disease notices; vet path clears disease.
- **Settled/durable:** pass — balanced postings, invariants survive tick.
- **Repeatable/economical:** pass (source) — indemnity paid once per removed value; no runtime proof.

## Findings touching this stage

BR-09 (Medium), BR-08 (chore claim pressure). See `findings-and-fixes.md`.
