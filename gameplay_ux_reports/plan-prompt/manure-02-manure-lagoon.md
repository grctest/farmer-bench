# Manure lagoon - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/manure-02-manure-lagoon.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the lagoon appears as a real storage card with a fill gauge, days-to-full estimate, its own overflow fine and freeboard, and the hub carries compliance and penalty history; but there is still no spill forecast, no construction-review notice, no pump verb, and the spread sheet cannot bound a volume by the lagoon, by a pump or by the field's agronomic cap. Since the previous report, the shared action dialog now ends in a receipt with `Do another` (`action-dialog.tsx:492-505,1043-1133`) and the `manage_manure` status read exposes `haulsThisYear`/`haulLimitPerYear` (`registry/manure-storage.ts:249-252`), but neither reaches the lagoon card. This run adds: the card never says the lagoon fine is the largest - only the comparison table does (`manure-desk.tsx:365-367`); `Full in 365 days` can be a sentinel when inflow is unknown (`manure-storage.ts:718-721` printed at `manure-desk.tsx:273`); the storage picker shows an id and a fill percent but no stored kg (`manure-spread-wizard.tsx:249-254`); and the winter line has no reopening date because it only echoes field text (`manure-plan.ts:457-469`).

## What the prompt asks for

- Make the lagoon feel large but not infinite: capacity, inflow, level and a spill forecast.
- Show that its overflow fine is the largest of any storage - a spill is a headline event, not a rounding error.
- Teach the pump-and-haul rhythm and the land needed to take the volume.
- Make construction review a real gate: cross 1,000 animal units and a review is required, with a notice that maps to a filing action.
- Gate spreading with setbacks and the winter ban.
- Keep compliance visible: MMP status, fees, deadlines and the next action.
- Guided Farm: a Lagoon card with a level gauge and spill forecast, a pump suggestion, an inbox card when the level rises, a construction-review notice card.
- Manual: More tools > Manure; Records > Barn and Compliance.
- AI cockpit: the model's pump, spread and filing decisions with the level and cash consequences.
- Controls: a bounded pump volume defaulted to what the field can take at the cap, a spread rate bounded by the field cap, kg/tonne units with hover conversion, a picker that preselects a field that passes setbacks and is not in the winter ban.
- Screens: a wide gauge with a red band, a seven-day forecast strip with the pump action beside it, a spread dialog, a construction-review card, a compliance card, an empty state.
- Feedback: level drop and nutrient rise after a pump, the fine posted on a spill, a receipt, and a deal visible before commitment with the projection and the settled level kept distinct.
- Accessibility: number plus word on the gauge, forecast as sentence and table, labelled setback list, kg/tonnes/gallons on hover, reduced motion, keyboard path, 360 px stacking, axe-clean gauge names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lagoon card: gauge, capacity, %, days to full, fine, condition | partial | yes | partial | The shared `FacilityCard` (`manure-desk.tsx:238-324`) renders gauge `263-267`, level line `268-272`, `Full in N days (estimate)` `273`, fine `274`, freeboard/condition `275-278`; facility view `protocol.ts:2904-2917`; kind data `manure-storage.ts:89-93` |
| Overflow fine shown as the largest | partial | yes | no | The card prints the kind fine (`manure-desk.tsx:274`); only the comparison table appends `the largest manure fine in the game` for lagoons (`365-367`); lagoon fine `$180.00` from `manure-storage.ts:91` |
| Wide level gauge with a red band at the top | partial | partial | no | `MetricGauge` draws a plain progress bar with optional min/target markers only (`game-ui.tsx:138-207`); there is no red band or spill line |
| Seven-day spill forecast strip | no | no | no | Declared not published: `The engine publishes days-to-full as an estimate, not a daily level projection` (`manure-desk.tsx:377-380`); only `daysToFull` exists (`manure-storage.ts:704-722`) |
| Pump action beside the forecast | no | partial | partial | There is no manure `pump` verb; `manage_manure` supports register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:120-369`), and field return goes through the spread wizard's `apply_manure` (`manure-spread-wizard.tsx:65`) |
| Pump volume bounded by lagoon or pump, defaulted | no | partial | - | Amount is `min 1, max 500` tonnes (`manure-spread-wizard.tsx:257-270`); the storage select is optional and defaults to the first (`54-56`) |
| Construction-review notice at 1,000 AU | no | no | no | `Not published · Construction review` (`manure-desk.tsx:844-847`); the engine has the 1,000 AU rule and a $250 penalty (`manure-management.ts:148-150`; `compliance.ts:574-577`), and `file_report` accepts `construction_review` (`registry/compliance.ts:514-550`) |
| Compliance card: MMP, fee, deadline | partial | partial | no | `manure-desk.tsx:722-858`; AU is only at the last filing (`738-741`), the fee quote is not published (`795-798`) |
| Spread gates: setbacks + winter | partial | partial | no | `manure-spread-wizard.tsx:286-356`; distances typed (`291-314`), setbacks not on the field record (`315-320`), winter text only (`344-349`) |
| Empty state naming a lagoon | no | - | - | The empty state offers `A stockpile is the cheapest start` (`manure-desk.tsx:413-415`); no lagoon guidance |
| AI cockpit: pump/spread decisions with level and cash | - | - | no | Manure tools are grouped by domain with no quantities (`decision-trace.ts:5-102`); the panel shows call labels and rejections (`decision-trace-panel.tsx:143-159`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No forecast, only a point estimate.** The card shows `Full in N days (estimate)` (`manure-desk.tsx:273`) but no seven-day strip, no inflow figure and no `spill in 9 days at this inflow` sentence; the view itself says the engine publishes no daily projection (`377-380`).
- **(new) The estimate can be a sentinel.** `daysToFull` returns `365` when daily inflow is unknown or zero (`manure-storage.ts:718-721`), and the card prints it exactly like a forecast (`manure-desk.tsx:273`); the lagoon reads `Full in 365 days` instead of `forecast not available`.
- **Construction review is invisible.** The AU rule exists in the engine (`manure-management.ts:148-150`) and the filing action exists (`registry/compliance.ts:514-550`), but the desk prints `Not published` (`manure-desk.tsx:844-847`) with no deadline and no `Prepare report` button.
- **No pump verb or pump dialog.** The player spreads manure through a generic field form; there is no lagoon-specific volume control, no pump capacity, and no default of `largest volume the selected field can take at the cap` (`manure-spread-wizard.tsx:98-101,257-270`).
- **The lagoon is not distinguished from a pit in the flow.** Same `FacilityCard`, same `Spread` button with no facility id (`manure-desk.tsx:318-320`), same wizard defaults (`manure-spread-wizard.tsx:54-56`).
- **The storage picker does not read as a storage.** It lists `id · fill%` only (`manure-spread-wizard.tsx:249-254`): no kind, no stored kg, no capacity, so a player cannot tell a nearly full lagoon from a nearly empty pit or judge whether the load fits.
- **The spill is only a fine line.** The engine caps the level, charges the fine once per mark and writes `MANURE_OVERFLOW` (`manure-storage.ts:590-617`), but the card has no `spill line`, no post-spill report and no level history.
- **The largest-fine consequence is not on the card.** The lagoon card prints the amount (`manure-desk.tsx:274`), but the sentence that makes it a headline event lives in the compare table (`365-367`), one layer away from the gauge the player watches.
- **The empty state teaches the wrong first storage for a large herd** (`manure-desk.tsx:413-415`).
- **The gauge lacks its band and its word as the name.** The visible sentence is `... · 82% - nearly full` (`268-272`), while `MetricGauge`'s accessible name is only `${facility.label} fill` (`game-ui.tsx:190-191`).
- **No inbox card and no pump suggestion.** The engine's near-capacity alert (`manure-storage.ts:1185-1196`) reaches the Journal alerts tab (`journal-panel.tsx:74-76,152-158`), the WasteBoard (`manure-desk.tsx:860-1146`) and a generic `Manage manure` suggestion with no action id (`suggestions.ts:412-429`), not a guided pump/haul card.
- **(new) Winter has no reopening date.** The dialog prints whatever winter text the field carries (`manure-spread-wizard.tsx:344-349` via `manure-plan.ts:457-469`); it cannot say when spreading reopens, and the engine still allows the act with reduced efficacy and a recorded violation (`registry/manure.ts:499-515`).
- **(new) `Apply anyway` is a violation shortcut** one checkbox below the block reason (`manure-spread-wizard.tsx:357-373`).
- **(fixed) There is a receipt now.** Pump/spread/haul/turn open the shared `ActionDialog`, which ends in a receipt stage with a tool receipt, outcome banners and `Do another` (`action-dialog.tsx:492-505,1043-1133`); the remaining loss is that the spread wizard closes itself before the form (`manure-spread-wizard.tsx:147-148`), so the lagoon choice and level-after are not kept in the wizard.
- **Header aggregation mixes units.** Stored volume sums the first `/volume|stored/i` field across records without a unit check (`manure-desk.tsx:1161-1170,1222-1226`).

## Proposed UX

- **Lagoon card** with a wide gauge and a red spill band at 100%, the settled level as text (`492,000 / 600,000 kg · 82% - nearly full`), `Inflow ~1,800 kg/day`, `Spill in ~9 days (estimate)`, `$180.00 fine - the largest manure fine in the game` stated once, and freeboard/condition.
- **Forecast strip** under the gauge: seven small day marks with a sentence `At this inflow you spill in about 9 days` and a `Pump` button beside it; the strip is labelled a projection, the gauge a settled number, and an unknown inflow reads `forecast not available`.
- **Pump sheet**: field picker (passing fields first, blocked fields visible with the reason), volume bounded by `min(lagoon stored, pump capacity, field cap × acres)`, defaulted to that bound, in kg with a tonnes conversion; gate rows for water/well, house and winter; then level before/after, cost, nutrient credit and `Pump`.
- **Construction-review card** when AU crosses 1,000: `1,000 animal units reached - construction review required`, the deadline in days, the $250 penalty if overdue, and `Prepare report` opening `file_report` with `report_type: construction_review`.
- **Compliance strip** in the hub header: `AU 420/500 (at last filing)`, `MMP filed`, `annual fee $X (min-max)`, `next deadline`, one action.
- **Empty state** that describes the choice: `No manure storage yet. A lagoon suits a large herd that can pump and has land for the volume; a stockpile is the cheapest start.`
- **Inbox card** at 80% or a forecast under a week: `Lagoon 82% - spill forecast 9 days`, with `Pump now` and `View storage`.
- **In-dialog receipt** after a pump: litres/tonnes moved, kg N credited, cost, level after, field, `Do another`, `Done`.
- **AI cockpit** card: the level before/after, the field, the reason, the cost and the nutrient credit of each pump decision.

## Data and server needs

- Publish a bounded daily inflow or level projection so the forecast can be honest; today only `daysToFull` is projected (`manure-storage.ts:704-722`), and the desk says the daily projection is not published (`manure-desk.tsx:377-380`).
- Add construction-review status, threshold, deadline and penalty to `ManureDeskView.mmp` (`protocol.ts:2974-2995`) from `manureManagementStatus` (`manure-management.ts:204-325`).
- Project per-field setback inputs (`distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`, `waterClass`, `permanentVegetatedBufferFt`) into `TurnContext.fields`; only the first field's water distance reaches the spray label check today (`observe.ts:376-401`; `registry/manure.ts:559-576`).
- Publish a pump/transfer capacity and a per-field agronomic cap so the volume bound is real, not `max 500` in the wizard (`manure-spread-wizard.tsx:257-270`).
- Return the overflow notice and fine as a typed history row (day, kg spilled, cents) instead of only a notice code (`manure-storage.ts:590-617`).
- Expose the haul limit in the hub, not only in the `manage_manure` status payload (`registry/manure-storage.ts:249-252`).
- Keep inflow, fine and thresholds engine-side; the UI displays them.

## Accessibility

- The gauge's accessible name must be the visible sentence, including the percent and the word; today `MetricGauge` names it `${facility.label} fill` (`game-ui.tsx:190-191`).
- The forecast needs both a sentence and a table, reachable by arrow keys; colour alone never marks `spill`.
- The pump sheet should focus the field picker, close on Escape with a discard guard, and return focus to the `Pump` button; today the wizard is an inline `<section>` (`game-flows.tsx:261-263`) rendered by `ChoreWizard` (`chore-wizard.tsx:41-75`).
- Setback results need a labelled list as well as map rings; kg, tonnes and gallons-equivalent on hover; tabular figures.
- Reduced motion stops the liquid animation while the level text updates; the current gauge has no animation, so text already carries the state. At 360 px the card stacks gauge, forecast and pump action with 44 px targets and no horizontal overflow.
- Hub tabs need roving tabindex and arrow keys (`manure-desk.tsx:1287-1305`), as the Settlement desk has (`settlement-desk.tsx:246-264,383-388`).

## Player mental model and learnability

- **Prerequisites:** the student has run a pit or read the haul lesson, and understands a store fills from the herd every day.
- **Likely misconception:** a big lagoon is a big safety margin. The card states once, beside the gauge, that a lagoon overflow is the largest manure fine in the game.
- **First success:** read the forecast, pump one field, and watch the level and the field nutrient card move together.
- **Teaching order:** the level gauge and forecast, pumping and spreading, the construction-review threshold, then the MMP.
- **Safe practice:** every refusal leaves the lagoon unchanged and names the next valid action.

## Usability risks

- **Waiting for the gauge to look full instead of reading the forecast** - prevention: the strip states `at this inflow you spill in 9 days` with the pump action beside it; recovery: the spill report explains what happened. Today a sentinel `365` can read as a safe year (`manure-storage.ts:718-721`).
- **Missing the construction-review threshold** - prevention: the notice appears at 1,000 AU with a deadline and `Prepare report`; recovery: a late filing shows the specific rejection.
- **Spreading into the winter ban or a setback** - prevention: gates are listed and disable confirm; recovery: `Store until spring` or another field. Today the winter gate does not disable (`manure-spread-wizard.tsx:114-118,344-349`).
- **Treating the forecast as exact** - prevention: the strip is labelled a projection and the gauge is the settled number; recovery: the level history shows what actually moved.
- **A disabled Pump with no visible reason** - prevention: `No field is open: winter ban until spring` beside the button, with `Store` and `View forecast` still offered; recovery: the next valid action is one click away.
- **A forecast read as zero risk when unknown** - prevention: `forecast not available` rather than `no spill`; recovery: the gauge and history remain visible.
- **A pump sheet that traps the player** - prevention: Escape closes with a discard guard and the draft survives on the card; recovery: `Resume draft`.

## Emotional experience and pacing

- **Before:** confidence from the lagoon's size, tinged with the knowledge it can spill.
- **During:** steady management - watch, pump, spread, keep the file tidy.
- **After:** security when the level is low and the compliance card is calm; honesty when a spill costs real money.
- **Peak and ending:** stopping a forecast spill with one pump is the peak; filing the annual report is the ending.

## Juice and feedback moments

- **Pump confirm** (level 2): the level gauge falls and the field nutrient card rises in the same beat; reduced motion: both numbers update together; sound: pump motor, opt-in.
- **Forecast turns red** (level 1): the strip changes to a warning sentence with the pump button, never a flashing alarm; reduced motion: same; sound: none.
- **Construction-review notice** (level 1): the card slides into the inbox with the deadline and the filing action; reduced motion: static card; sound: none.
- **Spill** (level 2): the gauge settles at the spill line and the fine posts; reduced motion: static fine line; sound: none.

## Open questions

- At what level should the pump suggestion first appear, and does an early suggestion train the player to ignore it?
- Is the construction-review threshold understood without an animal-unit primer on the card?
- Does the lagoon's size make a student complacent in the tutorial, and should the tutorial start with a near-spill?

## Acceptance criteria

- [ ] A student can register a lagoon, pump, spread and file without reading JSON or a tool name.
- [ ] The level, days to full and overflow fine are visible before a spill.
- [ ] The construction-review threshold produces a notice with a filing action.
- [ ] Setbacks and the winter gate are shown before every spread.
- [ ] Pumping reconciles the lagoon level with the field nutrients.
- [ ] A spill posts one fine and stays visible in the journal.
- [ ] A refused action changes nothing.
- [ ] No raw tool name, field id or storage id appears on the lagoon card or the pump dialog; entities are pickers with labels.
- [ ] The pump volume and spread rate are bounded, unit-labelled and defaulted, and the spill forecast is visually separated from the settled level.
- [ ] The deal - level after, cost, nutrient credit, gates - is visible before confirming, and a pump ends in an in-dialog receipt.
- [ ] A keyboard-only player can pump and spread, and the 360 px card has no horizontal overflow with an axe-clean gauge whose name matches its visible text.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine, inflow and compost shares are engine constants.
- Construction-review thresholds, MMP fees and penalty rules are server-side compliance.
- Setback distances, winter dates and nutrient effects are engine rules.
- A field-scout facility read is not exposed today; the UI shows the barn card until it is.
