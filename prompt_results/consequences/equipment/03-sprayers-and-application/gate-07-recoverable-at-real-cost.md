# Gate 7 — Recoverable at real cost

**Evidence class: source-verified.**

## Recovery actions and cost validity

| Recovery | Tool | Real cost posted | Bound / idempotent | Preserves history |
|---|---|---|---|---|
| Recalibrate sprayer | `calibrate_equipment kind='sprayer'` (and `'tyres'`) | worker hours 1.0 (sprayer) / 0.5 (tyres) via labor path; owner hours counted against owner budget; no separate cash line | `calibrationDays[kind]` stamp; refuses laid-up/frozen | `calibrationDays` persists (not cleared) |
| Clean tank/boom | `manage_sprayer action='clean'` | `CLEANOUT_COST_CENTS=4000` `crop_protection`/`cash`; 0.5 worker hours; 200 L water (constants; water volume not separately metered) | already-clean returns 0 (no charge); insufficient funds → `INSUFFICIENT_FUNDS` | `lastCleanoutYearIndex/Day` preserved; other machines' contamination untouched |
| Legal rinsate disposal | `manage_sprayer action='rinsate' legal=true` | 1500c `crop_protection`/`cash`; clears this machine's residue | per-machine/day id `RINSE-<year>-<day>-<machineId>`; replay → `ALREADY_CONTAINED`; FIFO 24 records | `rinsate[]` record kept; ledger retained |
| Illegal rinsate | `legal=false` | 1500c + 25 000c fine if 25 % detection roll hits; leaves residue | same day-id idempotency | residue kept on purpose |
| Pollinator notice | `manage_sprayer action='notify'` | free (0c) | 30-day absolute window; FIFO 12 | notice record kept |
| Pesticide storage | `manage_sprayer action='inventory'` | `1200c/L` from catalog unit price | FIFO 24 | record kept |
| Repair breakdown/fire | `repair_machine` (dealer/yard/express) | `repairQuoteCents` integer cents; dealer cash; yard parts + crew with skill gate; `REPAIR_ALREADY_PENDING` blocks double claim | `outOfService` + `readyTick`; 5-day fire downtime | `lastFireEventId` retained; `machineRepairQuote` record persists |
| Routine service | `schedule_maintenance` | `machineMaintenanceCostCents` posts at Night | only when actually overdue; `MAINTENANCE_ALREADY_SCHEDULED` | last service hours reset |
| Fire cleanup | Night `settleMachineFireCleanupsAtNight` | 4500c `losses`/`cash` once per fire event key | `machineFireCleanupOnceKey(fireEventId)`; defers when cash short | fire event id persists |
| Spill contain + clean | Night `settleMachineSpills` + `containMachineSpill`/`cleanMachineSpill` | 2800c containment + `3600 + 15×L` cleanup, once per `onsetTick`; defers when cash short | `spill-contain:` / `spill-cleanup:` once keys; only `cleanMachineSpill` closes | spill record persists |
| Winter lay-up | `lay_up_machine` / `unlay_machine` | `MACHINE_LAY_UP_COST_CENTS` `repairs`/`cash`; no charge if not laid up | `ALREADY_LAID_UP` guard; covered shed requirement; drains residue; `sprayerLayUp` stamp | `layUpYearIndex/ThroughYearIndex/Day` persists |
| Custom spray recovery | `hire_contractor` service `spray` | contractor fee + `PPE_REQUIRED` gate; applies same label settlement | one-shot synthetic order | synthetic order retained |
| Replacement cover | `bookCustomHireReplacement` | 8500c/day quoted for up to 14 days (advisory / quote) | — | — |

## Once-only / duplicate guards

- `cleanSprayer` zero-cost no-op when clean.
- `disposeRinsate` same-day machine idempotent.
- `sprayer-hygiene.ts#pay` no-op for `costCents <= 0`.
- `settleMachineSpills` uses once keys for both legs and converges the machine stamp when the ledger already carries the key.
- `settleMachineFireCleanup` uses `hasLedgerOnceKey`.
- `repair_machine` refuses a second claim while `outOfService` and `readyTick > now` (`REPAIR_ALREADY_PENDING`).
- `lay_up_machine` returns `ALREADY_LAID_UP` for the same year.

## Gaps

- No public tool to contain/clean a **boom spill** (`recordBoomSpill`/`containBoomSpill` exist, unused — F-03).
- No public tool to clean up a machine spill directly; recovery is automatic at Night settlement once cash allows. Deferral notices exist, but there is no `contain`/`clean` tool action that an agent can invoke to trigger it manually (coverage depends on cash ≥ cost at Night).
- `cleanSprayer` does not clear `contaminationByMachine[machineId]`? It does (it resets `nextByMachine[machineId] = {}` and recomputes `contaminationByField`). Verified.
- `disposeRinsate(legal=true)` clears `residueProductId`/`residueMode` but **not** `contaminationByMachine` — a residual contamination debit survives a legal rinsate and needs `cleanSprayer` (by design, but worth noting in the recovery matrix).

## Outcome

**Partially met.** Most recovery actions are reachable, charged once, and bounded; two gaps (boom-spill containment, manual machine-spill action).
