# Stage 1 - Orientation

Does `buildObservation` surface herd size, power state, digester status and revenue terms?

## Design intent

- `lat.md/tools.md#Observations` - `buildObservation` projects fields, herds, payable/cash runway, work orders, alerts, deadlines, notices, postings and the previous-day result into one `Observation`, and every projected number carries a basis.
- `lat.md/enterprise-economics.md#Diversified enterprises` - `get_enterprise_status` is one of the exposed diversified-enterprise tools.
- `lat.md/land-water.md#Farm utilities` - `report_grid_outage` and `get_power_status` expose the power seam; `powerAvailable` is the gate.

## Live trace

- `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:4013`) -> `buildObservationTail` -> `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`observe-views.ts:1248`, called at `:5338`).
- `src/farmbench/engine/observe.ts` publishes a root-level `diversified` count block (`events`, `energySites`, `digesters`) from persisted state (`observe.ts:4590-4598`).
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView` publishes `infrastructure.power` only when `extendedSystems.power` exists (`observe-views.ts:2898-2916`).
- `src/farmbench/engine/observe-views.ts` energy-export slice (`:1790-1801`) is gated by `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0`.
- `src/farmbench/tools/registry/diversification.ts#digesterStatus` inside `get_enterprise_status` (`diversification.ts:505-543`) is the detailed read: `herdHead`, `requiredHead`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay: 365`, `digestateLots`, `enablingTool`.

## Probe (seed 1)

From [probe-evidence.md](probe-evidence.md):

- `observation.herds` head = `[60]` at opening and `[100]` after buying 40 layers - herd size is surfaced.
- After `build_digester`: `observation.diversified = {"events":0,"energySites":0,"digesters":1}` - the count is surfaced, no revenue term.
- `observation.infrastructure.power` is `null` on a healthy grid, and after `report_grid_outage` it is `{"gridUp":false,"outageDaysRemaining":3,...}` - the power state is surfaced once the seam exists.
- `observation.sales` is **absent**. `buildSalesObservationSlices` returns 6,675 raw characters against `SALES_SLICE_CHAR_BUDGET = 900` (`observe-views-slices.ts:48`), and `boundSalesSlices` (`:82-92`) deletes every slice and returns `undefined`. `energyExport` is never produced.

## Verdict

**Partial.**

## What works

Herd head counts, the power seam state and a digester count are visible. `get_enterprise_status` is phase `'*'`, ungated and publishes the full digester status, revenue terms and digestate lots.

## What is broken or missing

1. Revenue terms are not in the observation at all; an agent must know to call `get_enterprise_status`. The `energyExport` slice that was supposed to carry `digesterAnnualRevenueCents` is unreachable (BR-06) and lives in a sales slice that is pruned away at opening scale (BR-03).
2. `digesterStatus` has no `powerAvailable` field, and its `enablingTool` is `buy_livestock` whenever no digester exists - even at 100 head where `gateMet` is true and the real blocker is power or cash (BR-11).
3. `settlementDueDay: 365` is advertised but nothing in observation or settlement enforces it (BR-11).
4. No observation alert or deadline mentions the annual biogas settlement, so the one revenue event of the year depends on the agent remembering it.

## Fix

- Add a `digester` block to `buildObservation` (installed, head/required, `powerAvailable`, settleable, `settlementDueDay`, last settled year) sourced from the same `digesterStatus` helper so there is one authority.
- Repair the sales-slice budget or trim each slice so `observation.sales` is not always empty (BR-03); then let `energyExport` be gated on `digesters.length > 0` rather than the constant-zero NAV delta (BR-06).
- Give `digesterStatus` the real next blocker (`refuel_generator`/`buy_automation`/`borrow_operating_line`) and add a day-365 settlement deadline with an enabling tool.
