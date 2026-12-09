# Frost protection, winterisation and burst pipe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-05-frost-and-winterisation.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The frost, winterise and burst tools exist and the weather card shows a 7-day outlook in Manual, but there is no frost-watch card, protection dialog, morning report, winterisation checklist or burst banner.

## What the prompt asks for

- Make frost a forecast-and-decision loop: tonight's low, crops at risk, expected stand loss and priced protection.
- Make winterisation a dated obligation: day-280 deadline, per-line status, cost, crew and consequence if missed.
- Make a burst pipe a visible emergency with a cost, a window and a repair path.
- Keep hazards recoverable: every warning names what happened, what it blocks and what to do next.
- Teach that protection is limited per night, so fields must be prioritised.
- Provide a frost-watch card, protection dialog, morning report, winterisation panel, burst banner and history.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frost forecast and crops at risk | partial | partial | no | Hud shows today's low/high/rain only (`src/_astro/src/game/view-model.ts:139-152`); Manual `WeatherCard` shows a 7-day outlook and work windows (`src/_astro/src/components/play/weather-card.tsx`) |
| Protect from frost | no | partial | no | `manage_water_ops action=frost` (`src/farmbench/tools/registry/water-operations.ts:106`) is a specialist tool in More tools |
| Protection capacity per night | no | no | no | No capacity projection in the client |
| Morning frost report | no | no | no | No report component; only engine events/alerts |
| Harvest early | partial | partial | no | `Harvest a field` is a Guided chore (`src/_astro/src/game/action-catalog.ts:101-110`); no maturity warning |
| Winterisation deadline and status | no | partial | no | `get_winterisation_status` (`src/farmbench/tools/registry/infrastructure.ts:540`); `manage_water_ops action=winterise` (`water-operations.ts:255`); only an overdue alert (`src/farmbench/engine/observe-alerts.ts:1162-1180`) |
| Burst banner and repair | no | partial | no | `repair_burst_pipe` (`infrastructure.ts:600`); burst state is an alert line, not a banner |
| History of frost, winterisation, repairs | no | no | no | Local journal only (`src/_astro/src/game/language.ts:132-153`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Frost is not a watch.** Guided Farm has no frost card; the Hud weather line only shows today's numbers (`view-model.ts:139-152`), and the frost risk computed in `infrastructure.winterisation` (`forecastMinC`, `freezeRiskTonight`, `observe-views.ts:1910-1925`) is never projected.
- **No protection planning.** `manage_water_ops` is a raw specialist form with an `action` text field and free-form field id; there is no list of tender fields, no capacity meter and no expected-loss preview.
- **Winterisation is reactive.** The player sees the deadline only when it is already overdue; there is no countdown chip, per-line checklist or receipt.
- **Burst is a log line.** `repair_burst_pipe` is a tool form with no affected field, cost, countdown or "irrigation blocked" state in the UI.
- **No morning report.** The result of a frost night is only visible indirectly through stand state and the journal code.
- **Skipped decisions vanish.** There is no way to record `accept the risk`; only the absence of an action.
- **Weather work windows are Manual-only.** `spray`, `harvest` and `outdoor` statuses exist in the weather payload but are rendered only by `WeatherCard` in Manual.

## Proposed UX

- **Frost watch card** in Guided Farm's Weather group, shown when `forecastMinC <= 2`:
  - Header: `Tonight: 1 °C · 6 h below freezing`, a risk band (`Low`, `Watch`, `High`) with icon + word.
  - Rows per field: field, crop, stage, hardiness (`tender` / `hardy`), risk band, and a checkbox `Protect`.
  - Footer: `You can protect 2 of 3 fields tonight` with a capacity meter, total cost and `Review protection`.
- **Protection dialog:** selected fields, cost each, total, expected loss reduced, remaining capacity, and `Protect` / `Accept the risk`. Accepting records the decision in the journal with a reason.
- **Morning frost report** in the journal/inbox: per field `protected`, `untouched` or `hit`, the stand assessment and the cash total. It stays available from the Frost history.
- **Winterisation panel** on the Water card from late summer: `Deadline day 280 · 46 days left`, a progress bar, a row per line (`yard hydrant`, `pivot 1`, `field line 3`) with `done` / `not started` and cost, and `Winterise all` with a confirmation receipt.
- **Burst banner** pinned above chores: `Field 3 irrigation burst - blocked. Repair 24,000¢ · 17 days left` with `Repair now` and `Inspect`.
- **Primary flow:** (1) the frost card appears in the afternoon forecast; (2) the player opens it and sees which fields are tender; (3) they select two and read the cost and loss reduction; (4) confirm; (5) the morning report lands in the journal; (6) in autumn the winterisation panel replaces it, and a missed winterisation produces the burst banner.

## Data and server needs

- Project `infrastructure.winterisation` into `TurnContext`: `deadlineDay`, per-field `winterised`, `overdue`, `daysUntil`, `burstActive`, `burstUntilDay`, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`.
- Project per-field frost inputs used by the engine: overnight low, hours below freezing, crop hardiness, tender stage, stand value and protection capacity/cost.
- Return structured frost-protection results (`fieldsProtected`, `costCents`, `lossReducedCents`, `capacityUsed`) from `manage_water_ops action=frost`, and add a `skip` action that records the accepted risk.
- Add an inbox receipt for the morning report and winterisation, and a deadline entry with `enablingTool: 'winterise_irrigation'`.
- Render weather `workWindow` in Guided Farm too, not just Manual.

## Accessibility

- Keyboard path Weather card -> frost dialog -> field checkboxes -> confirm; focus is trapped and returned.
- Risk bands use words and icons as well as colour; temperatures carry `°C` and a "below freezing" label.
- Costs use units and tabular figures; the capacity meter has a numeric label.
- Reduced motion: no frost animation; the morning report is a list.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can protect a field from frost during the tutorial without reading JSON or a tool name.
- [ ] The forecast, fields at risk and cost are shown before confirming.
- [ ] Protection capacity per night is visible and enforced.
- [ ] The morning report says which fields were protected and which were hit.
- [ ] Winterisation has a visible deadline, a checklist and a receipt.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.
- [ ] A skipped action is recorded with the accepted risk.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Frost probability, crop hardiness and stand-loss risk are engine calibration.
- Protection cost and risk reduction are engine values; the UI displays them.
- The winterisation deadline day and burst seeding are engine rules.
- Repair cost and repair-window length are engine constants.
- Insurance and NAV effects of frost losses are engine scoring.
