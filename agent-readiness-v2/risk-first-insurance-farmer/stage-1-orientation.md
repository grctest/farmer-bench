# Stage 1 — Orientation

Can a defensive agent see the payable wall, event/forecast notices, claim windows and the names of the tools that enable risk action before it is too late?

## Intended behavior (design docs)

`lat.md/simulation#Phase clock` and `lat.md/tools#Observations` define four phases per day and say `buildObservation` projects cash flow, alerts, deadlines, notices, opportunities and NAV. `lat.md/finance#Obligations, tax, and bankruptcy` says the same payable items feed `Observation.cashFlow` every round and a high-severity `finance` alert fires when payables exceed cash. `lat.md/events-markets#Events` and `lat.md/weather#Work windows` supply event and work-window notices; `lat.md/tool-catalog#Info, compliance, and systems` lists the `get_*` discovery groups, and `lat.md/tools#Observations` says opportunities carry `tool`, `label` and `requires`.

## What works now

- `get_insurance_status`, `get_upcoming_obligations`, `get_events`, `get_notices`, `get_climate`, `manage_work_windows`, `manage_markets` and `get_profit_levers` are registered and reachable. Seed-1 probe: `get_insurance_status` returned an empty policy list on day 1 and `get_upcoming_obligations { horizonDays: 30 }` returned the lease-rent payable (`450,000¢`, due day 1).
- `buildObservation` computes the payable/cash-runway view from `upcomingObligationItems(state, 14)` and emits a high-severity alert naming `project_cash_flow` (`src/farmbench/engine/observe.ts:795`, `:827`).
- **Partially fixed since v1:** the deadline list now includes state-backed insurance terms. `buildObservation` pushes `insurance_sales_closing`, `insurance_acreage_report` and `insurance_premium_due` deadlines for every policy on a 60-day horizon (`src/farmbench/engine/observe.ts:1319-1341`; `lat.md/tools#Observations`). A probed enrolled policy therefore exposes days 74/196/227 to the agent without an extra tool call.
- Incident alerts are merged into the observation (`src/farmbench/engine/emergency-response.ts#incidentAlerts`), and opportunities are bounded to four with prerequisite tool names (`lat.md/tools#Observations`).

## What is broken or missing now

1. **The discovery catalog still omits the entire risk loop (RF-8, still-open).** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:15-142`) names crop, storage, precision, programs, plan, herd, bees, health, processing, diversification and automation levers — but no `enroll_insurance`, `report_crop_loss`, `appeal_insurance_denial`, `claim_prevented_planting`, `claim_disaster_aid`, `open_incident`, `renew_non_crop_policy` or `project_cash_flow`. Both `get_profit_levers` and `Observation.opportunities` read this catalog, so an agent asking "what can I do about this risk?" is never pointed at a risk tool. (The v1 sub-claim that the `programs` lever said "pays nothing this season" is no longer true; it now reads `requires: 'filed documents'` at `:77-81`.)
2. **Claim-window deadlines are still absent (RF-5, still-open).** `observe.ts:1319-1341` carries the three insurance *calendar* deadlines but not the 72-hour notice clock, the Dec 10 hard cutoff, the 60-day appeal evidence window, the non-crop renewal/lapse day or the disaster-programme day-336 cutoff. The agent must know these from docs or source.
3. **Notice flood can hide critical notices (RF-10, still-open).** `statusNoticesNight` posts a standing `NON_CROP_INSURANCE` notice every night once `extendedSystems.nonCropInsurance` exists (`src/farmbench/engine/finance/compliance-night.ts:286-301`), and `buildObservation` caps notices — so a genuine `INSURANCE_CLAIM_BLOCKED` or `NON_CROP_LAPSED` notice can be evicted.
4. **Domain rejections look like harness faults (RF-11, still-open).** `toolStatusForCode` (`src/farmbench/tools/registry-types.ts:260-274`) maps only boundary/canonical codes to `rejected`; claim codes such as `CLAIM_LATE`, `CLAIM_DENIED`, `APPEAL_DENIED` and `DISASTER_PREREQUISITE_MISSING` are handler codes in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:103,116,117,129`) but not canonical/boundary codes, so they surface as `error`.
5. **Reflection still rejects reads (RF-16, still-open).** `availableToolsForSession` filters to memory, `end_day` and `reflect` in reflection (`src/farmbench/runner/dispatcher.ts:388-398`), so `get_upcoming_obligations` or `get_incident_status` returns `PHASE_NOT_ALLOWED` after a posting until `end_day` resolves it.

## Exact fixes

- Add a `risk` family to `PROFIT_OPPORTUNITIES` naming `enroll_insurance`, `report_crop_loss`, `appeal_insurance_denial`, `claim_prevented_planting`, `claim_disaster_aid`, `open_incident`, `renew_non_crop_policy` and `project_cash_flow` with accurate `requires` strings.
- Extend `buildObservation`'s deadline builder with `claimLossDay + 3`, `lossDay + 60`, `RMA_DEADLINES.dec10CutoffDay`, decoded non-crop `renewalDay` and the day-336 disaster cutoff, with `enablingTool` names.
- Emit `NON_CROP_INSURANCE` only on enrollment/renewal/lapse transitions, or drop the standing notice and rely on `get_insurance_status` (`compliance-night.ts:286-301`).
- Add a `DOMAIN_REJECTION_CODES` set in `tool-codes.ts` and map it to `rejected` in `toolStatusForCode`, preserving `error` for harness faults (`lat.md/error-model#Tool result codes`).
- Allow read-only tools in `availableToolsForSession` during reflection, or state the `end_day` resolution in the provider cheat-sheet.

## Fixed-seed evidence (seed 1)

`get_insurance_status` and `get_upcoming_obligations` both returned data; an enrolled policy exposed `salesClosingDay: 74`, `acreageReportDay: 196`, `premiumDueDay: 227`; `get_profit_levers` returned a lever list with no risk tool; `claim_disaster_aid` returned a domain code through a result whose status is derived by `toolStatusForCode`.
