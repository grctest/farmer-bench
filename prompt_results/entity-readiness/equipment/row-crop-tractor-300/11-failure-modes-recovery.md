# 11. Failure modes and recovery

## Scope

Enumerate breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts, lien-blocked sale, rejected configure and a 21-day-lead acquisition that arrives too late; confirm each rejection is specific, non-destructive and points at an enabling tool.

## Evidence matrix

| Failure mode | Code | Where emitted | Non-destructive? | Actionable next tool / field | Evidence |
|---|---|---|---|---|---|
| Breakdown | `MACHINE_BREAKDOWN` notice; machine `outOfService` + `readyTick` | `machinery-system.ts` breakdown branch | yes — no cash on the roll; repair posts on demand | `repair_machine` (alert mapping `MACHINE_BREAKDOWN -> repair_machine`) | `source-verified` |
| Empty tank | `FUEL_EMPTY`; order paused `machine refuel — tank dry` | `machine-capability.ts:303`, `machinery-system.ts` | yes — order pauses, no wear this tick | `refuel` | `source-verified` |
| Grounded | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | `machine-capability.ts:198` | yes — refusal `state` unchanged; `machineWorkRateFactor` 0 | `repair_machine` | `source-verified` |
| Frozen ground | `FROZEN_GROUND` pause | `machinery-system.ts` | yes | `get_field_status` / `trafficOverride` | `source-verified` |
| Cold-start refusal | `COLD_START_REFUSED` | `machine-capability.ts:295` | yes | `refuel` (winter diesel) | `source-verified` |
| Overdue service | `DUE_SERVICE` | `machine-capability.ts:267` | yes | `schedule_maintenance` | `source-verified` |
| Deficit calibration | `CALIBRATION_NOT_APPLICABLE`; `MACHINE_LAID_UP`; `FROZEN_GROUND` | `calibrate_equipment` | yes | result names `validKinds` / hint | `source-verified` |
| Missing parts | `PARTS_UNAVAILABLE` (yard) | `repair_machine` handler | yes | `order_parts` (shop) / use dealer | `source-verified` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `sell_machine`, list/settle/relist | yes | `release_lien` | `source-verified` |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE`, `UNKNOWN_IMPLEMENT`, `UNKNOWN_HEADER`, `WRONG_ATTACHMENT`, `LOADER_OVERLOAD` | `checkMachineConfigure` | yes | `configure_machine`/`buy_machine` | `source-verified` |
| Lead exceeds horizon | `LEAD_TIME_EXCEEDS_HORIZON` | `buy_machine`, `lease_machine` | yes | `buy_machine` (used) | `source-verified` |
| Tier not qualified | `TIER_NOT_QUALIFIED` | `buy_machine`, `lease_machine` | yes | `manage_workforce` action `certify`, certification `equipment_training` | `source-verified` |
| Repair already pending | `REPAIR_ALREADY_PENDING` | `repair_machine` | yes | wait for `readyTick` | `source-verified` |
| Insufficient cash | `INSUFFICIENT_CASH` | buy/lease/repair/lay-up | yes | `borrow_operating_line` | `source-verified` |
| Broken work order rollback | `assertStateInvariants` on post-invoke state (`runner/dispatcher.ts`), repair re-checks invariants | dispatcher/repair | yes — a rejected handler returns the original state | — | `source-verified` |

## Notes

- Rejected handlers return the incoming `state` object (identity preserved), so a refusal cannot consume hours, cash or inventory; the repair tool additionally asserts invariants after writing.
- `assertStateInvariants` runs on post-invoke state from the dispatcher (confirmed in `src/farmbench/runner/dispatcher.ts`), closing the "only at effect/tick boundaries" gap reported in earlier rounds.

## Stage verdict

**Fully functional (source-verified)** — each named failure returns a specific code and an actionable next step.
