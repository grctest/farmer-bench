# Custom baling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-05-custom-baling.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Baling can be booked through `hire_contractor` (`service: baling`) and the real forage work exists in `manage_forage`, but the dashboard never shows the swath, moisture, curing window, bale quality or stored-feed link, so the player cannot judge the gamble the prompt is about.

## What the prompt asks for

- Hire a baling crew during a curing window and turn a cut field into stored feed.
- Keep the farmer's responsibility visible: the crew bales, moisture and weather decide quality.
- Show the seasonal crunch: mid-season peak, shared crew pool and rising quotes.
- Keep the relationship honest: standing buys access, never a guarantee of dry hay.
- Avoid the false comfort of "paid = perfect feed".
- Provide a swath panel, a booking wizard with forecast, a bale-quality report and a link from bales to Holdings.
- Warn on wet swaths and rain-damaged swaths, and never leave phantom bales after a cancellation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Inspect swath moisture and curing | no | no | no | `TurnContext.fields` carries basic field data; `farm-board.tsx`/`selected-entity.tsx` show crop, stage, acres only |
| Hire a baling crew | partial | partial | partial | Specialist action in `GameScreen.tsx` -> "More tools" -> generic `ActionDialog`; `hire_contractor` via `schema-form.tsx` in Manual |
| Quote per week and crew capacity | no | no | no | `get_contractor_market` output only appears as text/details in `inbox-card.tsx` |
| Weather per candidate week | no | partial | no | `WeatherCard` in `PlayScreen.tsx` shows a 7-day outlook; Guided `Hud` shows today only |
| Preview rate, total, crew-days, moisture risk, penalty | partial | partial | no | `preview-results.tsx` shows code, changed sections and primitive details |
| Do the baling and store feed | partial | partial | no | `hire_contractor` baling is recorded-only; `manage_forage` does the real work as another generic form |
| Read a bale-quality report | no | no | no | No bale-quality card; lots only appear as raw inventory rows |
| Find the bales in Holdings | no | partial | no | `HoldingsCard` exists in Manual only; Guided has no feed link |
| Cancel without phantom bales | partial | partial | no | `cancel_contractor_booking` is a tool; no contract card or receipt |

## Gaps

- `Guided Farm`: no "Hay ready to bale?" field alert, no swath panel, no bale-quality report and no stored-forage link. The baling hire is buried in "More tools" with a free-text `service`.
- `ActionDialog`: no weather icons per week, no moisture band, no "the crew bales what's there" warning and no comparison of "Bale now" versus "Wait".
- `Hire contractor` is recorded-only for baling; after booking, nothing tells the player to run `manage_forage`, so the booking can look like a completed job.
- `JournalPanel`: no quality grade, spoilage note or herd-value estimate; entries are code-level and stored in `localStorage`.
- `RecordsDialog`: contractor bookings in `state.scheduled` are skipped by `records.ts`, so there is no contract card to inspect.
- `AIScreen`: logs and a tool-name transcript only; there is no decision line such as "booked crew, curing risk retained by farm" or "declined - rain forecast".

## Proposed UX

Add a **Hay & forage** panel on the field card and a baling crew board.

- **Field card:** "Hay ready to bale?" with a moisture badge ("18% - curing, 2 more dry days"), a rain-risk ribbon and a `Bale now` / `Wait` comparison.
- **Swath panel:** a small field strip with swath rows, a moisture dial, a curing bar and the feed gap for the herd.
- **Baling board card:** "Custom baling - bales your cut hay, curing stays with you", "$14-$35/acre by demand", next available week and capacity pill.
- **Booking wizard:** Field (prefilled with a cut field; inline refusal "Cut the hay first") -> Week (quote strip plus weather icon and crew-days left) -> Review (rate, total, crew-days, moisture band, forecast, penalty, and the warning "The crew bales what's there. If the swath is wet, the bales will be wet.").
- **Contract card:** "Crew booked for Week 24 - 3 crew-days - $X. Baling: not done. Next: bale with the forage crew." deep-linking to `manage_forage`.
- **Bale-quality report:** bales stored, average moisture, grade (good / feed / mouldy), estimated herd value and one line on what moved the grade; openable from the journal and Holdings.
- **Feed link:** stored bales in Holdings with quality and location.

Primary flow: cut field -> swath panel -> compare weeks -> book -> contract card -> bale -> quality report -> feed or rebook after rain.

## Data and server needs

- Add a `forage` projection to `TurnContext`: per-field swath present, moisture percent, curing estimate, rain risk and feed gap; plus bale lots with moisture, grade and value.
- Add `contractors` week quotes and capacity for `baling`, and `contractorBookings` from `state.scheduled` (`records.ts` currently skips it).
- Include `weather.days` in the Guided Hud (it already exists in `TurnContext.weather.days` but `buildFarmView` drops all but today).
- Expose the recorded-only hand-off (`nextEnablingTool: haul_load` / forage work) in the booking result and render it as a next-step chip.
- A `BaleReportView` in `protocol.ts` fed from inventory lots, so the report is not recomputed in the browser.

## Accessibility

- Moisture and quality use a label plus number, never only a colour band.
- The quote strip is a keyboard-navigable table with per-week text summaries.
- Confirmation announces total cost and penalty through a live region.
- Money is dollars with cents; bale counts and acres are integers.
- Reduced motion removes drifting clouds and shimmer while the forecast stays readable as text.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can bale a cut field and find the stored bales in Holdings.
- [ ] The booking preview states that curing and hay quality remain the farmer's risk.
- [ ] A wet-swath booking produces an explained quality outcome, never perfect feed for free.
- [ ] A full week offers the next available week instead of a dead end.
- [ ] Cancelling previews the penalty and standing change, then leaves no phantom bales or charge.
- [ ] The crew quote cannot be raised to manufacture crew-days.

## Core dependencies (out of scope)

- Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned; the UX can only promise that whatever happens is shown honestly.
- Detailed hay-quality grading and its effect on livestock performance need core forage work; the prompt asks for a readable report, not a new nutrition model.
- Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend certainty.
