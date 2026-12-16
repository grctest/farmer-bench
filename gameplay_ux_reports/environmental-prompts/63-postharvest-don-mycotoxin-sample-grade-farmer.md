# Post-harvest DON and sample grade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine computes the mycotoxin index from bin state, forces sample grade at every outlet, and prices the dockage once on the ticket, and the index reaches the lot passport and market quality detail, but the sale flow never shows it, there is no bin-climate card, and the field DON risk is not carried onto the lot view.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.e2e.ts` · 12 expected · 3 unexpected · 0 flaky · 292 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The lot card shows moisture, temperature, wet-holding hours, field DON risk and the… | gap holds | gap: there is no lot card - the passport lists moisture and wet hours but no grain temperature, no field DON risk band and no mycotoxin index meter with the sample-grade threshold marked; F63-2: a harvested lot has no grain temperature, so the gate prices 20 C while the storage readout and Night pass assume 25 C, and F63-7: no readout publishes donRiskPct beside the index [assertion: Error: expect(locator).toBeVisible() failed] |
| Crossing the threshold forces sample grade at every outlet, regardless of a caller label | UNEXPECTED FAIL | Error: POST /sessions/101968a8-d685-406a-b7da-16bdf1212e59/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_27a6abeb-17da-4131-922b-2de5b003267d","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_spot","message":"Unknown argument priceCents"}]}} · expect(received).toBe(expected) // … (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-9f48b-gardless-of-a-caller-label-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-9f48b-gardless-of-a-caller-label-/error-context.md) |
| The sale ticket shows the dockage and reaches cash once | gap holds | gap: the guided sale shows one estimated settlement ticket; there is no dockage line for a sample-grade lot and no receipt reconciling the dockage against cash; F63-6: the settlement ticket's mycotoxin dockage line has no production caller, so the penalty reaches cash only through the grade [assertion: Error: expect(locator).toBeVisible() failed] |
| A cool, dry bin counterfactual is visible in the history or comparison | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-b0a39--the-history-or-comparison-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-b0a39--the-history-or-comparison-/error-context.md) |
| Hardcoded or stale readouts are labelled with their source and time, or shown as… | gap holds | gap: a lot without a moisture read prints an em dash, with no source, timestamp or unavailable state; F63-2: the same lot is priced at 20 C by the sale gate but 25 C by the storage readout, and F63-7: the index inputs (DON, temperature, coefficient source) are not published beside it [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or outlet id appears on the sale surface; the outlet is a picker… | gap holds | gap: there is no outlet picker at all - the sale channel is a button list and counterparties print raw ids such as CP-1 [assertion: Error: expect(locator).toBeVisible() failed] |
| The target moisture and temperature are bounded, unit-labelled and defaulted; the fan… | gap holds | gap: there is no bin climate dialog with target moisture and temperature inputs, their bounds, units or a live fan cost; F63-2: aeration is the only writer of grain temperature, and its persisted equilibrium target is the only climate metadata the lot carries [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale preview shows grade, dockage and net beside the best alternative before… | gap holds | gap: the guided sale previews one channel with a price ladder; no grade, dockage, index or alternative-outlet comparison is shown, and there is no receipt; F63-1: the sales readout computes the index at a hardcoded 20 C without the catalog profile, so the number shown would not even match the profile-aware grade beside it [assertion: Error: expect(locator).toBeVisible() failed] |
| The index is labelled an estimate everywhere it appears with its inputs and read time;… | gap holds | gap: where a mycotoxin index appears at all it is a bare number in the lot passport, with no estimate label, inputs or sensor read time; F63-7: donRiskPct, grainTemperatureC and the coefficient source are not published beside the index [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-34c59-sale-dialog-open---overflow/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-63-p-34c59-sale-dialog-open---overflow/error-context.md) |
| At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44… | gap holds | gap: the shared button size is h-8 (32 px), below the 44 px touch target, and the index meter and outlet comparison do not exist to measure [assertion: Error: every action target is at least 44 px tall] |
| A test names the behaviour: a lot over the threshold is sample grade at every outlet… | gap holds | gap: the sample-grade gate and the once-only dockage are engine behaviour with no player surface - no banner, outlet comparison or settlement receipt shows them to a student; the gate itself is real and shared at every grain outlet (stage 4), but F63-5 lets the spot cap disagree with it on co-storage contagion and F63-6 leaves the ticket dockage line uncalled [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Crossing the threshold forces sample grade at every outlet, regardless of a caller label` fails before its gap marker: Error: POST /sessions/101968a8-d685-406a-b7da-16bdf1212e59/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_27a6abeb-17da-4131-922b-2de5b003267d","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_spot","message":"Unknown argument priceCents"}]}} · expect(received).toBe(expected) // ….
- **New truth** - `A cool, dry bin counterfactual is visible in the history or comparison` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe with the sale dialog open: the single blocking violation is `scrollable-region-focusable: Scrollable region must have keyboard access`.
- The `Season recap` dialog never opened: `getByRole('dialog', { name: 'Season recap' })` is absent from the accessibility tree after `advanceDay` (`element(s) not found`, 20 s timeout) and the snapshot shows no dialog.
- `sell_spot` called with `priceCents` is rejected as an invalid tool call (HTTP 400, `TURN_INVALID`, `Unknown argument priceCents`), so the `CALLER_PRICING_IGNORED` tool result the spec reads is never returned.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A lot card with moisture, temperature, wet-holding hours, field DON risk as a band and the mycotoxin index on a meter with the sample-grade threshold marked.
- The index's three inputs listed beneath it, sourced from actual bin state with the read time.
- A sample-grade banner that says the lot is docked at every outlet until the index falls or the grain is blended, with the reason.
- Bin climate controls (fan, dryer) that preview the moisture and temperature trend and their cost.
- Holding weather beside the controls, with its uncertainty and how it feeds the index.
- An outlet comparison where every outlet applies the same grade and capacity is visible.
- A sale preview lining up grade, dockage estimate and net for the chosen outlet beside the best alternative; a receipt repeating them with the index at sale.
- Field Fusarium/DON risk persisting from the growing season onto the harvested lot.
- A cool, dry bin counterfactual so the lesson is visible.
- Honest stale/unavailable readouts labelled with source and time, never zero.
- Accessibility: meter as number and text band, grade as word plus chip, tabular units, reduced motion snap, plain-language DON/mycotoxin/sample grade, keyboard path, 360 px stacking, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card with moisture, temp, wet hours, index | partial | partial | partial | Storage slice forwards moisture, temperature, wet hours/limit, index and sample-grade suspicion (`observe-views-slices.ts:244-250`); the passport lists them (`lot-quality.ts:424-427,470-505`) but there is no lot card, meter or threshold |
| Index meter with threshold and inputs | partial | partial | partial | Index appears as a plain `Mycotoxin risk` row (`lot-quality.ts:149-155,313-318,501-502`); the three inputs and the 50-point line are never shown together |
| Field DON risk carried onto the lot | no | no | no | `donRiskPct` is stamped at harvest (`crop-completion-harvest.ts:1105-1170,1454`) and used in the index (`observe-views.ts:1284-1296`), but it is not on `SaleableLotView` (`protocol.ts:1093-1125`) nor the storage slice |
| Sample-grade banner at every outlet | partial | partial | partial | The sale gate has a `Sample grade` warn block (`sale-estimate.ts:270-285`) via `SaleGateBanner` (`sale-gate-banner.tsx:39-108`); the storage desk shows only a `sample grade?` badge (`storage-desk.tsx:755-759`) |
| Grade gate enforced by the engine | yes | yes | yes | `effectiveGradeForLot` caps the grade at every outlet (`drying.ts:1383-1430,1468-1474`) against the 50 threshold (`drying.ts:1240`) |
| Bin climate controls with trend | no | partial | no | Only the generic `manage_storage` form (`action-fields.ts:715-730`); aeration exists in the tool (`storage.ts:1698-1740`) with a 120 c/h fan cost (`storage.ts:271`) |
| Holding weather beside controls | no | no | no | The weather strip has a forecast (`weather-strip.tsx:40-110`) but no bin card places it beside fan or dryer controls |
| Outlet comparison with capacity | partial | partial | partial | `BuyerBoard` compares net by buyer and shows the elevator queue (`market-depth.tsx:255-440`), but the sale wizard only lists counterparty badges (`grain-sale-wizard.tsx:264-281`) and no sample-grain capacity exists (`protocol.ts:1221-1231`) |
| Sale preview beside best alternative | no | no | no | The wizard shows one estimate (`grain-sale-wizard.tsx:119-165`); no alternative outlet is lined up beside it |
| Receipt with index at sale | partial | partial | partial | The generic receipt prints settlement lines and a ticket check (`action-dialog.tsx:997-1080`); the index at sale is not stamped |
| Dockage reaches cash once | yes | yes | yes | One ticket assembles `mycotoxin_dockage` and friends (`elevator.ts:930-1000`) |
| Cool, dry counterfactual | no | no | no | The readout computes the index but no history or comparison stores a counterfactual (`drying.ts:1758-1845`) |
| Unavailable/stale readout state | no | no | partial | A lot without moisture shows `null` and the index falls to 0 (`drying.ts:1780-1800`); no `stale` or `as of` label is rendered |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The sale wizard never prints the mycotoxin index, even though the lot row carries it (`protocol.ts:1112`) and the quality detail elsewhere does (`lot-quality.ts:149-155`).
- The index is shown as a bare number with no threshold, band, inputs or read time (`lot-quality.ts:313-318`), so it reads as a lab measurement.
- `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` cannot be displayed because it is an engine constant (`drying.ts:1240`) with no projection onto the lot view.
- Field DON risk is consumed by the engine (`crop-completion-harvest.ts:1454`) and dropped before the client (`protocol.ts:1093-1125`).
- There is no bin card: fan and dryer controls exist only as a generic `manage_storage` form (`action-fields.ts:715-730`) with no equilibrium moisture, fan hours, cost or index trend (`drying.ts:1193-1208`).
- Ambient temperature and humidity are not paired with a bin, so the holding-weather band never appears beside the controls.
- No outlet capacity for sample grain is modelled or shown; the elevator view has only a generic queue (`protocol.ts:1221-1231`).
- The sale wizard closes into the generic action dialog (`grain-sale-wizard.tsx:83-97`); no receipt stays in the flow with the index at sale or a `Sell another outlet` action.
- No lot history of the index over time exists, though the wet-holding clock advances each Night (`market-system.ts:536-548`).
- A null moisture read yields index 0 rather than `unavailable` (`drying.ts:1780-1800`); the passport would render nothing, which reads as clean.
- The `bin-heating` suggestion routes to `store-grain` rather than cooling or drying (`suggestions.ts:202-224`).

## Proposed UX

- **Grain lot card** on the Storage desk, identical order for every lot: crop and bushels; moisture with safe-storage band; temperature with source and time (`bin sensor, 06:00` or `not read`); wet-holding hours against the limit; field DON risk as a band with `from the field at harvest`; and the index as a 0-100 meter with the sample-grade line marked and a band word (`Low / Watch / Sample`).
- **Index inputs block** under the meter: `24% moisture · 27 °C · 96 wet hours · as of day 141 06:00`, each line carrying its source; a stale read is `as of yesterday 06:00 - stale` and a missing one is `not read`.
- **Sample-grade banner** at the top of the card when the index is over the line: `Sample grade: docked at every outlet until the index falls or the grain is blended`, with the index value and the inputs that moved it.
- **Bin climate strip** beside the banner: `Air 18 °C · 61% RH`, `Fan equilibrium 13.2%`, a fan-hours stepper, `Cost $2.90`, and a projected index `72 -> 58 (estimate)` with `Cool this bin` and `Dry this lot` verbs.
- **Sale flow inline comparison** (inside the existing grain sale wizard, not a new panel): the chosen outlet's row with grade, dockage estimate and net beside the best alternative outlet, both using the same grade, with `no sample-grain capacity today` as a disabled but visible reason.
- **Receipt in the wizard**: outlet, grade at sale, test weight, dockage, net and the index at sale stamped on it, with `Sell another outlet`.
- **History drawer** in the lot card: the index over the season with the holding week shaded and a labelled `if held cool and dry: 21 (estimate)` counterfactual only when the engine can compute it.
- **Empty state**: `No grain in the bin. Harvest fills the lot; the index appears with stored grain.`

## Data and server needs

- `donRiskPct` and its band on `SaleableLotView` (`protocol.ts:1093-1125`) and the storage slice, since the engine already stamps it (`crop-completion-harvest.ts:1454`).
- The sample-grade threshold and the index's input values with source and timestamp, so the meter can mark the line without recomputing it.
- A bin air read (temperature, humidity) and the aeration equilibrium projection with fan cost and projected index from `drying.ts:1193-1208` and `storage.ts:1698-1740`.
- Outlet rows with grade, sample-grain capacity and net per outlet; `ElevatorView` has capacity units but no sample concept (`protocol.ts:1221-1231`).
- A lot history series for the index, or an explicit `history not available`.
- A counterfactual readout only where the engine can compute a cool, dry holding path; otherwise the UI states it cannot.
- A settled index stamp on the sale result details so the receipt can print it.

## Accessibility

- The meter also reads as a number and a text band; grade is a word plus a chip, never colour alone.
- Moisture, temperature, hours and money carry units and tabular figures; the read time is in the same line as the value.
- Reduced motion: the meter snaps to its value with a 150 ms highlight.
- Plain language for `DON`, `mycotoxin` and `sample grade` via the existing glossary entries (`glossary.ts:151-163`).
- Keyboard path: lot row -> Sell -> outlet picker -> Review -> Confirm, with Escape closing and focus returning to the lot row; the meter is announced as `index 62 of 100, sample-grade threshold 70`.
- At 360 px the meter, input lines and comparison table stack per outlet with no horizontal scroll, and outlet rows and buttons are 44 px targets.
- Accessible names contain the visible grade word; axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** wet warm grain grows mould, mould makes toxins, buyers discount suspect grain.
- **Likely misconception:** "The field was fine, so the bin is fine" - field risk is one input; warm wet holding can push a clean lot over the line, and the meter names all three inputs.
- **First success:** cooling a bin and watching the index trend flatten.
- **Teaching order:** lot -> three inputs -> threshold -> sample grade -> outlet comparison -> counterfactual.
- **Safe practice:** practice mode with a small lot and a forgiving threshold.

## Usability risks

- **The index is read as a lab test** - prevention: `estimate from bin conditions` with the inputs and read time; recovery: the grade at sale is the settled consequence.
- **Sample grade is blamed on the buyer** - prevention: the banner names the index and the threshold; recovery: the lot history shows the holding week.
- **A readout disagrees with the bin sensor** - prevention: show each number's source and timestamp; recovery: an unavailable state when the sensor is missing.
- **A spot price ignores the grade while the ticket shows one** - prevention: the comparison uses the same grade for every outlet and flags a mismatch; recovery: the ticket reconciles.
- **An outlet is disabled with an invisible reason** - prevention: it stays in the list, disabled, with `no sample-grain capacity today`; recovery: the refusal is journaled and the list names the outlets that took it.
- **Wet-holding hours stop updating and look like zero** - prevention: the stale age is shown and an unavailable chip appears when the sensor is down; recovery: the history shows the last good read.

## Emotional experience and pacing

- **Before:** wary confidence after a good harvest.
- **During:** slow dread as the wet hours climb, then agency while cooling.
- **After:** relief at a saved grade, or an honest lesson at the dock.
- **Peak and ending:** the peak is the sample-grade banner; the ending is the sale ticket. Remove the feeling that the number is arbitrary.

## Juice and feedback moments

- **Index crosses the watch band** (level 2): the meter shifts to amber with the input that moved named; reduced motion: static band; sound: one low note, opt-in.
- **Bin cools** (level 2): the temperature settles and the index trend flattens; reduced motion: final numbers; sound: a soft fan, opt-in.
- **Sale settles** (level 3, milestone): the ticket posts line by line and the net lands; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should the player be able to blend a sample lot with a clean one, and at what cost?
- How precise should the index be - a band, or a number with a confidence?
- Should the outlet comparison expose buyer-specific tolerances, or keep the gate uniform?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows moisture, temperature, wet-holding hours, field DON risk and the index with its threshold.
- [ ] Crossing the threshold forces sample grade at every outlet regardless of a caller label.
- [ ] The sale ticket shows the dockage and reaches cash once, with the index at sale on the receipt.
- [ ] A cool, dry bin counterfactual is visible in the history or comparison, or explicitly unavailable.
- [ ] Hardcoded or stale readouts are labelled with source and time, or shown unavailable.
- [ ] No raw tool name, JSON or outlet id appears on the sale surface; the outlet is a picker with name, distance and capacity.
- [ ] Target moisture and temperature are bounded, unit-labelled and defaulted, and the fan cost updates as they change.
- [ ] The sale preview shows grade, dockage and net beside the best alternative before Confirm.
- [ ] The index is labelled an estimate everywhere with its inputs and read time; a missing read is never zero.
- [ ] At 360 px the meter and comparison do not overflow horizontally, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names the behaviour: a lot over the threshold is sample grade at every outlet and the dockage reaches cash exactly once.

## Core dependencies (out of scope)

- The mycotoxin index curve, the grade gate and the dockage are engine quality and settlement rules (`drying.ts`, `elevator.ts`); the UI displays them.
- Field Fusarium risk comes from the crop and disease model (`crop-completion-harvest.ts`); the UI carries it onto the lot.
- Outlet prices, grades and sample-grain capacity are market data; the UI compares them without recomputing.
- The cool, dry counterfactual needs an engine simulation of a holding path; the UI must not invent one.
