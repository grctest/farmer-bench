# 05 — Observable and recoverable

Observations, alerts, deadlines and rejections disclose state, prerequisites and
the next enabling tool; rejections are specific and non-destructive.

Evidence class: **source-verified**.

## Evidence matrix

| Disclosure | Source | Symbol | Evidence |
|---|---|---|---|
| Parlour crew readout | `buildObservation` → `parlourCrew[]` per dairy herd: `milkingsDue, milkingsDone, milkingsMissed, tankTempC, scc, mastitisCases, withdrawalTicks, qualifiedCrew, parlorMachine{conditionPct,outOfService,repairEnablingTool,…}, enablingTool` | `engine/observe-views.ts` (parlourCrew) | source-verified |
| Worker readout | `readiness.crew[]`: `specialty`, `parlorQualified`, `qualifiedOperations` (includes `'milking'` only for a qualified milker), `noShowProb`, `hoursUsedToday`, `shiftHours`, `injury`, `illness`, `resignationRisk` | `engine/observe-views.ts` (crew projection) | source-verified |
| Dairy status | `manage_dairy action=get_dairy_status`: `milkingsPerDay, missedMilkings, milkingsToday, milkingQueued, scc, mastitis, tankTempC, dumpShare, withdrawalTicksRemaining, parlorQualified, enablingTool` | `tools/registry/animal-care.ts` | source-verified |
| Workforce status | `manage_workforce action=status`: `specialty`, `minSkill`, `skill`, `certAttempts` (read-only) | `tools/registry/workforce.ts#workforceToolEntries` | source-verified |
| Tank alert | `tankDumpNotice` pushed as a high-severity alert with `manage_dairy` | `engine/observe-alerts.ts` (dairy loop) | source-verified |
| Rejection codes | `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`, `MILK_HOLD`, `ANTIBIOTIC_SCREEN_POSITIVE`, `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `TANK_FULL`, `INSUFFICIENT_INVENTORY`, `PREREQUISITE`, `MACHINE_OUT_OF_SERVICE` | `tools/livestock/registry-livestock.ts`; `tools/tool-codes.ts` (all registered) | source-verified |
| Rejection is non-destructive | on specialty/unavailable rejections `queuedMilkingRejection` only sets `milkingQueued: true` on the herd; on SCC/withdrawal block the ledger is untouched and only the bucket is decremented for the dump | `registry-livestock.ts#queuedMilkingRejection`, `#collectLivestock` | source-verified |
| Recovery | assign specialty → retry succeeds and clears `milkingQueued`; rested replacement clears `WORKER_UNAVAILABLE`; repair/replace parlor clears `MACHINE_OUT_OF_SERVICE` | `registry-livestock.ts`; committed test `tests/unit/entity-readiness/workers-milker.test.ts` | source-verified / committed-artifact |

## Defects

- **MILK-05 (Medium):** in `parlourCrew`, when `qualifiedCrew.length === 0`
  the published `enablingTool` is `'delegate_work_order'`. That tool cannot
  assign the `milker` specialty and there is no milking work order, so the next
  step points at a dead end. `manage_dairy get_dairy_status` correctly returns
  `manage_workforce action=specialty`.
- **MILK-06 (Medium):** `milkingQueued` is set on rejection but no alert or
  observation line surfaces it; it is only visible in the herd detail view.
- **MILK-12 (Low):** `rollInjury` / `runNightDomainPasses` are unexported, so
  the recovery path cannot be unit-probed by the documented anchors.

## Stage verdict

**Mostly observable; two recovery pointers are wrong or missing.**
