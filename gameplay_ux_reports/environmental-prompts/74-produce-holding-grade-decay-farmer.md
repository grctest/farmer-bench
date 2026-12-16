# Produce holding and grade decay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine derives holding loss from catalog profiles, clamp condition, cellar temperature and humidity, persists the decayed grade at Night and prices it lower at every outlet; the Storage desk shows the current grade, clamp word, temperature, humidity and holding window, but it never projects the next grade, never shows the clamp multiplier, and offers no sell-now-versus-hold comparison.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/74-produce-holding-grade-decay-farmer.e2e.ts` · 13 expected · 2 unexpected · 0 flaky · 295 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The lot card shows holding hours, clamp condition, current grade and projected grade | gap holds | gap: lots show held days and risk words, but there is no clamp condition and no projected grade beside the current grade; PRD-03: the consolidated observation has no produce row and no projected grade, and PRD-06: hold_produce can report zero loss before the first stored stamp [assertion: Error: expect(locator).toBeVisible() failed] |
| The decay profile comes from the crop catalog, not a caller label | gap holds | gap: no decay profile is displayed at all, so it is neither attributed to the crop catalog nor distinguishable from a caller label; the engine selects the catalog produce profile by crop id (stage 2), but the desk shows neither the profile nor its basis [assertion: Error: expect(locator).toBeVisible() failed] |
| Holding loss persists to the lot on the Night cadence | gap holds | gap: the desk shows holding days and a holding-window badge, but no persisted holding-loss line on the lot and no journal line tying the days to the grade; the Night pass itself writes loss, chilling share, grade and value back onto the lot (stage 3), but quantity is not reduced and none of the write is surfaced [assertion: Error: expect(locator).toBeVisible() failed] |
| A cool, humid clamp visibly reduces the loss multiplier | gap holds | gap: there is no clamp card and no loss multiplier readout, so clamp condition can never be shown to reduce it (the engine prices warm, wet and frozen clamps at 1.8x, 2.4x and 3x); PRD-02: protect_clamp charges a produce lot but changes no decay multiplier, and PRD-01: the linked cooler and the day's weather are ignored, so only a manual hold reading can cool the lot [assertion: Error: expect(locator).toBeVisible() failed] |
| The decayed grade settles at the lower price through every outlet | gap holds | gap: the guided sale shows one estimate and a price ladder; no outlet comparison shows the decayed grade pricing lower at every outlet; the engine does price the decayed grade through GRADE_DISCOUNTS at every outlet (stage 5), but no player surface reconciles it [assertion: Error: expect(locator).toBeVisible() failed] |
| The recap shows a clamp counterfactual | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-74-p-a802e-ows-a-clamp-counterfactual-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-74-p-a802e-ows-a-clamp-counterfactual-/error-context.md) |
| No raw tool name, JSON or lot id appears on the produce desk; lots and outlets are… | gap holds | gap: storage rows print raw lot and product ids in mono, and there is no outlet picker showing accepted grades [assertion: Error: expect(locator).toBeVisible() failed] |
| Clamp temperature and humidity are bounded, unit-labelled and defaulted to the safe… | gap holds | gap: there is no clamp dialog - no temperature or humidity inputs with bounds, units or safe-band defaults, and no hold-days input; hold_produce accepts temperature and humidity but is absent from the action catalog, and PRD-01 means a cooler setting would be ignored anyway [assertion: Error: expect(locator).toBeVisible() failed] |
| The comparison shows sell-now against hold-to-target with the grade-drop risk before… | gap holds | gap: there is no hold-or-sell comparison, so sell-now is never set against hold-to-target with a grade-drop risk, and no receipt repeats grade and net; PRD-03: the projection exists only behind the write action hold_produce [assertion: Error: expect(locator).toBeVisible() failed] |
| The projected grade is labelled an estimate with a confidence note; an unavailable… | gap holds | gap: there is no grade projection at all, so it carries no estimate label, no confidence note and no unavailable state; PRD-03: no read-only produce projection is published, and PRD-04: a zero-hour cold reading already grades chilled [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-74-p-65b13-the-comparison-dialog-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-74-p-65b13-the-comparison-dialog-open-/error-context.md) |
| A test names the behaviour: a cooler clamp lowers the loss multiplier, the Night write… | gap holds | gap: there is no clamp to cool, no Night grade write shown and no outlet comparison, so the whole chain is unexercisable; PRD-01: a cooler does not slow the decay and PRD-02: protecting the clamp changes nothing for produce [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The recap shows a clamp counterfactual` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe violation with the comparison dialog open at 360 px: `label-content-name-mismatch: Elements must have their visible text as part of their accessible name` (from `axeClean` at ../support/probes.ts:240).
<!-- test-run-evidence:end -->

## What the prompt asks for

- A lot card with holding hours, clamp condition, current grade and the projected grade before a sale decision.
- A decay profile taken from the crop catalog rather than a caller label.
- Holding loss that persists to the lot on the Night cadence, so the morning number is what the player acts on.
- A clamp whose condition and effect are visible, with cool, humid settings reducing the loss multiplier.
- The decayed grade settling at the lower price through every outlet, with no escape channel.
- A comparison of sell-now against hold-to-target with expected price and loss.
- A season recap with a clamp counterfactual.
- An in-dialog receipt: lot, outlet, grade at sale, quantity, price, deductions, holding-loss line, net.
- Honest states for an unavailable projection, and outlets that reject a grade shown disabled with a reason.
- Accessibility: grade as word plus chip, units and tabular figures, a table equivalent for the decay line, 360 px stacking, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card: holding hours, clamp, grade, projection | partial | partial | partial | The passport shows grade, clamp, holding temperature/RH and wet holding (`lot-quality.ts:441-505`; `storage-desk.tsx:168-330`), and the risk table shows held days against the window (`storage-desk.tsx:810-875`); no projected grade exists. |
| Decay profile from the crop catalog | partial | partial | partial | The engine reads catalog profiles (`crop-quality.ts:704-765`), but the UI shows neither the profile nor its basis. |
| Holding loss persists at Night | partial | partial | partial | `advanceStoredCropQuality` and the clamp multiplier settle at Night (`crop-quality.ts:1450-1520`); the desk shows the resulting loss percent but not that it was written, and no journal line ties the days to the grade. |
| Clamp adjust with preview | no | partial | no | Only `protect_clamp` is offered in the `manage_storage` action list (`action-fields.ts:180-193`) with structure and lot fields (`715-733`); there is no temperature or humidity control, though `hold_produce` takes them (`tools/registry/storage.ts:3099-3200`). |
| Sale ticket with grade, price, deductions | partial | partial | yes | The haul wizard quotes net proceeds (`haul-plan.ts:55-95`) and the lot passport flags grade risk (`lot-quality.ts:766-770`); grading and dockage settle in `elevator.ts` via `settle_elevator` (`action-catalog.ts:737-742`). |
| Compare sell-now versus hold-to-target | no | no | no | No comparison surface exists in any mode. |
| Outlets rejecting the grade, disabled with a reason | partial | partial | yes | The market desk lists channels, but a rejected grade is not shown as a disabled row with its reason in the lot flow. |
| Season recap clamp counterfactual | no | no | no | The recap has no storage section (`season-recap.ts:347-450`). |
| In-dialog sale receipt | partial | partial | no | The generic `ActionDialog` receipt stage exists (`action-dialog.tsx:86-87,443-455`) but carries no holding-loss line. |
| No raw ids or tool names | partial | partial | no | Lot ids head tables (`storage-desk.tsx:845-850`), the structure detail prints `Enabling tool` (`storage-desk.tsx:445`), and the journal prints the raw tool (`journal-panel.tsx:690-720`). |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- No projected grade or decay strip: the card shows today's grade and the holding window but never the next drop, its day or its confidence (`storage-desk.tsx:810-875`; `lot-quality.ts:366-540`).
- The clamp multiplier is invisible: `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:263-273`) prices warm, wet and frozen clamps at 1.8x, 2.4x and 3x, yet the desk shows only the word.
- Clamp management is a single paid `protect_clamp` with no condition inputs and no preview (`action-fields.ts:180-193,715-733`; `crop-quality.ts:2548-2570`).
- `hold_produce` records temperature and humidity but is absent from the action catalog, so the Guided Farm cannot set a cooler or a drier store (`tools/registry/storage.ts:3099-3200`).
- No sell-now versus hold-to-target panel, so the player cannot see a premium evaporating against a price gain.
- No season clamp counterfactual and no reconciliation of holding loss against sale price.
- Rejected outlets are not presented as disabled rows with `does not take grade C today`, so the grade's market consequence is discovered only at settlement.
- Raw ids and enabling tools are the handles on the storage surfaces.

## Proposed UX

- **Lot card** on the Storage desk: `Carrots · 480 cwt · Grade No. 1`, `Held 6 of 21 days (catalog window)`, `Clamp protected · 4 °C · 92% RH`, and a projected line `Projected in 5 days: No. 2 (est., medium confidence)` with the projection drawn as an outline chip, visibly distinct from the solid current grade.
- **Decay strip**: a simple downward grade line with the sell-now point and a target marker; a table equivalent lists day, grade, expected price and loss percent.
- **Clamp card**: condition word, temperature, humidity, `Loss multiplier x1.0 (protected)` against `x1.8 warm · x2.4 wet · x3 frozen`, and an adjust dialog with bounded temperature and humidity inputs defaulted to the safe band and the current setting.
- **Comparison panel**: `Sell now: $8,640 (settled quote)` against `Hold 5 days: $8,900 (est.) · grade-drop risk high` with the risk word and the reason.
- **Sale dialog**: lot picker (crop, quantity, grade chip), outlet picker listing every channel with accepted grades - rejected ones disabled and labelled `does not take grade C today` - and a preview of grade, price, deductions and holding-loss line above Confirm.
- **Receipt**: lot, outlet, grade at sale, quantity, price per unit, deductions, holding-loss line, net, then `Sell another lot`.
- **Recap**: `Clamp counterfactual: protected store kept No. 1 for 18 days; standard store would have dropped at day 9 (model estimate)`.
- **Empty state**: `No produce in store. Harvest fills the lots; the holding card opens with the first lot.`

## Data and server needs

- A projected grade, its day and a confidence note derived from the catalog decay profile (`crop-quality.ts:704-765`), or an explicit `projection unavailable for this crop`.
- The clamp loss multiplier and condition effect published beside the condition word (`crop-quality.ts:263-273`).
- Temperature and humidity controls for holding, through `hold_produce` in the action catalog (`tools/registry/storage.ts:3099-3200`).
- Accepted grades per outlet, so the disabled rows are engine truth rather than a guessed list.
- The holding-loss line on the settlement ticket (`elevator.ts`).
- A clamp counterfactual or an honest unavailable state for the recap.

## Accessibility

- Grade is a word plus a chip, never colour alone; the projected grade is outline plus `(est.)`.
- Hours, temperature, quantity and money carry units with tabular figures.
- The decay strip has a table equivalent reachable by Tab.
- Keyboard: lot card -> Compare or Sell -> Review -> Confirm; Escape closes and focus returns to the lot card.
- 360 px: lot card, decay strip and comparison stack in one column without horizontal overflow; grade chip and the sell/hold buttons are 44 px.
- Reduced motion: the projection updates without redrawing the strip.
- Plain language for "clamp", "holding loss" and "grade"; axe is clean with the comparison dialog open.

## Player mental model and learnability

- **Prerequisites:** produce spoils; cold and humid slows it; a lower grade sells for less.
- **Likely misconception:** "Holding always earns a better price." Time can cost more grade than the price gain - the comparison shows both.
- **First success:** protecting a premium grade with a good clamp.
- **Teaching order:** grade -> holding hours -> projection -> clamp -> sale -> counterfactual.
- **Safe practice:** practice mode with a forgiving crop and a short hold.

## Usability risks

- **The projection is read as certain** - prevention: label it an estimate with a confidence note; recovery: the ticket reconciles.
- **A grade drop looks like a bug** - prevention: the decay strip and the journal line show the cause; recovery: the lot history.
- **The clamp is set and forgotten** - prevention: the condition word plus a drift warning; recovery: the adjust action stays on the card.
- **Trust risk: the sale price does not match the grade shown** - prevention: the ticket repeats the grade; recovery: the outlet comparison.
- **An outlet is hidden rather than shown unavailable** - prevention: rejected outlets stay listed and disabled with their reason; recovery: the list updates as the grade changes.
- **A missing projection is read as no decay** - prevention: `projection unavailable for this crop` instead of a flat line; recovery: the holding hours and clamp stay readable.

## Emotional experience and pacing

- **Before:** the satisfaction of a full store.
- **During:** gentle tension as the clock runs and the grade slips.
- **After:** either a good sale or a resigned one.
- **Peak and ending:** the peak is the sell-or-hold decision; the ending is the season's storage recap. Remove the feeling that holding is free.

## Juice and feedback moments

- **Grade holds overnight** (level 2): the grade chip stays bright with a "held" mark; reduced motion: static mark; sound: none.
- **Clamp set cooler** (level 2): the condition dial settles and the multiplier drops; reduced motion: final value; sound: a soft cooler hum, opt-in.
- **Premium lot sells** (level 3): the ticket posts the premium line and the cash lands; reduced motion: final ticket; sound: a warm register tone, opt-in.

## Open questions

- Should the player see the exact decay curve or only the next few days?
- Is the clamp a single store or per lot?
- How much price uncertainty should the comparison show?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows holding hours, clamp condition, current grade and projected grade.
- [ ] The decay profile comes from the crop catalog, not a caller label.
- [ ] Holding loss persists to the lot on the Night cadence.
- [ ] A cool, humid clamp visibly reduces the loss multiplier.
- [ ] The decayed grade settles at the lower price through every outlet.
- [ ] The recap shows a clamp counterfactual, or says it cannot.
- [ ] No raw tool name, JSON or lot id appears as the handle; lots and outlets are pickers.
- [ ] Clamp temperature and humidity are bounded, unit-labelled and defaulted; hold days are bounded by the horizon.
- [ ] The comparison shows sell-now against hold-to-target with the grade-drop risk before Confirm, and the receipt repeats the grade and net.
- [ ] The projected grade is labelled an estimate; an unavailable projection is not drawn as a flat line.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the comparison dialog open.
- [ ] A test names the behaviour: a cooler clamp lowers the loss multiplier, the Night write persists the grade, and the decayed grade prices lower at every outlet.

## Core dependencies (out of scope)

- Decay profiles, holding loss and the clamp multiplier are engine quality models (`crop-quality.ts:263-273,704-765`).
- Night cadence and settlement are engine scheduling and market rules.
- Weather-driven holding temperature is engine weather; the UI displays it.
- A published projection and clamp counterfactual need engine support before the UI can show them.
