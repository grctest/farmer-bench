# Stage 1 — Orientation (no crew view)

## Intended behavior (lat.md)

`lat.md/tools.md#Observations` says `buildObservation` projects fields, herds, owner work capability when an injury is active, a 14-day payable/cash-runway view, work orders, alerts, deadlines, notices, postings, and the previous-day result into one `Observation`; a bounded `opportunities` list (up to four) carries `id`/`tool`/`label`/`requires`, and a `paused_operator` machine-breakdown order surfaces an alert naming `repair_machine` and `activate_work_order`. `lat.md/community-welfare.md#Owner work capacity` says the dispatcher blocks owner-only tools in `blockedCapabilities` with alternatives. `lat.md/machinery-labor.md#Labor` says a fresh farm gets a `crewHint`; `lat.md/finance.md#Obligations, tax, and bankruptcy` says the payable wall is in every round's `cashFlow`.

## What works now

- The operational backbone is always present: `cashCents`, `finance` (debt/operating line/terminal-basis NAV), `fields`, `herds`, `workOrders`, `alerts`, `deadlines`, `notices`, `opportunities`, `allowExternalLabor`, `crewHired`, `crewHint`, and `cashFlow` (`src/farmbench/engine/observe.ts#buildObservation:1135-1259`). Probe confirmed `cashFlow = { horizonDays: 14, payableCents: 450000, overdueCents: 0, runwayDays: null, critical: false }` and 4 opportunities.
- FIXED since v2 — **`crewHint` is now strategy-aware** (`src/farmbench/engine/labour-management.ts#crewStrategyHint:129-141`, used at `observe.ts:1155`). Seed-1 probe: `crewHint = "crew: 0 hired; a solo run is viable — hire_worker and delegation are optional"`. When `runConfig.allowExternalLabor === false`, the hint instead says external labor is disabled and to use owner hours and `rest_until_fit`. This closes v2 S8's standing nudge to hire.
- FIXED since v2 — **the observation publishes the strategy flag** `allowExternalLabor: externalLaborAllowed(state)` (`src/farmbench/engine/observe.ts:1152`; `src/farmbench/engine/labour-management.ts#externalLaborAllowed:124-126`), so a no-hire agent can verify its own constraint.
- The `owner` view, when an injury/lifecycle seam exists, now publishes graded `capacityMultiplier`, `condition`, `expectedRecoveryDay`, and owner-only `alternatives` for a zero-crew farm via `ownerRecoveryGuidance` (`src/farmbench/engine/observe.ts:1218-1252`; `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance:493-520`). Probe with injected severity-2 injury confirmed `alternatives: ['get_owner_status','rest_until_fit','end_day']`.
- Work-order recovery alerts still name `repair_machine` then `activate_work_order` for machine-breakdown pauses (`src/farmbench/engine/observe.ts`, recovery-alert block; `lat.md/tools.md#Observations`).

## What is broken or missing now

1. **No owner-capacity line on a healthy solo farm (residual of S8).** `readiness` is `{ crew: crewReadiness, herdCare }` (`src/farmbench/engine/observe.ts:1209`) and `crewReadiness` is empty with zero workers; the `owner` view is emitted only when an `ownerInjury`/`ownerLifecycle` seam exists (`observe.ts:1218-1252`). The seed-1 probe showed `ownerView=absent` on a healthy farm, so owner hours/capacity still require a separate `get_action_capacity` call.
2. **The owner view still uses binary `laborFactor` and hire-oriented coverage wording (residual of S8/S3).** `observe.ts:1227-1243` sets `laborFactor` to 0/1 and, when coverage > 0, emits `coverageHint: "owner labor reduced; cover X% with hired hands"`. This disagrees with the graded `capacityMultiplier` published alongside it, though the `alternatives` are now owner-only for a zero-crew farm.
3. **Round budget is not in the tool-level observation (NEW-3).** `buildObservation` accepts an optional `rounds` field (`observe.ts:1153`), and the provider prompt passes it (`src/farmbench/providers/prompt.ts:222`), but a plain `get_observation` tool call returned `rounds: undefined` in the probe. The round budget is nevertheless visible on every dispatcher envelope (`roundsUsed`, `roundsLeft`, `phaseClosing`, `ROUND_BUDGET_LOW` advisory — `src/farmbench/runner/dispatcher.ts:192-214,587-620`), so this is an ergonomics residual, not a hard block.

## Exact fixes

- `src/farmbench/engine/observe.ts:1209` (`readiness`): always populate `owner: { hoursBudget, hoursUsed, capacityMultiplier, unavailable, recoveryDaysRemaining }` from `ownerStatusPayload` (`src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload:433`) and from `ownerHoursForState` (`src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState:165`), rather than only when an injury seam exists.
- `src/farmbench/engine/observe.ts:1227-1243`: drop the binary `laborFactor` or derive it from `capacityMultiplier`; when `crewHired === 0`, replace the "cover X% with hired hands" hint with an owner-recovery hint (`rest_until_fit` / `advance_one_day`).
- `src/farmbench/tools/registry/observe.ts#get_observation`: pass a `rounds` option derived from `sessionOperatorTelemetry(session)` (`dispatcher.ts:524-552`) so the tool-level observation matches the provider prompt.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S8, NEW-2, NEW-3), [stage-4](stage-4-daily-life.md).
