# 03 — Executed

Dispatcher validation, normalization and idempotency route to the real handler;
the handler mutates state synchronously and the Night systems run.

Evidence class: **source-verified**.

## Evidence matrix

| Layer | What the source does | Symbol | Evidence |
|---|---|---|---|
| Registry → validation | `TOOL_REGISTRY` entries are wrapped with dry-run/validation; `validateToolArgs` + `normalizeToolArgKeys`/alias expansion accept `workerId`/`worker_id`, `specialty`, `product`, `unit`, `animalIds`, `tankTempC` | `tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`, `#availableToolsForState` | source-verified |
| Dispatcher | `invokeTool` routes by name to the single registered handler; `manage_workforce` dispatch switch handles `specialty`/`hire`/`status`/`certify` | `runner/dispatcher.ts`; `tools/registry/workforce.ts#workforceToolEntries` | source-verified |
| Specialty write | `setWorkerSpecialty` upserts the `workerSeams` entry (`upsertWorkerSeam` merges, never drops) | `engine/workforce.ts#setWorkerSpecialty`; `engine/task-assignments.ts#upsertWorkerSeam` | source-verified |
| Milking handler | `manage_livestock action=collect` (milk, dairy_cow) runs parlor prerequisite → session hours → stall cap → worker binding → tank/withdrawal/SCC gates → pricing → inventory lot → ledger → wage/fatigue/parlour wear → herd counters | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Hours | `milkingSessionHours(head) = ceil(head * 2.5 * sessions / 40)`; day wage `parlorMilkingHours(head, herd.milkingsPerDay ?? 2)` | `engine/machinery.ts#PARLOR_HOURS_PER_40_COWS`, `#milkingSessionHours`, `#parlorMilkingHours` | source-verified |
| Capacity reserve | `parlorHoursForState` reserves `parlorMilkingHours(head, milkingsPerDay ?? 2)` for each dairy herd with a serviceable parlor or robot | `engine/scheduler/capacity.ts#parlorHoursForState` | source-verified |
| Fatigue / pay | `updateWorkerDay({hoursWorked, paidHours, overtimeAllowed:false})`; `recordOperatorHoursWorked` writes the daily seam | `engine/labor.ts#updateWorkerDay`, `#recordOperatorHoursWorked` | source-verified |
| Night pass | `createLaborSystem` runs morale, `rollInjury`, `rollWorkerIllness`, quit lottery, `settleWorkerPay`, payroll penalty and comp premium; `runNightDomainPasses` is shared by hired-crew and owner-only farms | `engine/labor-system.ts#createLaborSystem`, `#runNightDomainPasses` | source-verified |
| Herd tick | missing sessions → `missedMilkings`; SCC/mastitis update; per-phase `productUnitsPerHead` uses `missedMilkingFactor`; `milkingsToday` reset at Night | `engine/livestock-tick.ts` (dairy branch) | source-verified |
| Invariants | seam specialty must be a known specialty id | `engine/state/invariants-extra.ts` (`worker specialty is unknown`) | source-verified |

## Idempotency / duplicate handling

- `parlorMilkingHours` is charged once per herd-day via the persisted
  `milkingWagePaidOrdinal`, so the wage cannot double-post; `milkingsToday`
  increments per successful collect and resets at Night.
- `milkingWagePaidOrdinal` is validated as a positive 1-based day ordinal in
  `lat.md/state-seams.md`.

## Defects

- **MILK-03 (Medium):** `assign_task kind=milking` is refused with
  `USE_MANAGE_LIVESTOCK` *before* the specialty branch; `start_work_order
  operation=milking` creates a field order with no herd effect.
- **MILK-11 (Low):** the full-day milking wage is settled on the first session
  and `overtimeAllowed` is hard `false`.

## Stage verdict

**Executed** (source-verified) for the reachable `collect` path.
