# Transplant chill and establishment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Nursery card already shows the seeded night low with its band, a health x night-cold establishment estimate, the frost gate and the warm-window alternative, and the engine consumes a batch exactly once; but the hand-off is the generic action form with a prefilled batch id and no night choice, there is no Hold verb, no in-dialog receipt, and the settled population and warm counterfactual are honestly declared not published.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/71-transplant-chill-establishment-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 271 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The batch card shows readiness, plugs, night temperature and the window | gap holds | gap: the nursery card has no batch on a starter farm; when a batch exists it shows readiness, plugs, "Tonight" and the window as separate rows rather than one batch card with a night temperature and its band; TCE-02: the chill factor is computed only inside the hand-off after the batch is consumed, so no pre-plant night read is published [assertion: Error: expect(locator).toBeVisible() failed] |
| Establishment is derived from the night weather, not a caller-supplied bonus | gap holds | gap: establishment is shown only as a per-batch gauge labelled "health x night cold"; the hand-off dialog never shows the derivation, so nothing proves the caller cannot supply a bonus; TCE-01: the factor resolves a parallel regime instead of the run's persisted climate, and TCE-05: it is stepwise on tMinC only [assertion: Error: expect(locator).toBeVisible() failed] |
| One hand-off consumes one batch exactly once | gap holds | gap: no hand-off dialog shows the one batch and its field, and no completed hand-off is kept on the card to prove a batch cannot be planted twice; TCE-06: the engine has no direct one-consumption guard - only the pending planting order makes a double hand-off indirect [assertion: Error: expect(locator).toBeVisible() failed] |
| The stand population and quality effect appear after hand-off | gap holds | gap: the stand reconciliation shows population against target only when a transplant credit exists, and there is no quality effect line; TCE-03: on default zoned fields the positive bonus is applied at 1/100 scale, and population reaches yield but not grade [assertion: Error: expect(locator).toBeVisible() failed] |
| The recap shows a warm-window counterfactual | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-71-t-92e01-warm-window-counterfactual-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-71-t-92e01-warm-window-counterfactual-/error-context.md) |
| Forecast uncertainty and unpublished values are shown honestly | gap holds | gap: no batch exists to carry a night band, so the uncertainty range ("°C (80%)") is never rendered; the card's honest not-published notes only appear once a batch is raised; TCE-04: the chill uses regional weather, not the destination field's frost pocket [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or batch id appears in the hand-off dialog; batch and field are… | gap holds | gap: there is no hand-off dialog; batch cards print the raw batch id in mono and the button opens a generic tool form, not batch and field pickers [assertion: Error: expect(locator).toBeVisible() failed] |
| The night is chosen from candidate nights with low bands, and the establishment figure… | gap holds | gap: the night is not chosen at all - the hand-off form takes a date field - and the establishment gauge carries no unit-labelled percentage with an estimate label outside an existing batch; TCE-02: the settlement always reads the current clock day, so waiting for a warmer night is advice the dialog cannot act on [assertion: Error: expect(locator).toBeVisible() failed] |
| The dialog compares tonight with the warm window before Confirm, and the receipt… | gap holds | gap: the batch card compares tonight with the warm window, but the hand-off dialog does not, and no receipt repeats the night low and the settled stand; TCE-02: the warm window is a read-only line, not a selectable night [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the dialog has no horizontal overflow, Confirm and Hold are 44 px, and axe is… | gap holds | gap: there is no hand-off dialog to open, no Hold button, and the shared button size is h-8 (32 px), below 44 px [assertion: Error: every target is at least 44 px tall] |
| A test names the behaviour: a frost night lowers the persisted establishment, one… | gap holds | gap: no hand-off can be made in the UI, so a frost night cannot lower a persisted establishment and the stand card cannot pair the factor with the population; the engine does apply the factor to population and health (stage 3), but TCE-03 dilutes the bonus on zoned fields [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The recap shows a warm-window counterfactual` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.

<!-- test-run-evidence:end -->

## What the prompt asks for

- A batch read: readiness, plug count, age, night temperature and the planting window before hand-off.
- Establishment derived from the seeded night cold and batch health, shown as an estimate - not a caller bonus.
- A hand-off dialog with a batch picker, a field picker, and a night chosen from candidate nights with their low bands.
- One hand-off consuming one batch exactly once, with the field population set from the persisted factor.
- A stand card carrying the population, establishment and quality effect after hand-off.
- A warm-window comparison and a season recap of a cold night against a warm counterfactual.
- Frost warnings that keep the warm window selectable, and a Hold that names its aging risk.
- An in-dialog receipt (batch, field, date, night low, establishment, population set) before Done.
- Accessibility: night temperature as number plus band plus frost word, percentages with tabular figures, a keyboard path, 360 px stacking, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch card: readiness, plugs, age, night, window | partial | partial | yes | `nursery-card.tsx:88-267` shows crop, plugs, health, window and night low; there is no batch age, and readiness is only days-to-ready. The view comes from `transplantView` (`observe-views.ts:5915-6080`). |
| Night forecast with band and frost flag | yes | no | yes | `nursery-card.tsx:161-214` pairs the low with the weather band and the frost gate; `windowForecast` carries `nightMinC` and frost fields (`observe-views.ts:6000-6025`). |
| Establishment as a seeded estimate | yes | no | yes | `MetricGauge ... estimate` (`nursery-card.tsx:175-191`) reads `expectedEstablishmentPct` from `transplantEstablishmentPreview` (`transplants.ts:341-389`). |
| Hand-off dialog: batch picker, field picker, date | partial | partial | yes | `plant-transplants` targets a field but the batch is a prefilled hidden id and there is no date select (`action-catalog.ts:1556-1566`; `nursery-card.tsx:250-265`). |
| One batch consumed once | partial | partial | yes | `useTransplantBatch` removes the batch (`transplants.ts:445-520`), but the card keeps no completed-hand-off record; only the field credit appears (`nursery-card.tsx:321-345`). |
| Hold with the next window and aging risk | no | no | no | No hold tool exists; the batch simply expires at `readyThroughDay` (`transplants.ts:466-472`). |
| Stand card with population and quality effect | partial | partial | yes | `field-stand-card.tsx:542-548` shows the establishment credit beside the stand; `populationBonusSplit` publishes population and target (`observe-views.ts:764-782`). |
| Warm-window comparison before Confirm | partial | no | partial | A read-only "Warm window" line (`nursery-card.tsx:215-249`) from `transplantNightForecast` (`transplants.ts:391-443`); it is not a choice in the dialog. |
| Season recap counterfactual | no | no | no | The card says the counterfactual is not published (`nursery-card.tsx:309-312`); the recap has no transplant row (`season-recap.ts:347-450`). |
| In-dialog receipt | partial | partial | no | The generic `ActionDialog` has a receipt stage (`action-dialog.tsx:86-87,443-455`) but no batch, night or establishment lines. |
| No raw id or tool name on the surface | no | partial | no | The batch id is the visible handle (`nursery-card.tsx:120-122`) and alerts print "call raise_transplants" (`transplants.ts:596-609`) with the raw next step (`nursery-card.tsx:288-290`). |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The batch id is the player's handle: `TRANS-...` in mono (`nursery-card.tsx:120-122`) and engine alert prose naming tools (`transplants.ts:596-609`), with `enablingTool` printed as the next step (`nursery-card.tsx:288-290`).
- No dedicated hand-off dialog: `plant-transplants` opens the generic form with a hidden prefilled batch and a bare `frostOverride` boolean (`action-catalog.ts:1556-1566`), so the warm-window line cannot be acted on.
- No night choice: the settlement always reads the current clock day (`transplants.ts:481-486`), so "wait for a warmer night" is advice the player cannot follow inside the dialog.
- No Hold verb and no aging cost: nothing lets the player keep a batch deliberately with its risk priced.
- No receipt: after Confirm the batch, field, night low, establishment and the population basis are not repeated in the dialog.
- The completed hand-off disappears: no card line records field and date, so a double-plant attempt is answered only by an engine `UNKNOWN_ID`.
- The stand's settled population is not posted on the nursery card even though `populationBonusSplit` carries it, so the estimate and the settled number never meet.
- The warm counterfactual is absent from the recap, so the season cannot show what a cold night cost.

## Proposed UX

- **Nursery desk** (a tab on the Crop desk is enough) with one batch card per batch: `Pumpkin · 1,200 plugs`, `Ready day 144 · window closes day 158 (10 days left)`, `Health 92%`, `Tonight 4 °C · band 1-6 °C (80%)`, `Frost risk: stand may fail - override required`, and a gauge `Expected establishment 88% (est.)` with `about 1,056 plugs survive; the stand is set at settlement`.
- **Two-night comparison** as a small table above Confirm: `Tonight 88% (est.) · frost` against `Day 146 95% (est.) · 2 days of waiting, window closes day 158`; the warm row is selectable, the frost row is not removed.
- **Hand-off dialog**: batch picker (crop, plugs, health, window), field picker (name, acres, prepared state), night select from the candidate nights with their bands, a note `One batch is consumed by this hand-off`, and a **Hold** button that says `Holding keeps 92% health but the window closes in 10 days`.
- **Receipt in the dialog**: batch, field, night low, establishment estimate, `population set at the planting settlement` - not a plug arithmetic - with `Plant another batch` before Done.
- **Stand card**: `Settled stand 1,020 of 1,100 target · establishment credit 1.8% · quality effect`, reading the persisted credit rather than re-deriving it.
- **Recap row**: `Cold-night hand-off: 88% (est.) versus 95% on the warm night - about 7% of stand, priced as a model estimate`, shown only when the engine can publish the counterfactual; otherwise an honest unavailable line.
- **Empty state**: `No batches ready. The nursery grows plugs; the hand-off card opens when a batch is ready.`

## Data and server needs

- A completed hand-off record on the transplant view (batch, field, date, night low, establishment) so the card can show what happened.
- A hold action, or an explicit aging rule the dialog can price, before a Hold button is offered.
- A night/day argument for the hand-off if the dialog is to schedule a warmer night; today the settlement uses the clock day (`transplants.ts:481-486`).
- The warm-counterfactual price and yield delta, or an explicit unavailable state (`nursery-card.tsx:309-312`).
- Batch age and any hardening measure if they are ever tracked; today only `healthPct` exists (`transplants.ts:73-83`).
- Readiness as a percent only if the engine publishes one; otherwise keep days-to-ready.

## Accessibility

- Keyboard: batch card -> Transplant -> field picker -> night select -> Review -> Confirm; Escape closes and focus returns to the batch card; Hold is reachable inside the dialog.
- The night is a number plus band plus frost word, never colour alone; percentages use tabular figures and carry "est." when projected.
- 360 px: the batch card and dialog stack in one column; the comparison rows and field picker fit without horizontal overflow; Confirm and Hold are 44 px targets.
- Reduced motion: the stand meter fills without animation.
- Plain language for "establishment", "plug" and "hardening off" - already glossed (`glossary.ts:79-99`).
- The establishment gauge's accessible name includes the percentage and the word "estimate"; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** transplants must root; cold nights slow or kill establishment; a batch is finite.
- **Likely misconception:** "If the batch is ready, plant it." Readiness is not a safe night - the dialog shows both.
- **First success:** a warm hand-off producing a full stand.
- **Teaching order:** batch readiness -> night forecast -> establishment estimate -> hand-off -> stand -> counterfactual.
- **Safe practice:** practice mode with a hardy crop and a mild first night.

## Usability risks

- **The estimate is read as a guarantee** - prevention: the gauge says "est." and carries the night band; recovery: the stand card posts the settled population.
- **The batch is double-consumed** - prevention: the dialog shows one batch and its field, and the picker removes consumed batches; recovery: the completed hand-off stays on the card.
- **The warm-window cost is hidden** - prevention: the comparison shows the window closing day beside the warmer night; recovery: Hold prices the aging.
- **Trust risk: the stand disagrees with the estimate** - prevention: the stand card shows the credit and the population together; recovery: the journal line names the night temperature.
- **A frost night is disabled with no reason** - prevention: the row carries "frost expected - stand may fail" while the warm night stays selectable.

## Emotional experience and pacing

- **Before:** parental pride in the trays.
- **During:** a focused decision as the frost band narrows.
- **After:** either a full stand or the quiet lesson of a cold night.
- **Peak and ending:** the peak is the hand-off confirmation; the ending is the stand card. Remove the feeling that the weather is arbitrary.

## Juice and feedback moments

- **Batch reaches ready** (level 2): the tray card fills and the ready chip appears; reduced motion: static chip; sound: a soft chime, opt-in.
- **Hand-off completes** (level 3): the plugs set into the field and the stand meter fills; reduced motion: final meter; sound: one planter pass, opt-in.
- **Frost warning** (level 2): the night dial turns to a frost word with the warm alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the establishment formula should the player see, versus only its inputs?
- Should the nursery be its own desk or a tab on the Crop desk?
- Is the warm counterfactual best shown at hand-off or in the recap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The batch card shows readiness, plugs, night temperature and the window.
- [ ] Establishment is derived from the night weather and health, not a caller bonus.
- [ ] One hand-off consumes one batch exactly once and the completed hand-off is recorded.
- [ ] The stand card shows the settled population and the quality effect.
- [ ] The dialog compares tonight with the warm window before Confirm.
- [ ] The night is chosen from candidate nights with low bands, and the establishment figure is unit-labelled and marked an estimate.
- [ ] Frost risk is explained on the disabled night while the warm night stays selectable.
- [ ] No raw tool name, JSON or batch id appears in the dialog; batch and field are pickers.
- [ ] The receipt repeats the night low and the settled stand basis afterwards.
- [ ] At 360 px the dialog has no horizontal overflow, Confirm and Hold are 44 px, and axe is clean.
- [ ] A test names the behaviour: a frost night lowers the persisted establishment, one hand-off consumes the batch once, and the stand card shows the factor with the population.

## Core dependencies (out of scope)

- Establishment from night temperature and health, batch consumption and the population settlement are engine transplant rules (`transplants.ts`).
- Night temperature comes from engine weather; the UI shows the band and the frost flag.
- Yield, NAV and the warm counterfactual are engine settlement.
