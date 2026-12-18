# Stage 5 — Recovery

Question: can the agent replant or switch to a spring crop after the failed winter, and does the
year settle one real cash outcome?

Docs: `lat.md/scheduler.md#Work orders`, `lat.md/crop-operations.md#Hauling and storage`,
`lat.md/scoring.md#NAV and outcomes`.
Sources: `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand`,
`#createTerminateWorkOrder`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`,
`#createZonedHarvestWorkOrder`, `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`,
`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`.

## What works

- **source-verified** a stand whose stage or zone status is `failed` can be terminated, and the
  field replanted afterwards (`registry-work-orders.ts#terminationAllowedForStand` lines 221-228;
  `createTerminateWorkOrder` lines 2631-2641; zoned variant lines 294-313). `plant_field` accepts
  `replant: true` for a failed or replant-recommended stand.
- **source-verified** a winter-wheat stand that misses its single year-offset window is refused with
  `OUTSIDE_HARVEST_WINDOW` carrying `requiredHorizonDays`, `horizonDays`, `yearOffset` and
  `reason: 'year-offset harvest is unreachable in a 365-day run'` on the whole-field path
  (`registry-work-order-harvest.ts` lines 322-366).
- **source-verified** a normal season settles one real cash outcome through harvest/sale (or the
  terminal NAV for a standing crop), and a replant pays a second seed and work-order cost.

## Gaps

- **source-verified (Critical, F1)** in the 365-day season (`SEASON_HORIZON_DAYS = 365`) winter
  wheat's July year-offset harvest (absolute days 492-507) is unreachable. A healthy, stalled or
  mature-but-out-of-window winter stand is not terminable (`terminationAllowedForStand` refuses
  non-failed non-cover stands) and cannot be replanted over, so the field is locked for the rest of
  the run and no wheat cash outcome occurs.
- **source-verified (Medium, V3)** the zoned harvest path has no harvest-window gate at all
  (`createZonedHarvestWorkOrder` lines 675-979), while realism routes every zoned field there.
  The whole-field `OUTSIDE_HARVEST_WINDOW` protection is therefore bypassed on the shipped path,
  and the two paths disagree about the same stand.
- **source-verified (Medium, V4)** the horizon notice's `enablingTool` is `'season --days 730'`, a
  CLI command rather than a registered tool; the harvest refusal instead names `end_day`, which
  cannot extend the horizon.
- **source-verified** no advisory tells the agent to abandon a winter stand and switch to a spring
  crop; it must infer the dead end from stage stalls and the horizon fields.
- **source-verified** a stand past its window is still marked as a growing asset in NAV
  (`crop-valuation.ts` lines 42-67; V6), so the failure is under-priced.

## Fix

- Allow `terminate_crop` on an annual stand whose harvest window has closed (or set it `failed` at
  window close) and emit an alert naming `terminate_crop` / `plant_field`.
- Thread the session horizon into planting and refuse winter wheat unless
  `multiYearAcknowledged: true` (or ship a 730-day season profile / an opening winter stand).
- Share one harvest-window gate between whole-field and zoned booking.
- Replace the CLI-string enabling tool with an `operatorAction` field plus horizon readouts.
