# Gate 9 — Settled and durable

## Outcome

**Functional (source-verified) for the implemented seams; unresolved where the trigger
never persists.**

All money lines run through `postLedgerEntry`/`applyEffects` with integer cents and
recompute `finance.cashCents` from the ledger. Fire, spill, repair, service, sale and
construct gains use once-keys or idempotency stamps. `runTick` asserts summary invariants
every tick and full `assertStateInvariants` per validated tick.

## Settlement ledger map (source-verified)

| Event | Posting (account debit / credit) | Once key / idempotency |
|---|---|---|
| Purchase | `equipment` / `cash` (cost); `recordPurchaseBasis` | `equipment_order:${key}:${machineId}` marker; cash paced via `applyEffects` |
| Lease | cash / `lease`; 11 scheduled | issued-id set; `DUPLICATE_EQUIPMENT` |
| Refuel (pump) | `fuel_expense` / `cash` | per call only; `TANK_FULL` refuses |
| Scheduled maintenance | `repairs` / `cash` = `machineMaintenanceCostCents` | `maintenanceScheduled` cleared; `MAINTENANCE_DEFERRED` on insufficient cash |
| Repair | `repairs` / `cash` = `repairQuoteCents`; `applyIdempotentRepair` | `repairCompletionKey(machineId, tick, gain)`; duplicate returns unchanged |
| Breakdown downtime | no direct posting; `partsStatus`, `readyTick`, quote stored; parts via `manage_shop` | quote in `workshopJobId` |
| Fire loss | `losses` / `cash` = resale write-down | once-key `machine-fire-loss:${fireEventId}` |
| Fire cleanup | `losses` / `cash` = 4500c | once-key `machine-fire-cleanup:${fireEventId}` |
| Spill contain | `losses` / `cash` = 2800c | `spill-contain:${machineId}:${onsetTick}` |
| Spill cleanup | `losses` / `cash` = 3600 + 15c/L | `spill-cleanup:${machineId}:${onsetTick}` |
| Infrastructure construct | `costCents: 0`; condition +10; notice `INFRASTRUCTURE_CONSTRUCTED` | `lastConstructWorkOrderId` + `constructYearIndex` |
| Structure construct | no direct cash; condition +10; resale uplift | `lastConstructWorkOrderId` + `constructYearIndex` |
| Infrastructure direct repair | `repairs` / `cash` = `asset.repairCostCents` | `failed` cleared, condition 100 |
| Tile repair | `repairs` / `cash` = `tileBlowoutRepairCostCents` | `NO_BLOWOUT` refused |
| Sale | `cash` / `equipment`; gain to `other_income` or loss to `equipment_disposal_loss`; `auctionSettlement` commission/transport | `sellMachine` removes asset and detaches references |
| Worker pay | `settleWorkerPay` / `labor-system.ts` Night | payroll deadlines; `ownerLaborCostCents=0` |
| Violations | `recordViolation` appends to `extendedSystems.compliance.violations`; `compliance-night.ts` fines `INSPECTION_FINE_CENTS` | but **no loader violation producer exists** (F-03) |

## Replay and invariants (source-verified)

- `src/farmbench/engine/tick.ts#runTick` runs `assertSummaryInvariants` every tick and
  `assertStateInvariants` when `options.validate` (default true).
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates bounds,
  unique ids, work-order machine references, notice stable-id re-emission, etc.
- `applyStructureWeatherDamage` skips an asset whose `lastStormDamageEventId === eventId`;
  `applyFloodAssetExposure` stamps `lastFloodDamageEventId`; `applyStructureConstruction`
  and `applyInfrastructureConstruction` stamp `lastConstructWorkOrderId`.
- Fire/spill cleanup once-keys survive replay via ledger `onceKey` checks.
- **Gap:** `applyMachineStormDamage` has no event idempotency stamp (only
  `lastStormDamageDay`/`cause`), so it depends on the event engine firing each event once;
  a replayed event could re-apply machine condition loss. (F-10)
- **Gap:** `construct_infrastructure` never posts a condition write at completion, so no
  double-post risk exists there today but no settlement either (F-05).

## NAV / cash reconciliation

`computeNav` sums `machinery.resaleValueCents` (recomputed by `withRecomputedResale`) and
`structures` via `fullResaleValueCents`/condition; `forcedLiquidationNav` uses the same
truth. Because every condition write routes through `withRecomputedResale` or
`applyStructureConditionWrite`, cash is not double counted and condition is applied once.
Unverified until a runtime probe.

## Gate verdict

- Settlement once-only and integer-cents for implemented money paths: **yes**
  (source-verified).
- Loader violation/fine settlement: **absent** (F-03).
- Evidence class: **source-verified**; runtime not re-probed.

