# Gate 7 — Recoverable at real cost

## Scope

Service, calibration, cleanout, vet/health work, cooling repair, dumped-milk
disposal and replacement must be reachable, bounded and charged once without
erasing history.

## Recovery actions

Evidence class: **source-verified**.

| Recovery | Public tool | Cost | Downtime | Bounded gain | Idempotency |
|---|---|---|---|---|---|
| Routine machine service | `schedule_maintenance` (E phase) or Night auto-service when overdue | `machineMaintenanceCostCents(machine)` = dealer quote for full-condition heal, floored at NAV uplift; debited `repairs`/`cash` | Night service; if outOfService, keeps `readyTick` | condition → 100; `lastServiceEngineHours=engineHours`; `odometerKm=0` | `maintenanceScheduled` marker; Night clears; `MAINTENANCE_ALREADY_SCHEDULED` |
| Repair machine | `repair_machine` (dealer/yard, express) | dealer `realisticResaleValueCents(machine)×gain/100` (+50% express); yard half cost + crew 4 h + skill ≥0.5 | `repairDowntimeDays`: 2 or 4 + parts delay − express/yard, min 1 | `condition+gain` (caller can request up to 100, no per-call cap for machines; quote scales) | `REPAIR_ALREADY_PENDING` while outOfService & readyTick>now; each paid repair = new job |
| Shop repair | `manage_shop action=open` then `complete` | quote on full-condition basis for 20-point gain; part consumed | `repairDowntimeDays` (yard) | up to 20 condition; clears `outOfService` when last job done | one open job per machine; `JOB_ALREADY_OPEN`; `ALREADY_CONTAINED` on complete |
| Calibrate mixer | `calibrate_equipment kind=tmr_mixer` | owner 1 h / worker 1 h pay; no cash line | no downtime | clears overdue debit on **future** mixes; `tmrMix.calibrationDebitPct` on old lots remains | `calibrationDays.tmr_mixer` stamped ordinal |
| Calibrate parlor | `calibrate_equipment kind=milking_parlor` | 1.5 worker hours | no downtime | resets `vacuumKpa=42`, `linerHours=0`; future collects no SCC+120/debit | stamp |
| Calibrate thermostat | `calibrate_equipment kind=thermostat` | 1 worker hour | no downtime | clears 0.6 lapse factor for bound tank | stamp |
| Cooler service | `manage_dairy service_cooler` | 4,500c `repairs`/`cash` | instant | `capacityCPerTick = servicedCoolerCapacityCPerTick(ambient)` | **No once-key** — repeated calls each charge (F-05) |
| Emergency cool-down | `manage_dairy cool_tank` | 900c `utilities`/`cash` | instant | `tankTempC = 3` | **No once-key** — repeated calls each charge (F-05) |
| Mastitis treatment | `manage_dairy treat_mastitis` | `VET_VISIT_FEE_CENTS` (veterinary/cash) | none | `mastitis=0`, `scc=min(prior,80)`, records withdrawal | once per `year:day:phase`; `PRECONDITION_FAILED` on repeat |
| Dairy CIP | `manage_dairy clean_spill|repair_fire` | `dairyIncidentCleanupCostCents(points)=600×points` (`repairs`/`cash`) | none | severity → 75% (residual history preserved), one claim/phase | `careTaskClaimedThisTick` + once-key `dairy-cip:herd:kind:year:day:phase` |
| Herd incident clean | `manage_livestock action=clean_incident` | `herdIncidentCleanupCostCents(points)` | none | severity → 75%, history kept | `herd-incident-clean:…` once-key + care task claim |
| Product spill clean | Automatic `cleanDairyProductSpill` at Night when machine spill cleaned; or once-keyed helper | `600×severity` `losses`/`cash` | delayed to Night | clears quarantine and `productSpill`; herd incident residual remains | `dairy-product-spill-cleanup:${sourceId}` once-key; cash-short defers with notice |
| Vet health work | `run_herd_diagnostic`; `schedule_health_programme` | HEALTH_TASKS 800–2,500c | none | records result; SCC>250 creates case + withdrawal; vaccine efficacy roll | per-task due interval |
| Machine spill cleanup | Night `settleMachineSpills` | containment 2,800c + cleanup (3,600 + 15c/L) | Night | contained → cleaned; spread share 1 → 0.25 → 0 | `spill-contain:` / `spill-cleanup:` once-keys; defer if cash short |
| Fire cleanup | Night `settleMachineFireCleanupsAtNight` | 4,500c | Night | once per `fireEventId` | once-key; defer notice |
| Lay-up | `lay_up_machine`; `unlay_machine`; `draw_machine_from_layup` | `MACHINE_LAY_UP_COST_CENTS = 8,500c` per unit; needs covered shed capacity | Night | prevents winter cold-soak loss; year-scoped | `laidUp`, `layUpYearIndex`, `layUpRequested`, shed space check |
| Replacement / resale | `sell_machine` / auction; `buy_machine` | commission 3% + 15,000c transport on sale | lead time on purchase | resale at condition | lien/in-use/lease checks; **bound tank/parlor blocked** (F-04) |

## History preservation

- Repair/service restores condition but does not clear `lastFireEventId`,
  `incident.history`, `tmrMix.calibrationDebitPct` on already-mixed lots,
  `treatments[]`, or `productSpill.quarantinedBefore`.
- `cleanDairyProductSpill` restores `quarantined` to its pre-spill value rather
  than blindly false.
- CIP consumes severity to 75% and keeps bounded history, so repeated cleaning
  costs money but does not erase the audit trail.

## Gaps and risks

1. **No unbind.** After `bind_tank` or the first `collect`, the herd keeps
   `tankMachineId`/`milkingParlorMachineId` forever; `sell_machine` and the
   auction paths refuse with `MACHINE_IN_USE` naming `manage_dairy`, which has
   no unbind action. Resale recovery is permanently blocked for those assets.
2. **Cooler service/cool-down are not idempotent.** A transient client retry
   double-charges 900c/4,500c; `treat_mastitis` and CIP are once-keyed, these
   two are not.
3. **Service auto-heal.** `runScheduledMaintenance` auto-serviced overdue
   machines at Night if cash is available, so an omitted `schedule_maintenance`
   is not a lasting omission once cash exists — it is a cost, not a refusal.
4. **No tank mechanical repair path** in practice, because no failure writes
   tank condition; repair/rebuild after fire is unreachable.

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — most recoveries are priced, bounded and
  once-keyed; tank/parlor resale recovery is blocked and two paid cooling
  actions are not idempotent.
