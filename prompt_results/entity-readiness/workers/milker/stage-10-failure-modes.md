# Stage 10 - Failure modes: no-show, injury, quit, failed review, gate rejection

Stage verdict: **Fully functional** technically.

Every milking failure is specific and non-destructive; none mints cash or crashes.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| No-show (chores) | `planChore` no-show: pay 0, morale -3 (task-assignments.ts:1026-1040); parlor binding reports the missing crew. |
| Injury | Unavailable until recovered; wages payable; comp claim once (labor-system.ts:948-1006). |
| Quit | `employed: false` at morale <= 15; herd keeps producing; collect reports the gap with enabling tools. |
| Missed milking | `missed` counter, mastitis risk and yield factor (livestock-tick.ts:1024-1045; dairy-operations.ts:1032-1045). |
| High tank temperature | Dump share reduces milk and `COOLER_FAILURE` blocks the load (registry-livestock.ts:1690-1700; dairy-operations.ts tank helpers). |
| Mastitis flare | SCC uplift, `SCC_DUMPED`, `manage_dairy action=treat_mastitis` is the enabling treatment. |
| Withdrawal violation | `WITHDRAWAL_BLOCKED` before inventory; per-head block for treated cows. |
| Sub-skill assignment | `SKILL_TOO_LOW` at `setWorkerSpecialty`; parlor filter re-checks. |
| Failed review | Critical unreviewed work fails closed at Night; hold reconciled (delegation.ts:455-520; labor.ts:404-428). |

## Findings

- **MILK-04 (Low)** - once any worker is employed, a collect with no `workerId` is refused unless
  a ready milker exists, even when the owner is available; only an explicit
  `workerId: 'W-owner'` bypasses the specialty gate (registry-livestock.ts:1425-1450).
