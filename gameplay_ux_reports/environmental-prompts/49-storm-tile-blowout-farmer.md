# Storm tile blowout - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/49-storm-tile-blowout-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk's Drainage card publishes per-field effective capacity, tile condition, a blowout badge, outlet state and retention from the engine, and `repair_tile` exists as a tool, but there is no storm alert, no blowout card with capacity before/after, no repair preview or receipt, and no waterway sediment line on the dashboard.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/49-storm-tile-blowout-farmer.e2e.ts` · 8 expected · 5 unexpected · 0 flaky · 138 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Drainage capacity is shown before and after a blowout | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-1c1cd-before-and-after-a-blowout-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-1c1cd-before-and-after-a-blowout-/error-context.md) |
| Storm blowout risk is shown as a labeled estimate, not a certainty | UNEXPECTED FAIL | Error: POST /sessions/75cd6209-501b-4599-b21c-07fbcd90ad91/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_ea227e77-ff53-4cb5-8d73-4032ffa96ee8","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_drainage_risk","message":"Unknown argument fieldId"}]}} · expect(received).toBe(expected… (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-caaf1-d-estimate-not-a-certainty-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-caaf1-d-estimate-not-a-certainty-/error-context.md) |
| A repair previews cost, downtime and capacity restored, and posts once | gap holds | gap: `repair_tile` is not in the action catalog, so Guided Farm never offers the chore, and the generic form has no quote, downtime or capacity-restored preview (infrastructure.ts:1047-1110); repair cash has two independent posting sites with no shared once-key, so "posts once" is not guaranteed (STB-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| The waterway sediment line stays visible after a tile repair | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-5df26-isible-after-a-tile-repair-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-5df26-isible-after-a-tile-repair-/error-context.md) |
| A nightly blowout appears in the morning journal with its cause | gap holds | gap: the morning alert names the field but not the storm, the capacity delta or the wet area, and there is no grouped night log (observe-alerts.ts:1242-1248); the roll runs on all four daily agronomy ticks rather than once at Night (STB-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-577ed-ed-with-acres-and-capacity-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-577ed-ed-with-acres-and-capacity-/error-context.md) |
| The repair dialog shows capacity now and restored, the quote's estimate status,… | gap holds | gap: there is no repair dialog with capacity now/restored, a quote tagged estimate, downtime, next rain and a Queue verb; the repair bill is 8% of the tile install value and is never quoted as an estimate [assertion: Error: expect(locator).toBeVisible() failed] |
| Every number on the drainage card carries a unit (mm/day, days, currency) and an… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-06931-e-state-instead-of-a-guess-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-49-s-06931-e-state-instead-of-a-guess-/error-context.md) |
| The repair ends in an in-dialog receipt that reconciles the quote, and the same repair… | gap holds | gap: no repair can be queued at all, so there is no receipt to reconcile an estimate against a settled quote; the double-charge guard is also absent because the direct tool and the order completion post cash independently without a once-key (STB-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the saturated-repair block and asserts its visible reason | gap holds | gap: the saturated-repair block ("soil saturated - next dry window day 12") does not exist on the drainage surface, and the blowout roll is not phase-gated, so saturation never blocks a repair (STB-04) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Drainage capacity is shown before and after a blowout` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.
- **New truth** - `Storm blowout risk is shown as a labeled estimate, not a certainty` fails before its gap marker: Error: POST /sessions/75cd6209-501b-4599-b21c-07fbcd90ad91/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_ea227e77-ff53-4cb5-8d73-4032ffa96ee8","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_drainage_risk","message":"Unknown argument fieldId"}]}} · expect(received).toBe(expected….
- **New truth** - `The waterway sediment line stays visible after a tile repair` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.
- **New truth** - `No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.
- **New truth** - `Every number on the drainage card carries a unit (mm/day, days, currency) and an…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.



### Notes

- 4 tests fail on the same strict-mode violation: `getByText('Drainage', { exact: true })` matches 2 elements - `<dt class="text-muted-foreground">Drainage</dt>` (region "Field conditions") and `<div data-slot="card-title">Drainage</div>` - so the label is present twice, not missing.
- 1 test fails before rendering: `drainageRisk` sends `{ name: 'get_drainage_risk', args: { fieldId: field?.id } }` (49-storm-tile-blowout-farmer.e2e.ts:45) and the turn is rejected with 400 `TURN_INVALID`, `{"index":0,"name":"get_drainage_risk","message":"Unknown argument fieldId"}`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A drainage state at a glance: tile condition, effective capacity in mm/day and sediment status, per field.
- A storm signal whose blowout risk rises with storm intensity and is drawn as an uncertain band, labelled as an estimate.
- A blowout that is real and attributed: capacity visibly drops and the storm that caused it is named.
- A deliberate repair: quote, downtime and capacity restored, with a receipt that reconciles the cost and cannot charge twice.
- A trustworthy night loop: blowouts are evaluated each night, so the morning card is expected and links to the night log.
- A sediment consequence shown as its own line, separate from the tile repair.
- A season summary that compares repairing early against repairing late.
- Honest unavailable states when capacity, probability or the quote is not published.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field drainage state | partial | partial | partial | Drainage table at `water-desk.tsx:1770-1900` shows tile installed/condition, effective mm/day, outlet and retention; `get_drainage_status` at `infrastructure.ts:959-1044` |
| Sediment / waterway status | no | partial | partial | `waterwayConditionPct` published at `infrastructure.ts:1011-1013`; the table has no waterway column (`water-desk.tsx:1779-1803`) |
| Storm blowout risk band | no | partial | partial | `stormTileBlowoutProbability` at `tile-drainage.ts:517-557`; no storm chip in `weather-strip.tsx:96-159` |
| Blowout attribution to a storm | no | no | partial | `tileBlowout` is a boolean at `tile-drainage.ts:37`; the alert at `observe-alerts.ts:1242-1248` names the field, not the storm |
| Capacity before/after, wet area | no | no | no | Only current effective capacity is read (`water-desk.tsx:1867-1871`); no history or delta |
| Repair quote, downtime, restore | no | partial | partial | `repair_tile` posts the engine cost at `infrastructure.ts:1047-1110`; no `action-catalog.ts` entry |
| In-dialog repair receipt | partial | partial | partial | Generic shell and receipt at `action-dialog.tsx:86,883-980`; engine posts one ledger entry |
| Night log trace | no | no | partial | Night wiring at `agronomy-field-weather.ts:93,191`; alerts tab at `journal-panel.tsx:31,137-140` |
| Season early-vs-late comparison | no | no | no | Recap carries irrigation settlement only (`season-recap.ts:512-524`) |
| Unavailable states, no guesses | yes | partial | partial | `Not published` cells at `water-desk.tsx:1852-1856,1868-1871`; note at `water-desk.tsx:1901-1906` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- No storm surface: the weather strip shows run state, heat dome, heat spike, smoke and lightning, and today's work windows, but no storm name, path or blowout band (`weather-strip.tsx:96-159`). The band is engine-computed but only reachable by asking `get_drainage_status`.
- The blowout is a table badge only (`water-desk.tsx:1833,1846-1850`); capacity before/after, the wet area and the causing storm are never shown, so the event reads as a status flag rather than a loss.
- The per-field table omits waterway condition even though the engine publishes `waterwayConditionPct` (`infrastructure.ts:1011-1013`) and degrades the waterway on a blowout (`tile-drainage.ts:584`). Sediment loss is engine-only (`tile-drainage.ts:617-665`).
- Neither `repair_tile` nor `get_drainage_status` appears in `action-catalog.ts`, so Guided Farm never offers the repair chore; they exist only in the generic tool browser or an agent call.
- The repair dialog is the generic form: there is no quote, downtime, capacity-restored line, or the caveat that a tile repair does not restore the waterway (`action-fields.ts` has no `repair_tile` entry).
- The morning blowout alert is one sentence with `enablingTool: repair_tile` (`observe-alerts.ts:1242-1248`); it carries no storm, capacity delta or wet area, and there is no grouped night log.
- A repaired field reads as healed: the waterway line is absent from the Drainage card after the repair, so the second consequence disappears.
- The glossary explains ditch, culvert and controlled retention (`glossary.ts:500,507,542`) but has no tile, blowout, capacity or sediment entry.
- Season recap has no drainage ledger, so early, late and skipped repairs are never priced against each other (`season-recap.ts:512-524`).
- No feature-specific juice: a blowout posts a generic alert and a generic receipt, with no capacity-bar moment.

## Proposed UX

- **Drainage card** on the Water desk, one row per drained field: `North 40 · Capacity 8.4 / 12 mm/day` as a small bar with the number, `Tile 72%`, `Waterway 61%`, and one state chip `Holding / Blown tile / Outlet blocked`. Capacity and condition are engine values; a missing one reads `Capacity unavailable - ask field status` with the reason, never a guessed number.
- **Storm strip** above the card when a storm is forecast: `Storm "June squall" crosses North 40, South 12 · Blowout risk: elevated (estimate)` with the drivers in a tooltip ("38 mm rain, 4% slope, tile age"). The band is estimate-styled and never a percentage promise.
- **Blowout card** in the morning journal under a `Night checks` group: field name with acres, storm name, `Capacity 8.4 -> 1.3 mm/day`, wet area in acres, and a primary `Repair tiles` button plus `Read the waterway`.
- **Repair dialog**: field picker preselected to the blown field (name, acres, capacity), crew picker grouped available/busy/off-shift, a review block with `Capacity now 1.3 -> restored 11.2 mm/day`, `Quote $1,840 (estimate)`, `Downtime 2 days` and `Next rain: day 96 (estimate)`. A footer line states `Tile repair does not restore the waterway` with a link. Queue is disabled with a visible reason while the soil is saturated.
- **In-dialog receipt** after Queue: field, storm, capacity before -> after, settled quote and downtime, `Do another field` and `Done`; the action is disabled once posted.
- **Waterway card**: sediment loss in kg/ha with its unit, the fields it drains, what it does to yield or water quality, and a maintenance verb if the engine offers one.
- **Night log** in the History desk: each blowout check with field, result and band, so the morning card has a traceable cause.
- **Season recap drainage ledger**: early repairs, late repairs and skipped ones with cost and capacity lost, plus one sentence on the cheapest path.

Primary flow: storm strip -> Drainage card -> blown-tile row -> blowout card -> Repair dialog -> review -> Queue -> in-dialog receipt -> capacity bar recovers while the waterway line remains -> season ledger.

## Data and server needs

- Extend the infrastructure desk projection (`observation.ts:2377-2388` is the winterisation pattern) with per-field `effectiveDrainageMmPerDay`, `tileConditionPct`, `tileBlowout`, `outletBlocked`, `retentionPct`, `waterwayConditionPct` and `blowoutProbability` plus its basis.
- A storm projection: name, fields in path, per-field blowout band and drivers, sourced from engine weather/agronomy, with an `estimate` marker; the protocol deserves a typed field rather than free-form record keys.
- A blowout event record with storm attribution, capacity before/after and wet area, or a journal notice that carries those fields; the alert at `observe-alerts.ts:1242-1248` is the natural writer.
- Surface `repair_tile` in `action-catalog.ts` with `fieldId` as a field picker, and add `repair_tile` field metadata (quote, downtime, capacity restored, waterway caveat) to `action-fields.ts`.
- A waterway sediment readout from `waterwaySedimentLossForField` (`tile-drainage.ts:643-665`) on the drainage record or its own desk entry.
- Season recap rows for repair events, read from the ledger's `Repair tile <field>` postings.
- Glossary entries for tile, blowout, capacity and sediment.

## Accessibility

- Keyboard path: storm strip -> Drainage row -> blowout card -> Repair dialog -> review -> Queue; focus returns to the field row on close, and the dialog keeps `Escape` and focus trapping from `action-dialog.tsx:217-230`.
- The drainage table already uses `th scope="col"` and `th scope="row"` (`water-desk.tsx:1779-1802`); the capacity cell needs an accessible name that includes the unit and the unavailable reason.
- Capacity and sediment carry units and tabular figures; the wet area is text plus a pattern, never colour alone.
- The storm band is announced as words ("elevated, estimate") with the drivers available, not only as a coloured chip.
- Reduced motion: the capacity bar snaps to the settled value with a short highlight; the storm alert does not pulse.
- At 360 px the repair dialog stacks its review block above a sticky footer with no horizontal overflow and every control at least 44 px.
- Axe: no serious or critical violations with the repair dialog open; each control's accessible name matches its visible label ("Crew", "Queue repair").

## Player mental model and learnability

- **Prerequisites:** drainage carries water away, and buried tiles can break when a storm pushes water through them.
- **Likely misconception:** "Buried tiles cannot be damaged," or "a repair fixes the whole water problem." The repair dialog separates tile capacity from waterway sediment so the second assumption breaks honestly.
- **First success:** repairing one blowout and watching the capacity bar return before the next rain.
- **Teaching order:** capacity -> storm risk -> blowout -> repair -> sediment.
- **Safe practice:** a practice storm on one field with a cheap repair; the quote is previewed and cancelable.

## Usability risks

- **The repair is charged twice** - prevention: the receipt is shown and the action disables after posting; recovery: the journal receipt is the source of truth.
- **A repaired field is assumed fully healed** - prevention: the waterway line stays visible after the tile repair; recovery: the waterway card explains what remains.
- **The blowout probability is read as certainty** - prevention: band styling and an estimate tag; recovery: the storm strip explains the drivers.
- **A night event is missed** - prevention: the morning journal groups it under `Night checks` with a badge; recovery: the night log shows every check.
- **The repair quote is read as final** - prevention: it carries an estimate tag until the receipt reconciles it; recovery: the receipt shows the settled charge and any difference.
- **Queue is disabled with no visible reason** - prevention: a saturated field says `soil saturated - next dry window day 12` on the card; recovery: the waterway link and the queue option stay available.

## Emotional experience and pacing

- **Before:** post-storm worry and a wet patch that does not belong.
- **During:** inspection - reading capacity, comparing the quote, watching the rain estimate.
- **After:** resolve when the repair posts, or a deliberate choice to wait.
- **Peak and ending:** the peak is the capacity bar recovering before the next storm; the ending is the season drainage ledger. Remove confusion about where the water went.

## Juice and feedback moments

- **The storm hits** (level 2): the alert pulses once and the field row shows the wet area; reduced motion: static alert; sound: a rain bed, opt-in.
- **A blowout is discovered** (level 2): the blowout card slides into the journal with the capacity drop counting down; reduced motion: final number; sound: one water rush, opt-in.
- **A repair completes** (level 3): the capacity bar fills to the settled value and the receipt posts; reduced motion: final bar; sound: one solid completion, opt-in.

## Open questions

- Should blowout probability be visible at all, or only the storm band that drives it?
- How do we teach sediment loss without making the waterway feel like a second crop?
- Should the player be offered an automatic repair rule, and what would it wait on?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Drainage capacity is shown before and after a blowout.
- [ ] Storm blowout risk is shown as a labeled estimate, not a certainty.
- [ ] A repair previews cost, downtime and capacity restored, and posts once.
- [ ] The waterway sediment line stays visible after a tile repair.
- [ ] A nightly blowout appears in the morning journal with its cause.
- [ ] No raw field id, tool name or JSON appears in the blowout card or repair dialog; fields are named with acres and capacity.
- [ ] The repair dialog shows capacity now and restored, the quote's estimate status, downtime and the next rain before Queue.
- [ ] Every number on the drainage card carries a unit (mm/day, days, currency) and an unavailable state instead of a guess.
- [ ] The repair ends in an in-dialog receipt that reconciles the quote, and the same repair cannot be queued twice.
- [ ] A test names the saturated-repair block and asserts its visible reason.

## Core dependencies (out of scope)

- Blowout probability, capacity, repair settlement and sediment loss are engine-owned (`tile-drainage.ts`); the UI displays them.
- Nightly agronomy wiring decides when a blowout is evaluated (`agronomy-field-weather.ts:93,191`); the UI shows the result and never triggers a hidden check.
- Waterway restoration is not part of a tile repair (`tile-drainage.ts:591-600`); the UI states this rather than implying it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
