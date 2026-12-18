# Stage 2 - Care actions

**Question:** can the agent take care actions that actually move the welfare score upward?

## What the docs promise

- `lat.md/community-welfare.md#Animal care`: `CARE_TASK_SPECS` publishes hours, cash cost and health delta for all 15 tasks; `careStatus` penalises feed/water gaps and stale bedding; "Care ledgers feed welfare scoring and livestock health without changing market math."
- `lat.md/livestock-systems.md#Welfare and husbandry`: the welfare index is one derived 0..100 score; components are capped so good housing cannot offset cruelty; the facilities component is bounded `4+3+3`.
- `lat.md/community-welfare.md#Housing and pasture`: housing kind sets the welfare points (free-range/pasture 20, confinement 12).

## Trace (tool -> state -> welfare component)

1. Tool: `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:364`, phase `M/A/E`, `available: state.livestock.length > 0`). It accepts `task` (or `action`/`type`), validates it with `isCareTask`, charges the published cash cost and crew hours, then calls `src/farmbench/engine/care.ts#recordCareTask` (`animal-care.ts:603`) and `creditCareReserves` (`animal-care.ts:607`).
2. `recordCareTask` (`care.ts:515-592`) stamps `lastFed/lastWaterCheck/lastBedding/lastVet/lastInspection/lastShear` per task, appends to the bounded 20-record ledger (`MAX_CARE_TASK_RECORDS`), and raises `healthPct` by the task's `healthDelta` once per day (`careTaskClaimedThisDay`, `care.ts:498-509`).
3. `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:93`) reads the ledger through `careStatus` (`care.ts:399-450`):
   - `healthScore = round(healthPct * 0.2)` (`livestock-welfare.ts:59-61`, max 20);
   - `beddingScore` 10 / 3 / 6 from `lastBeddingDays` for poultry (`livestock-welfare.ts:146-154`);
   - `careScore = 10 - round(healthPenaltyPerDay * 4)` when a ledger exists, else 7 (`livestock-welfare.ts:166-179`);
   - `procedurePoints = round((husbandryProcedureScore - 0.5) * 6)` (`livestock-welfare.ts:195-196`).
4. The same ledger feeds `get_herd_status` (`foundation.ts:488`) and the sale-side `careStatus` readout in `husbandry_task`'s result (`animal-care.ts:865-869`).

## What works

- Care is genuinely state-changing. Probe P2: `husbandry_task {herdId:'H-001', task:'bedding'}` returned `OK` and moved welfare **80 -> 87** (`bedding` 6 -> 10, `care` 7 -> 10). The score is recomputed live from the ledger, not from a caller label.
- Feed and water credit real reserves from inventory/water systems: probe P3 fed and watered H-001, `feedReserveKg` 0 -> 6.6, `waterReserveL` 0 -> 15, and egg output went from 0 to 45.5 then 93 units - i.e. care unlocks production, not just a score.
- The starting farm is equipped for the loop: one layer herd (60 head, day 126), 2000 kg `layer-ration`, 1000 kg `straw-bedding`, a `water_system` structure and 10,000,000 cents cash (probe).
- Costs are published and bounded; a duplicate same-tick claim is refused before paying twice (`careTaskClaimedThisTick`, `care.ts:478-490`; handler check at `animal-care.ts:528-545`).

## What is broken or missing

### Trap (documented, but worth flagging to the persona): the first care action *activates* neglect penalties

`careStatus` penalises feed/water gaps only when a ledger exists (`lastFedDays !== null`). A herd with no ledger is scored `careScore = 7` and cannot be punished retroactively (`care.ts:399-450`, `livestock-welfare.ts:166-173`). Probe P2 shows the flip side: after one recorded task, `hasLedger` becomes true and a missed feed day now costs welfare. This is documented behaviour (`lat.md/community-welfare.md#Animal care`), not a bug, but an agent that does one chore and then stops is worse off than one that never started. It should be stated in the tool description, which currently does not mention it.

**Fix (small):** append one sentence to the `husbandry_task` description (`animal-care.ts:370-371`) explaining that recording care opens a ledger whose gaps are penalised, and that care should be continued daily.

### Notice-only actions in the same enum

`inspect` stamps `lastInspection` and writes diagnostics but no welfare component reads inspection staleness for score (only `careStatus.reasons`). That is acceptable as a record-keeping action, but the tool description should not imply it moves the index. The `inspect` default (`animal-care.ts:392-396`, `rawTask` falls back to `inspect`) means an empty `husbandry_task {}` call silently becomes a notice-only action. It should require `task` explicitly or name the default in the description.

**Fix:** make `task` required in the provider schema (or return a `VALIDATION_ERROR` when omitted), and mark `inspect` as record-only in `CARE_TASK_SPECS` metadata.

### Care is capped per task per phase, not per herd

`careTaskClaimedThisTick` is per (herd, task, tick), and the phase crew-hour cap is computed across all herds (`animal-care.ts:489-512`). With many herds the 0.5-2 hour tasks can exhaust a phase; that is intended capacity pressure, but the observation does not surface the remaining crew hours next to the welfare score, so an agent cannot plan the day's care budget from the desk.

**Fix:** publish `phaseCrewHoursRemaining` in `get_herd_status` or the welfare report.

## Verdict for the stage

**Works.** Care actions move the score through real components and unlock production. The missing pieces are disclosure (ledger-activation trap, inspect-only semantics, phase budget), not wiring.
