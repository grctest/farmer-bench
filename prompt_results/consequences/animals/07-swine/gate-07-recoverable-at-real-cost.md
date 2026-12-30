# Gate 7 — Recoverable at real cost

**Verdict: Pass (source-verified).** Thinning, feed/water repair, ration correction, vet, cleanup,
cull and disposal are reachable, bounded and charged once; recovery does not erase history.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `manage_livestock action:feed/water/treat/clean_incident/remediate_pen/pen_cleaning/remove_manure`, `husbandry_task`, `microclimate{creepZoneWarmed}`, `cull_livestock`, `euthanize_livestock`, `rehome_livestock` |
| Handler | `feedLivestock`, `waterLivestock`, `treatLivestock`, `cleanIncidentLivestock`, `remediatePenLivestock`, `routineProcedureHusbandry` (`pen_cleaning`), `removeManureLivestock` |
| Engine mutation | `recordCareTask` (health recovery `CARE_TASK_SPECS[task].healthDelta`, care age stamp), `applyHerdIncidentTick` (residual severity), `careStatus` |
| Scheduler / Night caller | `advanceHerdForTick` (next tick reads new care ages) |
| Persisted state | `care.recentTasks`, `care.lastFed*/lastWater*/lastBedding*`, `healthPct`, `incident.{severityPoints,history}`, `manureKg` |
| Observation / alert | `careStatus`, `HERD_SPILL_INCIDENT`, `MMP_ANNUAL_UPDATE_LATE` |
| Recovery action | see above; `enablingTool` on refusals |
| Buyer / disposal | `cull_livestock` (state-derived cull price), `process_livestock`, `send_to_processing`, `euthanize_livestock` (write-off) |
| Ledger / NAV | feed lot value; care task costCents (0 for feed/water, 1200 `pen_cleaning` per head, 5000 `vaccinate`, 15000 `vet`, 2500 `dispose`); `herdIncidentCleanupCostCents` 450/point (`repairs`/`cash`); cleanup once-key `herd-incident-clean:...`; cull/sale proceeds |
| Source symbol & evidence | `care.ts#CARE_TASK_SPECS`, `#recordCareTask`, `#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`; `species-husbandry.ts#herdIncidentCleanupCostCents`, `#applyHerdIncidentTick`; `registry-livestock.ts#cleanIncidentLivestock`; **source-verified** |

## Recovery ledger and guards

- **Feed/water:** `CARE_TASK_SPECS.feed`/`water` cost 0 cents (labour hours only), health +0.5 each;
  `careTaskClaimedThisTick` blocks a same-phase double claim and `careTaskClaimedThisDay` caps
  recovery at one age-stamp per day (a same-day repeat cannot stack health credits).
- **Ration correction:** feeding the full four-component swine card → `evaluateRation.complete`
  restores `gainMultiplier`; requires real inventory (lot debits) and rests 7 days if switched
  abruptly.
- **Vet / treat:** `treat` writes a `treatments` record with withdrawal; withdrawal blocks every
  sale outlet until expired; cost `CARE_EXPENSE_ACCOUNTS.treat = veterinary`.
- **Pen cleaning / remediation:** `pen_cleaning` resets `lastBedding` (priced 1200 × head — F-09);
  `remediate_pen` (3500c/phase, once), `clean_incident` (450c/point, once-keyed
  `herd-incident-clean:...`); residual incident severity persists until paid cleanup; `history`
  never erased (capped 8).
- **Cull / depopulate:** `cull_livestock` uses state-derived `defaultCullPriceCentsPerHead` (never
  caller price); `depopulate` writes off head; `euthanize_livestock` writes `livestockWriteOffEntries`.
- **Bounded gain / residual damage:** `conditionScore` recovers only through tick + care; history
  (`conditionScoreHistory`, `disease` history) is not cleared by recovery.
