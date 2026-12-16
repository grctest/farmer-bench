# Planters and seeding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/02-planters-and-seeding.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - planting already takes a machine, seed lot, population factor and depth through the guided form with an engine dry run, and the stand card shows emerged against target with the engine's replant verdict, but there is no planting wizard with the window strip and soil temperature, no seed-lot contamination flag in the picker, and no priced leave-versus-replant comparison.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/02-planters-and-seeding.e2e.ts` · 8 expected · 5 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The planting wizard shows window band, soil temperature and expected stand as a… | gap holds | gap: no planting wizard - plant is a generic action dialog with no field summary, seed-lot card, window band or final review; soil temperature and moisture live in a separate field-conditions card, and the expected stand is never shown before confirm (report; gate 6 observes the window and cold seedbed engine-side, V7 folds the 12% calibration error into the stand) [assertion: Error: expect(locator).toBeVisible() failed] |
| Calibration state changes seed-rate error and fuel visibly, not just a status chip | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Calibration' }).getByText(/Seeding population runs off target\|calibration interval is not published/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--465fe-bly-not-just-a-status-chip-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--465fe-bly-not-just-a-status-chip-/error-context.md) |
| A thin or contaminated stand is traceable from the field card to the crop lot and the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Engine verdict:/).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--1dc8f-the-crop-lot-and-the-buyer-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--1dc8f-the-crop-lot-and-the-buyer-/error-context.md) |
| Replant is priced with seed, fuel and expected gain, and the first loss stays on the… | gap holds | gap: replant is a bare button that passes only field_id - no seed, fuel or expected gain is priced, and the original stand loss is not kept on the record beside it (report; V14 proves replantEconomics is priced engine-side, but the dialog never shows it) [assertion: Error: expect(locator).toBeVisible() failed] |
| Seed consumption, repair and sale reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--836c2-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--836c2-concile-once-in-the-ledger-/error-context.md) |
| Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByText(/seed lot/i).first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--c0786--the-wizard-before-confirm-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--c0786--the-wizard-before-confirm-/error-context.md) |
| Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel(/Population factor/i) · Expected: visible · Error: strict mode violation: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel(/Population factor/i) resolved to 4 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--ff21c-and-honour-the-unit-toggle-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-02--ff21c-and-honour-the-unit-toggle-/error-context.md) |
| The wizard shows expected stand as a labelled range, not a settled number, and the… | gap holds | gap: no stand estimate is shown as a labelled range, and no receipt reports the stand estimate or the seed consumed; the shared receipt carries money lines only (report; V6 writes cropStand yield potential at completion and gate 9 settles the seed at dispatch once) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planting wizard fits 360 px without horizontal overflow; axe reports no serious or… | gap holds | gap: there is no dedicated planting wizard; the generic plant dialog never shows an expected stand or a window band [assertion: Error: expect(locator).toBeVisible() failed] |
| A thin or contaminated stand is traceable from the receipt to the field card and the… | gap holds | gap: the plant receipt is a generic settlement ticket with no stand estimate, so a thin or contaminated stand cannot be traced from it to the field card and crop lot (report; P2-01: contamination is never stamped and the exit gate is never called) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Calibration state changes seed-rate error and fuel visibly, not just a status chip` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Calibration' }).getByText(/Seeding population runs off target|calibration interval is not published/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `A thin or contaminated stand is traceable from the field card to the crop lot and the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Engine verdict:/).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Seed consumption, repair and sale reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByText(/seed lot/i).first() · Expected: visible · Received: hidden.
- **New truth** - `Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel(/Population factor/i) · Expected: visible · Error: strict mode violation: getByRole('dialog').filter({ has: getByRole('button', { name: 'Review' }) }).getByLabel(/Population factor/i) resolved to 4 elements:.



### Notes

- The `Calibration` region never explains that seeding population runs off target or that the calibration interval is not published.
- No `Engine verdict:` text is shown on the crop/field surface.
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
- `getByText(/seed lot/i).first()` resolves to `<span>Seed lot</span>` but is hidden.
- `getByLabel(/Population factor/i)` is a strict-mode violation: 4 elements match - `Decrease Population factor`, `Population factor`, `Increase Population factor` and `Population factor slider`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline for three planters: condition, hours, service, calibration ordinal, attachment and options, seed lots, field soil, weather, planting window and pending order.
- The limit named: 75/150 hp, 6.1/12.2/3 m widths, 5/9/3 ac/h, T2 for the 16-row and the potato crop scope.
- The first effect same day: an uncalibrated meter, wrong seed plate, cold soil or contaminated lot changes the order preview, lot card or field plan.
- Population error, skips and doubles, uneven emergence, wet-planting compaction, wear and fuel uplift compound visibly.
- A thin stand reaches yield, later operations, the crop lot's grade and the buyer; a broken row unit consumes the tractor, crew slot and window.
- Calibration ordinals, failed or thin stands, compaction and seed debt survive into the next crop year.
- First warnings for the planting window, stand below target, frost and contaminated seed, each with cause, severity, field, deadline and action.
- Recovery at a real cost: recalibrate, clean, repair, reseed, replant or replace - bounded, charged once, with the original loss still on record.
- A thin or contaminated lot is discounted at every outlet; a damaged planter sells for less.
- Seed consumed, inventory, cash, repair and NAV settle exactly once.
- A planting wizard with field, seed lot, population, depth and downforce, and a review with a labelled estimate.
- A stand monitor after emergence and a window strip with optimal, late and void bands.
- Field, seed lot and planter as pickers; a short or contaminated lot flagged before population is set.
- Population (seeds/ac) and depth (cm/in) bounded, unit-labelled, defaulted from planter and crop, with a unit toggle.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline planter, lots, soil, window | partial | partial | partial | Dossier `equipment-desk.tsx:1232-1788`; seed board `seed-production-card.tsx:26-140`; conditions `field-stand-card.tsx:320-394`; window only as a pinned deadline `GameScreen.tsx:861-883` |
| Name the limit (hp, width, ac/h, scope) | partial | partial | no | Planter rows `equipment.json:86-140`, `:837-862`; hp/width badges `equipment-desk.tsx:1171-1199`; power check `:1299-1338`; crop scope not surfaced |
| First effect in the plant form | partial | partial | no | Calibration `machine-dossier.ts:795-873`; seed-lot gates `protocol.ts:3991-4030`; field conditions `machine-dossier.ts:1253-1351`; none appear inside the plant dialog |
| Compound errors (skips, doubles, compaction) | partial | partial | no | Stand numbers and gauge `field-stand-card.tsx:469-540`; no skip/double map or population-error line |
| Spread to yield, lot grade, buyer | partial | partial | partial | Field performance `crop-desk.tsx:1376-1400`; sale estimate `grain-sale-wizard.tsx:120-166` |
| Next crop year | partial | partial | partial | Carryover `finance-desk.tsx:1332-1437`; no stand-history card |
| First warning | partial | partial | partial | Alerts `journal-panel.tsx:487-542`; seed and isolation suggestions `suggestions.ts:349-376` |
| Recover at a real cost | partial | partial | partial | Replant button opens `plant` with only `field_id` `field-stand-card.tsx:595-611`; no cost, gain or first-loss line |
| Face the buyer | partial | partial | partial | Sale gate in the grain wizard `grain-sale-wizard.tsx:156-166`; lot quality `lot-quality.ts:37` |
| Pickers and flagged lots | partial | partial | partial | Entity options `action-catalog.ts:1862-1903`; products generic `entity-options.ts:193`; no contamination flag in the option |
| Bounded population and depth | partial | partial | partial | `populationFactor` 0.5-1.5 `action-fields.ts:528-536`; depth 0-12 in `:537-542` while the engine accepts (0, 10] `registry-work-order-planting.ts:944-958`; population band `:1039-1048` |
| Labelled stand range before dispatch | no | partial | no | No stand estimate in the UI before planting; the stand card reports it after emergence `field-stand-card.tsx:502-539` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No planting wizard: `plant` is a generic action dialog (`action-catalog.ts:154-163`) with optional variety, seed lot, population factor and depth (`action-fields.ts:316-318`); there is no field summary, seed-lot card, window band or final review.
- No window strip on field cards: `WorkWindowStrip` exists (`work-window-strip.tsx:14-70`) but is used only in the perennial desk (`perennial-desk.tsx:482`); the planting window appears only as one pinned deadline in the header (`GameScreen.tsx:861-883`).
- Soil temperature and moisture are not shown in the plant dialog; they live in the separate field-conditions card (`crop-desk.tsx:2048`) and in `fieldConditions` warnings (`machine-dossier.ts:1253-1351`).
- The seed-lot picker is generic: `SeedLotView` carries purity, germination, contamination kind and share, isolation, refuge and licence state (`protocol.ts:3991-4030`), but product options come from the inventory list with a generic detail (`entity-options.ts:193`), so a contaminated lot is not flagged before population is set.
- Planter calibration is not visible in the plant form; it lives on the machine dossier (`equipment-desk.tsx:1469-1563`).
- The expected stand is never shown before confirm; the engine dry run may report it, but the dialog does not present it as a labelled range.
- Replant is unpriced: the button passes only `field_id` (`field-stand-card.tsx:595-611`), with no seed, fuel or expected gain and no first-loss reminder. There is no per-zone option.
- The stand monitor is numbers plus a gauge (`field-stand-card.tsx:502-539`); the prompt's gaps/doubles field map and text list do not exist.
- Depth and population affordances disagree with the engine: the UI allows 12 in where the engine refuses above 10 (`action-fields.ts:537-542`, `registry-work-order-planting.ts:944-958`), and `populationFactor` is a multiplier rather than seeds/ac inside the crop band.
- Downforce is not an input at all, though the prompt names it.
- Potato planter crop scope and T2 qualification are not surfaced on the action.

## Proposed UX

- **Planting wizard**, four steps, one decision each: **Field** (window strip, soil temperature and moisture, trafficability, rotation verdict) -> **Seed lot** (variety, quantity against acres, germination, contamination, isolation/refuge chips) -> **Machine and rate** (planter picker with hp/width/crop scope, calibration chip, population in seeds/ac inside the crop band, depth with a cm/in toggle, downforce when the engine supports it) -> **Review** (acres, seed needed versus on hand, expected stand as a labelled range, fuel and hours, the window band, replant cost if the stand fails).
- **Receipt in the wizard:** the field planted, the seed lot before -> after, the stand estimate, the journal entry, and "Plant another field" / "Done".
- **Window strip on every field card**, reusing `WorkWindowStrip`, with today marked and the late band named.
- **Seed lot card** in the shop and storage: quantity, moisture, contamination or expiry chips, and the fields it was used on; the same card feeds the wizard picker.
- **Stand monitor:** target, counted stand, gaps and doubles as a simple map with a text list, and a leave-versus-replant comparison showing the cost of the second pass and the expected gain. The engine verdict stays the authority (`field-stand-card.tsx:463-467`).
- **Primary flow:** notice the window card -> open the wizard -> pick field and seed lot -> set population and depth -> review the labelled estimate -> confirm -> return at emergence to compare the actual stand with the target and decide leave or replant.
- **Progressive disclosure:** one wizard step at a time; variety, refuge and advanced planter options sit under "More options"; the stand monitor leads with two numbers before the map.
- **Manual:** the same fields as a dense form with field, seed-lot and planter pickers. **AI cockpit:** the order call, seed consumption, stand deltas and any rejected configuration with its code.

## Data and server needs

- The stand projection already carries emerged, target, crust loss, replant verdict, outlook, population bonus split and field conditions (`field-stand-card.tsx:38-67`).
- `SeedLotView` already carries the seed-lot gates (`protocol.ts:3991-4030`); the planting seed-lot picker should join them into each option's detail rather than showing a generic product line.
- The planting window needs a stable projection - the deadline entry (`DeadlineObservation`, `observe.ts:2090-2111`) or a field window record - so the strip never computes open/late itself.
- Planter hp, width, acres per hour and crop scope come from the catalog rows (`equipment.json:86-140`) and `MachineView` (`protocol.ts:2941-2996`).
- The expected stand range and replant quote must come from the engine dry run; where the engine publishes no gain, the card says "gain not published".
- The population band is engine truth (`registry-work-order-planting.ts:1039-1048`); the form shows it rather than hard-coding a slider range.
- Seed consumption and inventory settle once; the receipt shows the delta, never re-adds it (`journal-panel.tsx:204-208`).

## Accessibility

- Keyboard path: field -> planting wizard -> confirm -> stand monitor; focus returns to the field on close.
- Window bands, contamination and frost are icon plus text; the window timeline has an accessible list view beside the strip (`work-window-strip.tsx:44-48`).
- Populations in seeds/ac, seed in bu, depth in cm or in with an in-app unit toggle; every number unit-labelled and tabular.
- Reduced motion: the stand map does not animate; counts settle immediately.
- Plain-language tooltips for population, downforce, emergence and compaction via `glossary.ts`.
- At 360 px the wizard is one field per row and the stand map has a text list beside it; no horizontal scroll.
- The population and depth sliders and Confirm are at least 44 px; axe should report no serious or critical violations on the wizard.

## Player mental model and learnability

- **Prerequisites:** seed needs the right depth, spacing, moisture and temperature to emerge; a planter meters seed; a missed window cannot be recovered by more seed.
- **Likely misconception:** "more seed means more plants." The stand monitor must show that doubles waste seed and crowd plants while skips leave gaps - population is a target, not a maximum.
- **First success:** planting one field inside the window and seeing an even stand estimate close to target.
- **Teaching order:** population -> depth -> window -> calibration -> soil conditions -> stand count -> replant -> contamination.
- **Safe practice:** practice mode; planting is previewed; the stand monitor lets the player compare leave versus replant before paying.

## Usability risks

- **A student trusts the target population instead of the stand** - prevention: the stand monitor compares counted versus target and labels the estimate; recovery: the replant decision with expected gain.
- **The planting window is discovered after it closes** - prevention: the window strip is on the field card from the first day with a countdown; recovery: late-band penalties are shown and a cover crop or alternate crop is offered.
- **A contaminated seed lot is used unknowingly** - prevention: the lot card carries the contamination chip into the wizard and the preview; recovery: the lot stays traceable to the field and every buyer.
- **Yield blame lands on the wrong cause** - prevention: the field history keeps each pass with planter, calibration and conditions; recovery: the season summary itemises stand, weather and compaction as the engine reports them.
- **A short seed lot is discovered at confirm** - prevention: the wizard shows seed needed against the lot quantity and blocks a short lot with the number; recovery: order seed or lower the acres.
- **The population slider is read as the stand** - prevention: the slider says "target" and the stand monitor says "counted"; recovery: the emergence comparison shows both side by side.

## Emotional experience and pacing

- **Before:** spring optimism with a clock running - the window is short and the field is waiting.
- **During:** careful tuning; the pleasure of a good setup and the small dread of a frost forecast.
- **After:** relief at an even stand, or the honest sting of a thin one and a considered replant.
- **Peak and ending:** the peak is emergence - the stand count arriving; the ending is harvest yield tracing back to the planting decision. Remove blame without removing cause: show the chain, not a scolding.

## Juice and feedback moments

- **Planting pass completes** (level 2): the field strip fills with rows and the seed counter ticks to the settled bushels; reduced motion: final strip; sound: a soft mechanical rhythm, opt-in.
- **Emergence stand count** (level 3): rows appear one by one and the stand number counts up to the settled value with gaps highlighted calmly; reduced motion: final map and number; sound: a light chime, opt-in.
- **Contaminated lot warning** (level 2): an amber card with the lot id and the fields it touched; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the stand estimate should be shown before planting versus discovered at emergence?
- Should replant be a single decision or a per-zone choice for students?
- Is the potato planter better taught in the same lesson as the row planters or later as a specialist?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting wizard shows window band, soil temperature and expected stand as a labelled estimate before dispatch.
- [ ] Calibration state changes seed-rate error and fuel visibly, not just a status chip.
- [ ] A thin or contaminated stand is traceable from the field card to the crop lot and the buyer.
- [ ] Replant is priced with seed, fuel and expected gain, and the first loss stays on the record.
- [ ] Seed consumption, repair and sale reconcile once in the ledger.
- [ ] Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the wizard before confirm.
- [ ] Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from planter and crop and honour the unit toggle.
- [ ] The wizard shows expected stand as a labelled range, not a settled number, and the receipt shows the stand estimate and seed consumed.
- [ ] The planting wizard fits 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Seed-rate error, emergence, frost gates, crusting and replant triggers are engine timing models; the UI displays them.
- Stand counts, yield factors and lot contamination are engine/catalog truth.
- The expected stand and replant gain must come from the engine dry run; the UI never invents them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
