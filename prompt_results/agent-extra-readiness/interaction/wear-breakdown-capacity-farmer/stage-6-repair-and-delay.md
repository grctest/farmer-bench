# Stage 6: Repair and delay

`repairQuoteCents`/`repairPartsDelayDays` must charge and withhold the slot for
the modeled downtime.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `repair_machine`, `manage_shop` |
| Reachable | Pass | repairDowntimeDays live: machinery-repair.ts:256; shop.ts:318 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | outOfService + readyTick set (machinery-repair.ts:303-319) |
| Observable | Pass | `downtimeDays`, `partsStatus`, `repairVendor` returned (381-403) |
| Settled | Pass | Slot returns only after readyTick (machinery-system.ts:1034-1055) |
| Repeatable | Pass | Deterministic from stock/season/vendor |

## Trace

- Tool/schema: `repair_machine`, `manage_shop`.
- Registration/availability: machinery repair registry.
- Handler: `repairDowntimeDays` (engine/machinery.ts:994-1022) and
  `repairPartsDelayDays` (980-986).
- Engine mutation: condition gain via `repairMachine`, outOfService true,
  readyTick, repair days, vendor, parts (machinery-repair.ts:303-319).
- Scheduler/Night caller: capacity excludes out-of-service machines until
  `completeReadyRepairs` clears the flag.
- Persisted state/invariants: readyTick validated.
- Observation/alert: repair data in tool result and status.
- Ledger/NAV: repairs/cash posting plus inventory credit for consumed parts
  (machinery-repair.ts:346-372).
- Source symbols: `repairQuoteCents`, `repairPartsDelayDays`,
  `repairDowntimeDays` in `src/farmbench/engine/machinery.ts`.
- Evidence class: source-verified.

## Notes

Parts delay is real: no stock gives 2 days off-season and 5 in peak season
(980-991). Delay withholds the slot because outOfService is set for the whole
downtime.
