# Stage 3 — Breach pricing (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/compliance-trade.md#Application label checks` and `lat.md/scoring.md#NAV and outcomes` require a violation to carry a real financial penalty that reaches cash/NAV, not a notice only.

## Exposed / reachable / functional — wired and working

- `priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach:266-318`) is called from `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:765-774`) with real completion-day weather and the ticket drift multiplier. When breached it records a `spray_drift` violation (`:299-302`) and routes into `applySprayDriftComplaints` (`:303-311`), so neighbours can file real standing-docking complaints.
- `applySprayWorkOrderCore` converts `stopCostHours = SPRAY_STOP_COST_HOURS (2)` into `stopPenaltyCents = hours × SPRAY_STOP_HOURLY_COST_CENTS` (`crop-operations.ts:775-777`), posts a signed ledger entry `crop_protection` debit / `cash` credit (`:807-823`), debits `finance.cashCents` (`:824-831`), and emits a `SPRAY_STOP_BREACH` notice (`:789-806`).
- The nightly compliance sweep calls `recordSprayStopBreachViolations` (`engine/compliance.ts:245-253`, definition `:790-811`), which converts the notice into a dedicated `spray_stop_breach` violation once per field/day — feeding the inspection lottery and future penalties.
- `SPRAY_STOP_COST_HOURS` and the hourly cost are registered constants, not caller-settable; a clean ticket returns state untouched (`spray-ticket-terms.ts:291-297`).

## Broken / missing for an AI agent

- Breach pricing is **after-the-fact** (stage 2): there is no way to stop mid-job without the manual pause tool, so "obeying the stop rule" is an agent discipline encoded as a post-completion surcharge rather than an enforced workflow — the consequence is real, but the stop itself is not.
- The penalty amount is `SPRAY_STOP_COST_HOURS × SPRAY_STOP_HOURLY_COST_CENTS` (provisional) plus seeded drift complaints; it is not tied to yield loss or rebook opportunity cost in a published band, so an agent cannot predict the trade-off from observation.
- The same breach records both `spray_drift` (via `recordViolation` in `priceSprayStopBreach`) and `spray_stop_breach` (from the notice at night), plus possible `SPRAY_DRIFT_COMPLAINT` standing hits — correctly consequential but layered; the result data does not echo a single `penaltyCents` total (only `stopCostHours` is available from the helper).

## How to fix

Add `penaltyCents`, `violationKinds` and `complaintCount` to the spray work-order result data; publish a calibrated band for the rebook cost in `catalog/provisional.ts`; gate the job mid-slice (stage 2) so a compliant agent can avoid the charge entirely, then add a seed-locked compliant-vs-breach NAV counterfactual.
