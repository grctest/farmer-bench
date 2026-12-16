# Hay windrow weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/56-hay-windrow-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk's forage planner already shows curing windrows with a moisture gauge against the safe maximum, rain hits and risk days, a cure line and a bale-window estimate, plus lot heating and combustion badges, but baling is a generic work-order form with no storage capacity, provenance receipt or combustion attribution.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/56-hay-windrow-weather-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 201 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Windrow moisture and its trend are visible before cutting and baling | gap holds | gap: the card prints a static moisture percentage with no drying-trend arrow or words and no reading age (ForageWindrowView carries no trend or reading day; protocol.ts:3181-3206); the status read also crashes past day 364 because the 3-day forecast is not clamped (H1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The bale action refuses wet hay with a plain reason | gap holds | gap: the Bale button opens the generic work-order form with only field_id prefilled, so the engine's wet-hay refusal and threshold are never stated before submit (equipment-desk.tsx:2646-2659; forage.ts:1005-1045); the engine refuses at WET_BALING_SEVERE_MOISTURE_PCT 22% before any mint (stage 4) [assertion: Error: expect(locator).toBeVisible() failed] |
| Storage capacity and lot provenance are shown in the bale dialog | UNEXPECTED FAIL | Error: a full store refuses a bale · expect(received).toBe(expected) // Object.is equality · Expected: "STORAGE_FULL" · Received: undefined (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-56-h-78ffa-e-shown-in-the-bale-dialog-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-56-h-78ffa-e-shown-in-the-bale-dialog-/error-context.md) |
| Spoilage and combustion are attributed to a lot and its moisture | gap holds | gap: combustion is a wordless badge - there is no moisture cause, capped loss or remaining quantity, and the overnight spoilage charge is not narrated on the windrow or lot (equipment-desk.tsx:2696-2701); spoilage is integer-floored so ordinary lots never lose (M2), and combustion risk never decays (M3) [assertion: Error: expect(locator).toBeVisible() failed] |
| A moisture label cannot be forged or overwritten | gap holds | gap: the lot row shows no storage, bale day or "recorded at bale time" note, so a player may expect to edit the moisture label - the no-overwrite rule is never shown [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw windrow or lot id appears; both are pickers showing moisture and free capacity | gap holds | gap: windrow rows print the raw field id in mono, and no windrow or hay-lot picker exists [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| Moisture is unit-labelled and read-only, with the reading's age and the threshold line… | gap holds | gap: no read-only moisture field is labelled with its reading age, and the threshold is a gauge target rather than a labelled line with its value [assertion: Error: expect(locator).toBeVisible() failed] |
| The bale dialog previews capacity and expected loss, and ends in an in-dialog mint… | gap holds | gap: no bale dialog exists - the generic form has no capacity or expected-loss preview and no in-dialog mint receipt or refusal stage [assertion: Error: expect(locator).toBeVisible() failed] |
| A refused bale keeps the windrow curing and names the next check; provenance cannot be… | gap holds | gap: there is no refused-bale stage, so the next check is not named and the windrow curing state is not shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the wet-hay refusal and asserts no lot is minted | gap holds | gap: the wet-hay refusal and the no-lot-minted outcome cannot be observed because no bale flow exists in the desk; the engine path does refuse before any mint (stage 4) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Storage capacity and lot provenance are shown in the bale dialog` fails before its gap marker: Error: a full store refuses a bale · expect(received).toBe(expected) // Object.is equality · Expected: "STORAGE_FULL" · Received: undefined.



### Notes

- `get_storage_status` does publish `intakeRules.baleIntake.refusalCode: 'STORAGE_FULL'` (storage.ts:224-230, exposed at observability.ts:389), but `intakeRules` is a nested object and is dropped from `details` (sessions/manager.ts:337-350), so the assertion receives `undefined`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the curing state before a cut: windrow moisture, drying trend, rain risk and the feed budget.
- Cut with real weather: starting moisture is weather-derived, never a declared quality label.
- Let the Night pass dry windrows and charge spoilage independently.
- Bale safely: refuse wet hay, respect storage capacity, record provenance and mint an ordinary hay lot.
- Cap and attribute wet-bale combustion instead of a silent loss.
- See the outcome as a real feed, cash or loss delta on a fixed seed.
- Learn the cost of wet hay from a recap that compares early, on-time and late bales.
- Accessibility: moisture as number with unit and threshold, trend as arrow plus words, combustion as icon + text + number, a keyboard path to confirm, 360 px stacking, axe-clean with the bale dialog open.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Windrow card: moisture, trend, rain risk, reading age | partial | partial | partial | `equipment-desk.tsx:2575-2630` shows `moisturePct`, a gauge with `safeMoistureMaxPct` as target, quality, `rainHits`, `rainRiskDays`, `daysCuring`, `cureAdvice` and the bale-window estimate; no trend arrow text and no reading age (`ForageWindrowView`, `protocol.ts:3181-3206`) |
| Cut preview with weather-derived moisture | partial | partial | partial | The cut window line is shown (`equipment-desk.tsx:2559-2568`), the mow action is generic (`action-catalog.ts:279-290`), and `cutMoistureBandPct` exists only in `manage_forage status` (`registry-work-order-forage.ts:277-291`) |
| Night drying and spoilage shown | partial | partial | no | `advanceForageNight` dries and spoils (`forage.ts:779-960`); the desk never narrates the overnight change, and the day recap shows only the generic delta |
| Bale safely: refusal, capacity, provenance | partial | partial | partial | Engine refuses wet hay and gates capacity (`forage.ts:1005-1045,1080-1120`); the desk's Bale button opens the generic form with only `field_id` prefilled (`equipment-desk.tsx:2646-2659`) |
| Combustion capped and attributed | partial | partial | partial | Lots carry `heatingRisk` and `combustionRiskPct` badges (`equipment-desk.tsx:2696-2701`; `protocol.ts:3167-3179`), the cap is `FORAGE_COMBUSTION_MAX_LOSS_SHARE`, and the notice is posted (`forage.ts:153-154,830-895`); the desk shows no cause or capped loss |
| Outcome delta for the year | partial | partial | no | The season recap has a forage-reserve line (`season-recap.ts:564-570`); no cash, feed or combustion delta by bale timing |
| Learn the cost of wet hay | no | no | no | No early/on-time/late comparison exists in any recap |
| Feed budget and storage card | no | partial | partial | `forageCoverDays` and `forageBudgetClosure` (`forage.ts:1561-1680`) are reachable only via `manage_forage status` (`registry-work-order-forage.ts:262-361`); the desk lists lots without capacity |
| Bale dialog preview and receipt | no | partial | no | Shared stages exist (`action-dialog.tsx:86,427-443,883-983`) but the forage form has no capacity or expected-loss preview |
| Accessibility: unit + threshold, word + icon | partial | partial | partial | `MetricGauge` carries `aria-valuetext` with a target marker (`game-ui.tsx:136-196`); combustion badges are icon-only `RiskBadge`s |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The bale dialog is the generic work order: the Bale button prefills only `field_id` (`equipment-desk.tsx:2646-2659`), while storage lot, machine and operator arrive as plain generic fields (`action-catalog.ts:302-312`).
- Capacity is invisible before submit: `FORAGE_STORAGE_CAPACITY_KG` (`forage-constants.ts:22-29`) and the engine's `STORAGE_FULL` payload with `availableKg`, `requiredKg` and `nextStorage` (`forage.ts:1080-1120`) never reach the desk.
- Provenance is fixed by the engine (`forage.ts:1160-1189`) but the lot row shows no storage, bale day or "recorded at bale time" note, so a player may expect to edit the moisture label.
- The drying trend is not stated: `moistureBandReason`, `cureAdvice` and `daysToBaleWindow` exist (`protocol.ts:3181-3206`), but the card prints a static percentage and a horizon estimate without an arrow or words describing the direction.
- Combustion is a wordless badge: `RiskBadge level="high"` (`equipment-desk.tsx:2699-2701`) with no moisture cause, capped loss or remaining quantity.
- The overnight story is missing: the Night cure and spoilage charge (`forage.ts:779-960`) appear only in the generic day recap, not on the windrow or lot.
- No feed budget on the desk even though the engine publishes cover days; the pasture reserve appears elsewhere (`season-recap.ts:564-570`), which fragments the hay story.
- The cut preview cannot show the weather-derived starting moisture band, so the first number a student sees arrives after committing.

## Proposed UX

- Keep forage inside the Equipment desk but give it a real section header with two cards: **Windrows curing** and **Hay storage**, plus a one-line season strip.
- **Windrow card:** field + crop chip, a big moisture number with `%` and a threshold line labelled `safe 15-18%`, a trend row with an arrow glyph and words ("falling - 2.1%/day"), the reading age ("read this morning"), a rain band ("shower in 2 days - 8 mm" from the weather strip), quality, and `bale in ~1 d (est.)` or `no window in 7 days (est.)`. Verbs: Rake, Bale.
- **Cut preview:** field, crop, acres and the weather-derived starting moisture band, with what a cut commits (machine, operator, one round).
- **Bale dialog** (ChoreWizard, 2 steps): step 1 picks the windrow (moisture, trend, status); step 2 picks the storage kind showing free capacity of total, monthly loss and cost per kg. A moisture bar draws the value against the safe maximum. Review states the prognosis in words: "At 19% this is over the 18% band: the engine will refuse and it keeps curing tonight", or "At 17% it will bale; wet-bale risk 8%". Confirm is labelled `Bale - will be refused` when over the threshold.
- **In-dialog receipt:** lot id, moisture, storage slot, provenance stamp, kg and value per kg; or a refusal stage with the threshold, the reason and the next check, keeping the dialog open with a "Check again tonight" path.
- **Hay storage card:** each lot with moisture, kg, storage kind, spoilage per month, combustion risk as word + icon + percent, test status and RFV when tested; a feed budget line beside it ("cover 42 days for 120 head; target 180").
- **Combustion alert:** the lot, the moisture that caused it, the capped loss ("lost 480 kg: 20% cap"), what remains and the journal link.
- **Season strip:** early / on-time / late bales with average moisture, kg, cash and combustion losses, fed from lots and notices.
- **Empty state:** "No hay in storage. The first cut window is on the weather strip - check the drying trend before you cut."

## Data and server needs

- Add storage capacity to the equipment desk view: per kind `capacityKg`, `occupiedKg`, `freeKg`, `monthlyLossPct` and `costCentsPerKg` (`forage-constants.ts:7-29`, occupancy as in `forage.ts:1085-1100`).
- Extend `ForageWindrowView` with the reading day or age, a drying-trend value and the cut moisture band (`protocol.ts:3181-3206`; `projectForageWindrows`, `forage.ts:643-778`).
- Extend `ForageLotView` with `storageId`, harvest day/year, `foragePriceFactor` and `testedRfv` (all on the engine lot, `forage.ts:221-243`, but not in `protocol.ts:3167-3179`).
- Expose `forageCoverDays` and `forageBudgetClosure` on the desk (`forage.ts:1561-1680`).
- Turn combustion and bale-refusal notices into structured alerts with lot, cause, lost kg, capped share and remaining kg (`forage.ts:881-895,1260-1300`).
- Feed recap rows from lots and notices: bale timing class, average moisture, kg, value and combustion loss.
- Keep the moisture label read-only everywhere: it is stamped at bale time and no caller argument may overwrite it.

## Accessibility

- Moisture is a number with `%` and an explicit threshold line plus text (`safe max 18%`), never a colour band alone; the trend carries an arrow and words.
- Combustion risk is an icon, a word and a number in one chip; the storage list stays useful without the barn illustration.
- Keyboard path: windrow card -> Bale -> storage kind -> confirm -> receipt/refusal, with focus returned to the windrow; the dialog closes on Escape and never traps.
- Reduced motion: the moisture value steps to its new number instead of animating a gauge; the lot appears settled.
- At 360 px the bale dialog stacks the moisture line, threshold and capacity above a sticky footer with no horizontal overflow; its controls are 44 px.
- Axe reports no serious or critical violations with the bale dialog open; the moisture value's accessible name includes the unit and the threshold and matches the visible text.

## Player mental model and learnability

- **Prerequisites:** hay must dry before baling, and wet hay heats in storage.
- **Likely misconception:** "hay that looks dry is safe", or "rain only matters at cutting" - the windrow card shows moisture as a number and the storage card shows what a damp lot does overnight.
- **First success:** baling at the right moisture and seeing a clean lot with provenance in the barn.
- **Teaching order:** cut -> cure -> moisture -> bale -> storage -> spoilage or combustion, with the threshold line appearing before the first bale.
- **Safe practice:** a small practice windrow with a dry forecast and a generous storage lot, where a refusal costs nothing.

## Usability risks

- **One moisture reading is trusted for the whole day** - prevention: the card shows the reading's age and the trend; recovery: the bale dialog re-reads the current value before confirm.
- **Wet hay is baled to save time** - prevention: the refusal states the threshold and the expected loss; recovery: the windrow keeps curing and the dialog offers the next check.
- **Storage overflow is discovered at bale time** - prevention: free capacity of total sits in the bale dialog; recovery: free a lot or sell the oldest hay.
- **A lot's moisture label is assumed editable** - prevention: provenance is shown as recorded at bale time; recovery: the receipt is the truth.
- **The bale button is enabled just over the threshold** - prevention: it reads `Bale - will be refused` with the gap; recovery: the wait-for-cure option and the trend.
- **Free capacity is read as total capacity** - prevention: `free 120 of 400 bales` is written beside the picker; recovery: the storage card lists lots with quantities.
- **Trust risk: the bale-window estimate is read as a promise** - prevention: the `est.` tag and the horizon are always shown; recovery: the daily re-projection.

## Emotional experience and pacing

- **Before:** opportunity - the grass is ready and the forecast has a gap.
- **During:** sky-watching tension as the moisture falls slowly and the rain band moves closer.
- **After:** satisfaction from a barn of good hay, or the sting of a hot bale with a clear cause.
- **Peak and ending:** the peak is baling just before the rain; the ending is the winter feed budget. Remove spreadsheet fatigue: few numbers, each deciding something.

## Juice and feedback moments

- **Overnight cure** (level 1): the moisture value falls with a short tick and the trend words update; reduced motion: final number; sound: none.
- **A bale is minted** (level 2): the lot appears in storage with its provenance stamp and moisture; reduced motion: static lot; sound: one soft bale drop, opt-in.
- **Combustion alert** (level 2): the lot card takes an amber warning with the capped loss and remaining kg; reduced motion: static card; sound: one low warning note, opt-in.

## Open questions

- How many windrows can a player track before the forage planner becomes a list?
- Should spoilage be visible before a lot is opened, or discovered on use?
- How harsh should a first wet-bale combustion be before it stops teaching and starts punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Windrow moisture and its trend are visible before cutting and baling.
- [ ] The bale action refuses wet hay with a plain reason.
- [ ] Storage capacity and lot provenance are shown in the bale dialog.
- [ ] Spoilage and combustion are attributed to a lot and its moisture.
- [ ] A moisture label cannot be forged or overwritten.
- [ ] No raw windrow or lot id appears; both are pickers showing moisture and free capacity.
- [ ] Moisture is unit-labelled and read-only, with the reading's age and the threshold line beside it.
- [ ] The bale dialog previews capacity and expected loss and ends in an in-dialog mint receipt or refusal.
- [ ] A refused bale keeps the windrow curing and names the next check; provenance cannot be edited.
- [ ] A test names the wet-hay refusal and asserts no lot is minted.

## Core dependencies (out of scope)

- Drying physics, the maximum drying air temperature, spoilage and the combustion cap are engine-owned; the UI displays their results.
- Seeded daily weather drives windrow moisture; the UI shows the weather-derived value and never accepts a caller-declared label.
- Storage capacity, lot provenance and the ordinary hay lot are engine authority; the UI reflects them.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
