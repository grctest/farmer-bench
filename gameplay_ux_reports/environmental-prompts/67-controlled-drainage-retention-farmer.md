# Controlled drainage retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine already prices a controlled outlet's bounded retention (35% rising to a 60% cap), the 0.25 blocked-outlet derate and the trafficability gain, and publishes retention, effective coefficient, outlet mode and trafficability per field; the dashboard renders them as read-only table rows, but Guided Farm has no outlet verb, no days-held counter (the seam stores only a boolean), and no preview, receipt, inbox notice or season summary.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/67-controlled-drainage-retention-farmer.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 266 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows outlet mode, blocked days, retained share, effective coefficient… | gap holds | gap: the field environment board shows a retained drainage percentage with a basis sentence and a trafficability badge; there is no outlet mode control, blocked-days counter or effective coefficient; DR-2: the coefficient path uses a frozen 0.35 retention while the flux and readout grow to 0.6, and DR-6: outletSetDay is not stamped on block/unblock so held days cannot even be reconstructed [assertion: Error: expect(locator).toBeVisible() failed] |
| Blocking the outlet changes the next day's field water and trafficability, and the… | gap holds | gap: there is no outlet control to block or open, so the next day's field water and trafficability can never change from a player action; DR-1: even in the engine a blocked outlet is a constant 0.25 derate, so a 1-day and a 30-day block reopen identically [assertion: Error: expect(locator).toBeVisible() failed] |
| The retained share is labelled a bounded model estimate with its cap shown | gap holds | gap: the retained share prints as "Drainage retained X%" with a basis, but carries no model-estimate label and no cap - neither the 35% start, the 1%/day growth nor the 60% cap is written anywhere; DR-2: after 30 days the readout says 0.6 while the trafficability path still prices 0.35 [assertion: Error: expect(locator).toBeVisible() failed] |
| Queued field work visibly waits on trafficability, with the reason and the next likely… | gap holds | gap: work orders carry no waiting-on-trafficability state and the field board names no next likely open day estimate; stage 4: no days-to-trafficable projection is published, and the reopen check prices the frozen retention (DR-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A failed asset derate is distinguished from a player-blocked outlet | gap holds | gap: no asset service derate row is shown, and a player-blocked outlet cannot be represented at all - the effective coefficient silently folds in both; DR-1: the block is a fixed derate with no published fraction, and DR-4: the drainage improvement carries no NAV bucket to show its condition [assertion: Error: expect(locator).toBeVisible() failed] |
| Where the engine does not publish the derived retention fraction, the card shows the… | gap holds | gap: a missing retention fraction reads "Drainage retention not reported." with no explicit "not available" state and no coefficient explanation; DR-1: the blocked outlet's retained fraction is never published, only the controlled-mode one [assertion: Error: expect(locator).toBeVisible() failed] |
| The field is a picker showing acres and trafficability, and the outlet mode is a… | gap holds | gap: there is no field picker pairing acres with trafficability, and no outlet radio group (Open / Controlled / Blocked) anywhere; the outlet actions exist only in the raw manage_water_ops form [assertion: Error: expect(locator).toBeVisible() failed] |
| The retained-share target is bounded by the cap, unit-labelled and defaulted to the… | gap holds | gap: no retained-share target input exists, so it has no cap, no unit chip and no default from the current share; DR-1: the blocked branch has no age-based share to default to [assertion: Error: expect(locator).toBeVisible() failed] |
| The confirmation shows both sides - share kept and field closed - before commitment,… | gap holds | gap: there is no outlet confirmation showing share kept against field closed, and no receipt repeating them as settled-model values; DR-3: the Night advisory computes drained mm as if the outlet were free, so the settled numbers would not match the flux [assertion: Error: expect(locator).toBeVisible() failed] |
| The retained share is labelled a model estimate with its cap wherever shown; the… | gap holds | gap: the retained share has no model-estimate label, no cap, and there is no work-window day to label an estimate; DR-2: the same setting is published as two different values (0.35 vs 0.6) [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the Drainage block has no horizontal overflow, targets are 44 px, and axe is… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-67-c-fa551-ith-the-outlet-dialog-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-67-c-fa551-ith-the-outlet-dialog-open-/error-context.md) |
| A test names the behaviour: blocking raises the share and closes the field, opening… | gap holds | gap: no outlet action can be taken in the UI, so blocking, opening and the culvert derate can never be shown as distinct outcomes; DR-1: blocking does not raise a share over time in the engine either, and DR-2: opening is priced with the frozen retention [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `At 360 px the Drainage block has no horizontal overflow, targets are 44 px, and axe is…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe with the outlet dialog open: the single blocking violation is `scrollable-region-focusable: Scrollable region must have keyboard access`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A Drainage block on the Field card: outlet mode (open, blocked, controlled), days blocked, retained share with its cap, effective coefficient against design, and trafficability with the engine's reason.
- An Outlet control in the field plan: a field picker, a three-state Open / Controlled / Blocked control, and a retained-share target bounded by the cap and defaulted to the current share.
- Management that changes the next tick's water balance and visibly reopens the field, so the work window is a real consequence.
- A work-window chip that says whether an operation is allowed today, why not, and the next likely open day as an estimate.
- A tile detail: design coefficient, condition, outlet state, and an asset-service derate from a failed ditch or culvert, kept distinct from a player block.
- A confirmation that shows both sides (share kept versus field closed) and a receipt that repeats them as settled-model values.
- An inbox notice after a blocked spell, and a season summary of retained-water days against work-window days lost and the crop's response.
- Honest labels: the retained share is a bounded model estimate, not a measurement; "likely open" is an estimate with its reasoning.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Outlet mode on the field card | partial | partial | yes | `water-desk.tsx:1881-1886` prints blocked/free/controlled in the Drainage table; the Field environment board (`field-desk.tsx:1263-1268`) shows retention but not mode. `get_drainage_status` returns `outletControl`, `outletBlocked`, `outletSetDay` and `retentionPct` (`infrastructure.ts:1002-1035`). |
| Days blocked | no | no | partial | `outletBlocked` is a boolean (`tile-drainage.ts:39`) and `setDrainageBlocked` stamps no day (`water-operations.ts:738-762`); only the mode's `setDay` is listed in status (`tools/registry/water-operations.ts:393-402`). |
| Retained share with cap | partial | partial | partial | The share is shown as `%` with its basis in a title (`water-desk.tsx:1871-1878`; `field-desk.tsx:1263-1268`), but the 60% cap (`water-operations.ts:764-777`) is never named. |
| Effective coefficient against design | partial | partial | partial | `field-stand-card.tsx:375-377` and `water-desk.tsx:1866-1870` show mm/day; the design coefficient is not projected, and `get_drainage_status` prints only effective plus `infrastructureServiceFactor`. |
| Outlet control action | no | partial | yes | `manage_water_ops` supports `outlet`, `block`, `unblock` (`tools/registry/water-operations.ts:281-345`), but no action-catalog entry or curated fields exist (`action-catalog.ts`, `action-fields.ts`); the only tile verb in Guided Farm is the contractor's `tiling` service (`contractor-booking-wizard.tsx:24`). |
| Trafficability with reason | yes | partial | yes | Badge plus reason on the Field environment board (`field-desk.tsx:1222-1232,1295-1298`) and in the Water desk table (`water-desk.tsx:1887-1894`); warnings in `season-plan.ts:209-210` and `machine-dossier.ts:1277-1287`. |
| Work-window chip per operation | partial | partial | partial | `weather-strip.tsx:79,145-152` shows today's spray/outdoor windows; `field-desk.tsx:1300-1310` shows the spray stop; no operation-linked next-open-day estimate exists. |
| Tile detail (design, condition, derate) | partial | partial | yes | Condition and blowout appear in `water-desk.tsx:1847-1886,1915-1965`; `assetServiceFactor` is folded into the effective coefficient (`tile-drainage.ts:194-202`) and only exposed in `get_drainage_status`. |
| Player block versus asset derate | partial | partial | partial | A `tile blowout` badge and `outlet blocked` badge exist separately (`water-desk.tsx:1847-1851,1922-1926`) but no per-field derate row; `enablingTool` differs per field in `get_drainage_status`. |
| Preview and receipt for the outlet change | no | partial | no | Generic `ActionDialog` review only (`action-dialog.tsx:86-87,425-443`); no outlet-specific preview or receipt copy. |
| Inbox notice after a blocked spell | no | no | no | No drainage notice is emitted; the journal only shows `enablingTool` chips (`journal-panel.tsx:690-720`). |
| Season summary: retained days versus lost window | no | no | no | The recap has weather and input rows only (`season-recap.ts:347-450`); no drainage section. |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- No outlet verb in Guided Farm: the Water desk has no control, and `action-catalog.ts` has no `manage_water_ops` entry, so a student cannot block, unblock or switch to controlled mode without the raw tool index.
- Days blocked is not state: the seam persists only `outletBlocked`, so the prompt's counter and share-versus-days curve cannot be rendered honestly until the engine stamps a start day.
- The Drainage block is a sentence under "Field environment" (`field-desk.tsx:1263-1268`), capped at six fields (`field-desk.tsx:1199`), while outlet mode and coefficient live in a different desk's table.
- The retention model is unexplained: neither the 35% start, the 1%/day growth, nor the 60% cap is written anywhere a student can read.
- No confirmation compares "share kept" against "field closed", and no receipt repeats them; the outlet change would settle silently through the generic dialog.
- Asset derate and player block are not separated per field: the effective coefficient silently includes both, and the failed-asset list sits in another card.
- No inbox notice and no season reconciliation of retained days against window days lost.
- Raw identifiers and tool names leak on the surfaces that do exist: the field table uses the field id as its heading (`water-desk.tsx:1845`) and the journal renders `enablingTool` verbatim (`journal-panel.tsx:690-720`).

## Proposed UX

- **Drainage card on the Field desk**, one compact block per field: `North 40 · 120 ac`, a trafficability pill `Open` or `Closed - outlet holding water`, `Outlet Controlled · set day 132 · holding 4 days`, `Retained 48% of rainfall · cap 60%` as a bar with its cap tick, `Effective 6.1 of 12 mm/day`, and `Tile 92% · asset derate x0.85 (failed culvert)` on separate rows with distinct icons (valve, pipe, wrench).
- **Outlet dialog** opened from the card: field picker (name, acres, trafficability word), a real radio group `Open / Controlled / Blocked`, and in controlled mode a retained-share stepper bounded `0-60%`, defaulted to the current share, with `holding longer adds little - the share is capped at 60%` beneath it while Open stays enabled.
- **Deal preview above Confirm**: `Holding water 4 more days keeps an estimated 48% of rainfall, but the field stays closed to machinery. Open now: 12 mm/day returns and the field likely reopens in about 2 days (estimate from moisture and drain rate).`
- **Receipt in the dialog**: field, old -> new mode, share before -> after as a model estimate, coefficient before -> after, estimated days to trafficability, then `Change another field`.
- **Work-window chip** on the field row and in the work queue: operation select (Plant, Haul, Spray), `Allowed today` or `Closed - field not trafficable`, the reason, and `Likely open day 148 (estimate)` one tap from the moisture and drain-rate reasoning.
- **Inbox notice** after a blocked spell: `North 40 held water 6 days: 48% retained (est.), work window closed 3 days. Open the outlet to drain.` linking to the card.
- **Tile detail** one layer down: design coefficient, condition, blowout state, `Outlet blocked by you` versus `Asset derate - failed culvert`, each with its own action (`Open outlet`, `Repair culvert`).
- **Season summary**: `Retained-water days 18 · window days lost 6 · crop response`, with the water actually retained shown from the moisture history rather than a invented litres figure.
- **Empty state**: `This field has no tile system. Book tile drainage to manage its outlet.` with the contractor link.

## Data and server needs

- A persisted `outletBlockedSinceDay` (or a small block history) on `FieldDrainage`, so days held and the share curve can be shown; today only `outletSetDay` exists (`tile-drainage.ts:43`, `water-operations.ts:698-736`).
- Project the design coefficient (`field.tile.drainageCoefficientMmPerDay`) and `assetServiceFactor` beside `effectiveDrainageMmPerDay` (`observe-views.ts:3630-3642`).
- Publish the retention cap and curve, or a per-day share, instead of only today's fraction (`observe-views.ts:746-760`).
- An estimated drying-days figure (excess moisture over the reopen threshold divided by the effective coefficient) owned by the engine, or an explicit unavailable state.
- Season counters for retained days and closed-window days for the recap.
- Notices for a blocked spell and for queued work on a closed field.
- A curated action entry for `manage_water_ops` (`fieldId`, `mode`, `targetRetentionPct`) so the form is not raw.

## Accessibility

- Keyboard: Field card -> Outlet -> radio mode (arrow keys) -> target stepper -> Review -> Confirm; Escape closes and focus returns to the Drainage card.
- The mode is a radio group with words plus icon; the retained bar carries its number and cap as text; the trafficability pill keeps its word.
- Units on every number: mm/day, %, days; tabular figures; estimates marked "est.".
- 360 px: the Drainage rows stack in one column with no horizontal overflow; radios, stepper and Confirm are 44 px targets.
- Reduced motion: the moisture and share bars settle instantly and the work-window strip does not animate.
- Plain-language once: "retention", "coefficient", "trafficability" - the glossary already covers controlled drainage (`glossary.ts:542`), ditch (`500`) and culvert (`507`).
- Accessible names match the visible labels; axe is clean with the outlet dialog open.

## Player mental model and learnability

- **Prerequisites:** fields drain through pipes, and wet soil blocks machines.
- **Likely misconception:** "Blocking the outlet saves water at no cost." The card shows the capped share beside the closed field at the same time.
- **First success:** blocking for two days, watching the share rise, then opening and seeing the field reopen.
- **Teaching order:** read the card -> block -> share -> closed field -> open -> reopen -> the lost window.
- **Safe practice:** practice mode on a low-value field, with free and reversible outlet changes.

## Usability risks

- **The blocked outlet is mistaken for a broken tile** - prevention: separate rows and icons for "blocked by you" and "asset derate"; recovery: each row links to its own action.
- **The retained share is read as a measurement** - prevention: label it a modeled share from days held and the cap; recovery: the season summary shows the moisture history.
- **The "likely open" day is read as a promise** - prevention: the estimate word plus the moisture and drain-rate reasoning; recovery: the chip updates daily.
- **Holding too long is punished invisibly** - prevention: warnings near the cap and when queued work is waiting.
- **The target is disabled near the cap with no reason** - prevention: the stepper stops at 60% and says so while Open stays enabled.

## Emotional experience and pacing

- **Before:** a wet field and a closed gate - the farm's rhythm pauses.
- **During:** a deliberate hold-or-release decision, calm and consequential.
- **After:** either a filled soil profile or the brisk relief of an open field.
- **Peak and ending:** the peak is the field reopening the day before the operation; the ending is the season balance of retention against lost window. Remove nagging alarms.

## Juice and feedback moments

- **Retained share grows** (level 1): the bar fills a segment and the held-days counter ticks; reduced motion: final bar; sound: none.
- **Field reopens** (level 2): the trafficability pill flips and the moisture bar drops; reduced motion: instant flip; sound: a soft drain, opt-in.
- **Queued work resumes** (level 2): the paused chip becomes scheduled with the machine named; reduced motion: static chip; sound: one engine start, opt-in.

## Open questions

- Is a block day best persisted per outlet, or is "days since the outlet was set" enough for the student's model?
- Does the player need the water balance in mm, or are trafficability and the moisture band enough to believe the share?
- Should the next-open day be a day or a range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows outlet mode, held days, retained share with cap, effective coefficient against design and trafficability together.
- [ ] Blocking changes the next day's field water and trafficability, and the player can see the change.
- [ ] The share is labelled a bounded model estimate with its cap shown.
- [ ] Queued work visibly waits on trafficability with the reason and the next likely open day as an estimate.
- [ ] Asset derate and player block are distinct rows with distinct actions.
- [ ] Where a value is not published, the card says so instead of guessing.
- [ ] The field is a picker and the mode is a labelled radio group, not a raw id.
- [ ] The target is bounded by the cap, unit-labelled and defaulted to the current share.
- [ ] The confirmation shows both sides before commitment and the receipt repeats them.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: blocking closes the field, opening drains it, and a failed culvert is a derate distinct from the block.

## Core dependencies (out of scope)

- The retention curve (0.35 + 0.01/day, cap 0.6), the 0.25 blocked derate, the coefficient and the trafficability gain are engine calibration (`water-operations.ts:764-777`, `tile-drainage.ts:185-203,368-380`).
- A persisted blocked-since day and a block history are engine state work.
- The daily field weather tick and drainage settlement are engine authority (`agronomy-field-weather.ts:308-326`).
- Asset service derates and repair pricing are infrastructure authority.
