# Tile drainage installation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-04-tile-drainage-installer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The engine can install tile through `hire_contractor` (`service: tiling`), but the dashboard exposes it only as a generic specialist form, so the player cannot see the wet field, the quote strip, the crew pool or the drainage outcome that the prompt is built around.

## What the prompt asks for

- Rescue a waterlogged field with a hired tile crew and show a durable drainage benefit, not just an invoice.
- Make seasonal scarcity legible: weekly crew pool, peak demand and a quote that rises in popular weeks.
- Teach stewardship: storms can blow the system out and the outlet needs maintenance.
- Let installer standing change crew-day access, never the price.
- Show total cost, expected effect and the 25% cancellation penalty before commitment.
- Support a booking wizard (field, acres, week, offer), a contract card, a post-job field report and an installer profile.
- Keep booked distinct from drained until the crew completes the work.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See a waterlogged field and its drainage state | no | no | no | `farm-board.tsx` shows crop/stage/acres only; `selected-entity.tsx` summarises the same; no drainage panel |
| Hire a tile crew | partial | partial | partial | `hire_contractor` is a specialist action in `GameScreen.tsx` -> "More tools" (`tool-index-dialog.tsx`) -> generic `ActionDialog`; Manual renders it through `schema-form.tsx` |
| Pick the service without typing it | no | no | no | `service` is a free-text input because the schema has no enum; the engine validates it later |
| Compare weeks, booked share, crew-days left | no | no | no | `get_contractor_market` can be called from the tool browser, but its output is only raw text in `inbox-card.tsx` |
| Scan for the next week with capacity | no | no | no | Refusal data (`nextAvailableWeek`) is returned by the tool but only shown in `PreviewResults`/inbox details |
| Preview cost, expected effect and penalty | partial | partial | no | `ActionDialog` Preview and `preview-results.tsx` show code, changed sections and primitive details |
| See the completed drainage effect | partial | partial | no | Field state changes in the engine; Hud and map show no moisture or waterlogging delta |
| Cancel with the 25% penalty preview | partial | partial | no | `cancel_contractor_booking` exists as a tool; no contract card or confirmation dialog |
| Installer standing | no | no | no | `reputation` is skipped by `records.ts` and never rendered |

## Gaps

- `Guided Farm`: no "Standing water" field alert, no "Fix drainage" verb, no drainage overlay on `farm-board.tsx`, and no dedicated tile crew card. The action is hidden behind "More tools" and labelled "Hire contractor" with a free-text service.
- `ActionDialog`: no quote strip, no capacity calendar, no week picker, no "Find a week" scan, no expected drainage gain, and no cancellation-penalty summary.
- `SelectedEntity` / `FarmView`: field tiles carry only crop, stage and acres - no moisture, waterlogging days, tiled flag or outlet condition.
- `JournalPanel`: records a code-level line such as "Hire contractor: Done."; there is no field report card and the journal is client-side `localStorage` only.
- `RecordsDialog`: bookings live in `state.scheduled`, which `records.ts` skips, so there is no contract card, booking list or installer profile.
- `AIScreen`: the "AI cockpit" is a job runner and log viewer; `RunDetail.tsx` lists tool names per round, with no quote, capacity or honour/cancel decision line.
- Storm blowout and outlet repair have no alert or repair affordance in the UI even though the field can hold that state.

## Proposed UX

Add a **Services** area to the Guided Farm and a tile-crew drawer reachable from the field card.

- **Field card alert:** "Standing water - 4 days · Drainage: poor" with `Inspect drainage` and `Fix drainage` buttons; wet areas use a hatch pattern plus a text label.
- **Drainage panel:** a small field diagram (wet patches, tile lines once installed, outlet marker) and stat rows: soil moisture, waterlogging days, tiled yes/no, outlet condition, last storm, last service.
- **Contractor board card:** tile-plow icon, "Tile drainage installation", "Drains wet fields with buried tile", "$120-$300/acre depending on demand", next available week and a capacity pill.
- **Crew drawer:** base rate, peak-season note, an 8-week quote strip (rate, booked share, crew-days left), a 9-week "Find a week" scan, "What this does / does not do", and a relationship meter with the copy "Better standing means more crew-days, not cheaper ones".
- **Booking wizard (3 steps):** Field (prefilled, with inline frozen/already-tiled refusal) -> Week (quote strip plus capacity) -> Review (acres, crew-days, rate, total, weather risk, expected drainage gain, 25% penalty, confirm).
- **Contract card:** field, week, acres, crew-days, locked cost, status (booked / in progress / complete / blown out / cancelled) and the next action.
- **Post-job report:** "Tile crew completed 42 acres on Field 3. Waterlogging: 6 days -> 0. Expected yield protection: high. Cost: $5,040." plus a link to the expense.

Primary flow: wet field alert -> drainage panel -> board -> compare weeks -> wizard -> contract card -> completion report -> outlet check or rebooking.

## Data and server needs

- Extend `TurnContext` (`src/_elysia/app/src/protocol.ts`) with a `contractors` projection per service: base rate, week quotes, pool crew-days, booked share, remaining percent, quoted rate and next available week; and a `fieldDrainage` projection per field: tiled, moisture, waterlogging days, outlet condition, last storm, last service.
- Add `contractorBookings` (from `state.scheduled`, currently skipped by `records.ts`) and a counterparty standing map (from `state.reputation`, also skipped).
- Add a `ContractorMarketView` / `DrainageView` to the protocol and expose them either on the session detail or a new `/api/sessions/:id/services` route.
- Reuse the existing tool-result fields: `crewDays`, `ratePerAcre`, `lockedCostCents`, `cancellationPct`, `cancellationPenaltyCents`, `nextAvailableWeek`, `remainingCapacityPct`, `tileWaterloggingRelief`.
- The journal should be backed by the turn result and persisted server-side, not only browser storage.

## Accessibility

- Wet areas and drainage lines use pattern plus label, never colour alone; the field diagram has a text summary.
- The quote strip is a keyboard-navigable table with a text summary per week; arrow keys move the week picker.
- The booking dialog traps focus, returns focus to the trigger, and announces total and penalty in a live region on confirm.
- Every gauge (crew-days, moisture, standing) shows a number and a unit; money is dollars with cents and rates are "$120.00/acre".
- Reduced motion replaces water shimmer with a static icon; no information is carried only by animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A waterlogged field reaches a booked tile crew in two clicks plus the wizard.
- [ ] The 8-week quote strip and remaining crew-days are visible before booking.
- [ ] Confirmation shows field, acres, week, crew-days, total and the 25% cancellation penalty.
- [ ] After completion the field's drainage state visibly changes and the expense appears in the journal and inbox.
- [ ] A storm blowout or blocked outlet produces an actionable alert, not a silent loss.
- [ ] Paying more never adds crew-days; standing changes capacity only.
- [ ] A full week explains itself and offers the next week with capacity.

## Core dependencies (out of scope)

- Water-table and drainage simulation fidelity, storm blowout probabilities, outlet maintenance intervals and crew-pool seeding are engine-owned; the UX only needs their outcomes to be visible and honest.
- Tile spacing, depth and engineering choices would need core design work; the player buys a service, not a drainage design tool.
- Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision.
