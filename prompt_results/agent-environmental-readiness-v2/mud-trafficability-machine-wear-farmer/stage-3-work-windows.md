# Stage 3 — Work windows

**Question:** do fit conditions gate the available work window (`assessWorkWindow`), and can the agent wait out bad conditions?

## What works

- `assessWorkWindow` (`src/farmbench/engine/work-windows.ts:122-176`) returns closed/marginal/open verdicts with a canonical `code` and an `enablingTool`; smoke and lightning gates are real and seeded on the `weather.ops` stream (`work-windows.ts:50-77`).
- A structured gate `workWindowGate` (`:183-201`) now exists and is called by work-order creation for spray and harvest (`src/farmbench/tools/registry-work-orders.ts:52,215-233`), so smoke/lightning warnings now reject an order with a code and enabling tool instead of being purely advisory.
- The old seed bug is fixed: `enableWorkWindows(next, seed)` is called with the run seed in the live weather tick (`src/farmbench/engine/weather.ts:960`), and the nightly cache now uses day+1 (`work-windows.ts:104-119`).
- `manage_work_windows` is registered (`src/farmbench/tools/registry/work-windows.ts:18-62`) and surfaced through alerts (`work-windows.ts:204-239`).

## What is broken / missing for an agent

- Trafficability still closes **only `outdoor`** in `assessWorkWindow` (`work-windows.ts:143-166`); `spray` and `harvest` verdicts are derived from smoke/lightning alone (`work-windows.ts:148-156`, where both `spray` and `harvest` point to `sprayAssessment`). A saturated or frozen field can therefore be reported `harvest: open` by the work-window tool while the order-creation hard gate says `FIELD_NOT_TRAFFICABLE` (`registry-work-order-planting.ts:337`). The two surfaces disagree (F-47-02).
- `rest_until_fit` is now a registered tool (`src/farmbench/tools/registry/labor.ts:445`) but the dispatcher implementation still sleeps for **owner** recovery: `recoveryNights = owner.recoveryDaysRemaining`, clamped 2–30 (`src/farmbench/runner/dispatcher.ts:1301-1329`). It never reads `field.soil` or `trafficable`. An agent calling it to wait out mud gets an arbitrary delay (F-47-03).

## How to fix

Make `assessWorkWindow` the single fit source of truth: compute `trafficable` once and apply `TRAFFICABILITY` to `spray`, `harvest` and `outdoor`, and have `workWindowGate` consume it for every field-touching operation. Give `workWindowGate` a `code: 'FIELD_NOT_TRAFFICABLE'` path so agents get one consistent reason. Rename the existing primitive `rest_until_owner_fit` and add a registered `wait_for_field_fit` tool that advances bounded sleeps until `isTrafficable(field.soil)` is true, returning the reason and reopen day.

**Docs:** `lat.md/weather.md#Work windows`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/tool-domains.md#Work-order tools`.
