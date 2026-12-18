# Stage 5 - Health and biosecurity: best and worst

Verdict: **Partially functional.** Treatment records, withdrawal sale blocks, disease
progression, welfare scoring, the vet call and its fee are all live. The defining
catastrophe is not: natural HPAI is a 14-day curable disease with no control zone,
depopulation or indemnity, and only an explicit operator order plus an explicit depopulate
action produce the zone and payment.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 5.1 | `recordTreatment` persists a treatment record | source-verified | `engine/livestock-health.ts`; handler `registry-livestock-husbandry.ts:987-1166` (`treatLivestock`), `recordTreatment` at `1105-1111` | Confirmed |
| 5.2 | Withdrawal math is `max(0, start + withdrawal - currentTick)` | source-verified | `livestock-health.ts#withdrawalTicksRemaining`; sale gate `livestock-cohorts.ts:1875` | Confirmed |
| 5.3 | An active withdrawal blocks egg and spent-hen sales at every outlet | source-verified | `livestock-sale-gate.ts:648-666`; egg lot withdrawal `registry-livestock-sales.ts:777-795`; live head `registry-livestock.ts:2640-2717`; process/cull `animal-care.ts:1038,1283` | Confirmed |
| 5.4 | Egg collection itself is refused during withdrawal | source-verified | Only the species chore refuses (`species-husbandry.ts:366-379` `WITHDRAWAL_BLOCKED`); `manage_livestock action=collect product=eggs` has no withdrawal check (`registry-livestock.ts:1532-1543`) | **Medium finding LH-F3** |
| 5.5 | `advanceHerdDisease` progresses infection and clears it at `daysRemaining <= 0` | source-verified | `livestock-disease.ts:210-271` (decrement 212, clear 256-258) | Confirmed |
| 5.6 | A natural HPAI draw exists under realism_v1 | source-verified | `livestock-disease.ts:30,305-337`; enabled at `livestock-tick.ts:1167` | Confirmed |
| 5.7 | A natural HPAI infection sets the 6.2-mile control zone | source-verified | The natural draw writes only `disease` (`livestock-disease.ts:324-336`); `controlZoneMiles` is written only by `orderStandstill` (`livestock-reportable.ts:230-248`), which is reached only from `manage_livestock action=report_disease` | **High finding LH-F1** |
| 5.8 | Natural HPAI triggers depopulation and indemnity | source-verified | No caller: `depopulationPlan` requires an active reportable standstill (`livestock-reportable.ts:329-347`) and is invoked only by the explicit `depopulate` action (`registry-livestock-followups.ts:552-685`) | **High finding LH-F1** |
| 5.9 | Depopulation pays indemnity from source truth, not a caller label | source-verified | `livestock-reportables.ts:365-373` (`removeHeadAndValue` book value x `DEPOPULATION_INDEMNITY_RATE` 0.5), posted `registry-livestock-followups.ts:596-635`; `indemnityRate` caller arg is echoed as ignored (`679-681`) | Confirmed |
| 5.10 | A depopulated herd cannot keep laying or be sold | source-verified | Head removed; empty herd is spliced from `livestock` (`followups.ts:601-606`); `updateLivestock` has no head to produce | Confirmed |
| 5.11 | A control zone blocks a neighbouring flock's sale | source-verified | `livestock-sale-gate.ts:593-646` reads the index herd's persisted zone; avian herds with unresolvable distance are blocked (`633-646`) | Confirmed while the index herd survives |
| 5.12 | `callVetLivestock` is reachable and settles its fee through the ledger | source-verified | `engine/livestock/call-vet.ts:23-99` (8,000 cents, reputation multiplier, `veterinary`/`cash` entry); dispatched `registry-livestock-husbandry.ts:1597`; requires a vet script (`call-vet.ts:31-37`), issued by `issue_vet_script` (`animal-care.ts:1530-1591`) | Confirmed |
| 5.13 | `herdWelfare` reflects condition and health | source-verified | `engine/livestock-welfare.ts:98-117`; consumed by sale/processing and the observation (`observe-alerts.ts:4200-4216`) | Confirmed |
| 5.14 | Quarantine and material-vector exposure block movement | source-verified | `livestock-sale-gate.ts:541-592`; `quarantine_herd` tool `livestock.ts:152-165`; `registry-livestock-sales.ts:1688-1730` | Confirmed |
| 5.15 | A treated flock cannot ship a premium egg during an active withdrawal | source-verified | Sale gate + shell/housing stage at `registry-livestock-sales.ts:1226-1245` | Confirmed (during withdrawal); after withdrawal lapses the same stored eggs are saleable (LH-F3) |

## Trace

- **Public tools** - `manage_livestock action:treat` (product, doseMlPerHead, doseMgPerKg,
  route, withdrawalTicks, durationDays, vetScriptId, animalIds), `call_vet`,
  `report_disease` (pathogen, standstillDays, severity), `standstill_status`, `depopulate`
  (head or all, reason), `issue_vet_script`, `quarantine_herd`, `manage_predation`.
- **Registration/availability** - all under `manage_livestock` (`available` with a herd) plus
  `issue_vet_script` and `quarantine_herd` in the livestock domain.
- **Handler** - `treatLivestock`, `callVetLivestock`, `standstillFollowup`,
  `depopulateFollowup`; the action table is `registry-livestock.ts:3602-3621`.
- **Engine mutation** - `recordTreatment`, `withdrawalTicksRemaining`,
  `advanceHerdDisease`, `orderStandstill`, `depopulationPlan`, `removeHeadAndValue`,
  `clearHerdDisease`, `herdWelfare`.
- **Scheduler/Night caller** - the daily tick (`advanceHerdForTick`) advances disease and
  derives clinical sickness; `standstill` days decrement inside `advanceHerdDisease`.
- **Persisted state and invariants** - `HerdState.treatments`, `disease`, `clinicalSick`,
  `quarantineUntilDay`, `materialVectorEpisodeIds`, `milkHoldUntilTick`; `assertLivestock`.
- **Observation/alert** - `HERD_INFECTION`, `HERD_PREVALENCE`, `CLINICAL_SICK`, withdrawal
  countdown and cause, `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`,
  `DEPOPULATION_ORDER`.
- **Ledger/NAV settlement** - vet fee and treatment cost post to `veterinary`/`cash`;
  depopulation posts indemnity `cash` debit / `gov_payments` credit and a livestock
  write-off; the sale gate runs before any removal.
- **Exact source symbols** - `recordTreatment`, `withdrawalTicksRemaining`,
  `checkLivestockSaleAllowed`, `advanceHerdDisease`, `orderStandstill`, `insideControlZone`,
  `depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE`, `herdWelfare`, `callVetLivestock`,
  `clearHerdDisease`.
- **Evidence class** - source-verified. No runtime probe.
