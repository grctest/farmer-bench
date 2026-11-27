# 04 — Cover path and urgency premium

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/scheduler.md#Supervisor hierarchy`: hired cover, delegation and urgency pricing while the owner is down.

## Observed implementation

- `src/farmbench/tools/registry/labor.ts:94-95` — `URGENCY_HIRE_PREMIUM_CENTS = 5_000`, documented as "Short-notice hiring premium while the owner is unavailable."
- `src/farmbench/tools/registry/labor.ts:559-569` — the premium is applied once when `isOwnerUnavailable(...)` is true, added to `hiringCostCents(seasonPhase, reliabilityScore)`; it is included in the quoted cost at `:682`.
- `src/farmbench/tools/registry/labor.ts:311` — `hire_worker`; `assign_task` is available through the labor registry and named as a rejection alternative in `dispatcher.ts`.
- `src/farmbench/tools/registry/delegation.ts:125,276-278` — `delegate_work_order`; `:29-31` `assign_report`; `:69-71` `verify_task`.
- `src/farmbench/engine/labour-management.ts:44` — `resignationRisk` present; market-depth helpers at `:574,674,796-802`.

## Assessment

The premium is a named constant, applied once, visible in the cost quote — matching "applies once and is visible". `assign_report` to a foreman is in the delegation registry. No finding specific to this stage.
