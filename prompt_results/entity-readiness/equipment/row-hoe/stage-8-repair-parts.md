# Stage 8 — Repair and parts

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Parts price 0/5 peak/2 baseline | `engine/machinery.ts#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` (days 110–150, 270–310) | `source-verified` | Effective | Pass — in-stock 0 d, peak 5 d, off-season 2 d |
| Downtime 2 or 4 days, express −1, yard −1 | `engine/machinery.ts#repairDowntimeDays:554-582` (`base = conditionGain<=20 ? 2 : 4` at `:575`) | `source-verified` | Effective | Pass — `max(1, base + partsDelay − express − yard)`; `readyTickAfterDays:645-653` stamps 4 ticks/day |
| Express 1.5×; yard half cash with skill ≥0.5 and 4 crew-hours | `engine/machinery.ts#repairQuoteCents:585-597`, `#REPAIR_EXPRESS_MULTIPLIER:537`; `tools/registry/machinery-repair.ts:25,108-114,162-196,200-216` | `source-verified` | Effective | **Fail for yard** — skill check and 4 h labour only run when a named non-owner `workerId` is supplied; omitting it gives half-cash yard repair with no skill gate and no crew-hour charge (`RH-016`) |
| Full/express/yard paths exposed with exact schema | `tools/registry/machinery-repair.ts#repairToolEntries:29`, `repair_machine:31-296`; generated schema `conditionGain`, `vendor`, `express`, `workerId`, `machineId` (`tools/input-schema-fallbacks.json#repair_machine`) | `source-verified` | Exposed | Pass — single registration, M/A/E phase, provider-visible |
| Rejected quote consumes nothing | `tools/registry/machinery-repair.ts:45-71,72-80,84-116,119-157,197-199` | `source-verified` | Recoverable | Pass — validation, vendor/worker/parts and cash checks precede all mutations; returns unchanged `state` |
| Restored condition and hours match quote on return to work | `repairMachine` (`engine/machinery.ts:244-253`), stamp `:217-233`, `completeReadyRepairs` (`engine/machinery-system.ts:493-533`) | `source-verified` | Effective / Durable | Pass — condition `+conditionGainApplied`, resale recomputed, `outOfService` cleared at `readyTick`; engine hours are not rolled back (correct for repair) |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (`action: repair`, `phase: M/A/E`, generated closed schema; `vendor` enum enforced in handler at `:72-80`); `manage_shop` (`engine/shop.ts` — separate priced parts/bay path with the same `repairQuoteCents`/`repairDowntimeDays` helpers at `:262-271`); `get_machinery_status` (`repairTimeDays`, `partsStatus`, `repairVendor` at `tools/registry/machinery.ts:257-259`).
- **Registration / availability:** `repairToolEntries` spread once into `machineryToolEntries` at `tools/registry/machinery.ts:635`; name uniqueness asserted at `tools/registry.ts:432-441`.
- **Handler:** `repair_machine` gate sequence at `tools/registry/machinery-repair.ts:39-199`; yard part consumption `:117-157`; labour `:200-216`; repaired machine `:217-233`; ledger `:236-262`.
- **Engine mutation:** `repairMachine` (`engine/machinery.ts:244-253` → `withRecomputedResale:286-298`), `repairValueGainCents:618-631`, `repairNetNavCents:634-642`.
- **Scheduler / Night caller:** `completeReadyRepairs` at `engine/machinery-system.ts:155,493-533` clears out-of-service and emits `REPAIR_COMPLETED`; `rollBreakdown` pauses work with `machine breakdown` (`:262-275`) and observation cues `repair_machine` + `activate_work_order`.
- **Persisted state + invariants:** `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `partsStatus`, `repairVendor`, `inventory` spare-parts lot, `labour.workers[].hoursWorked`, ledger postings.
- **Observation / alert:** `MACHINE_BREAKDOWN → repair_machine` (`engine/observe-alerts.ts:1495-1500`); `get_machinery_status` exposes repair fields; `REPAIR_COMPLETED` notice.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit (and `inventory` credit for consumed parts) at `tools/registry/machinery-repair.ts:236-262`; NAV reads recomputed resale.
- **Callers / rollback / duplicates / units:** `conditionGain` must be finite positive; `conditionGainApplied` clamped to available headroom; cost safe-integer; rejected paths preserve state.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-016` — yard repair skips skill/crew-hours when `workerId` is omitted (Medium).
- `RH-004` — scheduled maintenance price mismatch (High), adjacent repair economics.
