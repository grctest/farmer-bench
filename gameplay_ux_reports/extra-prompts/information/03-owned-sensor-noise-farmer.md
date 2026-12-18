# Owned-sensor noise - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current field card already renders installed sensors with a published noise multiplier, coverage acres, value and unit, last-read age and expiry (`src/_astro/src/components/game/field-desk.tsx:1584-1671`), and the Water desk adds a sensor-confidence gauge from the same records (`src/_astro/src/components/game/water-desk.tsx:1712-1749`; `src/_astro/src/game/water-plan.ts:850-889`). A `buy_sensor` action is reachable from the field card with the field prefilled (`src/_astro/src/components/game/field-desk.tsx:1384-1385,1653-1669`; `src/_astro/src/components/game/selected-entity.tsx:96-101,187-189`). What is missing is the whole purchase-as-capital story: no Shop equipment shelf that compares price, coverage and "noise now → noise owned"; no confidence band with labelled ends; no irrigation-advice row tagged as sensor-derived with a before/after note; no owned rack; and no "Sensor capital" line on the balance sheet (the Finance desk shows only Cash, Debt and NAV — `src/_astro/src/components/game/office-dialog.tsx:317-321`). The strongest current evidence is therefore a **read-side** of sensor ownership, not the buy-and-feel-the-difference loop the prompt asks for.

## What the prompt asks for

- Shop equipment shelf with cards stating coverage, price and the noise removed, in the units readings use.
- A visible owned rack where installed sensors persist across days and saves.
- A confidence band that visibly narrows once a sensor is owned.
- Irrigation advice that consumes the reading and shifts traceably because of the sensor.
- Sensor value counted in net assets rather than vanishing as an expense.
- An honest "this sensor cannot change the advice" state rather than a cosmetic purchase.
- Buy dialog with price, cash after, capital-line effect and expected band narrowing before commitment.
- Sensor picker by name and coverage, with quantity fixed at one and owned sensors filtered with a reason.
- Reading detail with source, confidence band, age and a plain "narrower band, not a different truth" note.
- Receipt in the dialog, journal line, capital line at settlement, and stale-reading warning with a fresh-read action.
- Keyboard/360 px/axe-clean access with a labelled range, tabular money, and visible owned/available badges.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog` desks; Manual = `PlayScreen` forms; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Installed sensor shown on the field card | yes | partial | no | `src/_astro/src/components/game/field-desk.tsx:1584-1639`; `src/_astro/src/components/game/selected-entity.tsx:127-181` |
| Published noise multiplier with a unit | partial | partial | partial | `src/_astro/src/game/sensor-plan.ts:129,156`; `src/_astro/src/components/game/field-desk.tsx:1612-1616` |
| Confidence band with labelled low/high ends | no | no | no | No band field is projected; `src/_astro/src/components/game/water-desk.tsx:1737-1748` shows only a `confidencePct` gauge |
| Sensor confidence gauge | partial | no | no | `src/_astro/src/components/game/water-desk.tsx:1712-1749`; `src/_astro/src/game/water-plan.ts:869-889` |
| Buy sensor entry point from the field | partial | partial | no | `src/_astro/src/components/game/field-desk.tsx:1384-1385,1653-1669`; `src/_astro/src/components/game/selected-entity.tsx:96-101` |
| Shop shelf comparing price, coverage and noise | no | no | no | Buy actions are surfaced on the field card; no sensor shelf exists in `src/_astro/src/components/game/shop-dialog.tsx` |
| Owned rack persisting across days | no | no | no | Sensors appear per field (`src/_astro/src/components/game/view-model.ts:164-218`), never as a portfolio rack |
| Reading age (last read) and expiry | yes | partial | no | `src/_astro/src/components/game/field-desk.tsx:1607-1610,1622-1635`; `src/_astro/src/game/sensor-plan.ts:103-116` |
| Irrigation action reachable from the Water desk | partial | partial | no | `src/_astro/src/components/game/water-desk.tsx:530-533,1517-1533` |
| Irrigation advice tagged/based on the sensor with before/after | no | no | no | `src/_astro/src/components/game/irrigation-pass-wizard.tsx:207-235` builds an estimate without a sensor-derived tag |
| "Advice unchanged" honest state | no | no | no | No such copy exists; `src/_astro/src/components/game/language.ts` has no sensor-no-effect message |
| Sensor capital line in net assets | no | no | no | `src/_astro/src/components/game/office-dialog.tsx:317-321`; `src/_astro/src/components/game/integrity-desk.tsx:1003-1024` checks only NAV identity |
| Buy preview with price, cash after, capital effect | partial | partial | no | Generic preview `src/_astro/src/components/game/action-dialog.tsx:484-555`; cash before/after only when published (`src/_astro/src/components/game/action-dialog.tsx:1011-1022,1086`) |
| Receipt and journal line after purchase | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:596-615`; generic journal via `src/_astro/src/game/language.ts` |
| Stale-reading warning and fresh-read action | partial | partial | no | Expiry chip only (`src/_astro/src/components/game/field-desk.tsx:1622-1635`); no stale band chip with re-read |
| Empty and unavailable states | partial | partial | no | `src/_astro/src/components/game/field-desk.tsx:1590-1594`; `src/_astro/src/game/format.ts:57-58,74-86` handles missing as "Not published" |

## Gaps

- **No Shop sensor shelf.** The buy control is a button on the field card (`src/_astro/src/components/game/field-desk.tsx:1653-1669`) and a prefill in `selected-entity.tsx:187-189`; it does not compare models, prices or noise bands. `sensorRows` reads only *installed* records (`src/_astro/src/game/sensor-plan.ts:84-89`), so "available to buy" is not projected at all.
- **Noise multiplier is shown, a band is not.** `sensorRows` publishes `noiseMultiplier` and `coverageAcres` (`src/_astro/src/game/sensor-plan.ts:129-133`), and the field card prints `noise ×N` (`field-desk.tsx:1612-1616`). The prompt's labelled low/high range with its unit has no owner; the empty state even promises "A probe narrows the moisture band" (`field-desk.tsx:1592-1593`) without drawing one.
- **No now → owned comparison at purchase.** The dialog preview stage (`src/_astro/src/components/game/action-dialog.tsx:484-555`) shows state digests and changed sections; `cashSpan` renders cash before → after only when the engine publishes those exact keys (`action-dialog.tsx:1011-1022`). There is no expected-band-narrowing block or capital-line preview.
- **No sensor-derived advice trace.** `irrigationEstimate` in `src/_astro/src/components/game/irrigation-pass-wizard.tsx:207-235` and the Water desk's "Guided irrigation" (`water-desk.tsx:582-592`) never tag a recommendation as based on a sensor, and no before/after advice note is published. This is the exact "cosmetic purchase" risk the prompt wants named honestly.
- **Sensor capital is invisible.** The Office KPIs publish Cash, Debt and NAV (`src/_astro/src/components/game/office-dialog.tsx:317-321`); the NAV residual card checks `assets − liabilities = NAV` without an asset breakdown (`src/_astro/src/components/game/integrity-desk.tsx:1003-1024`). A purchase therefore reads as a pure cash debit on screen.
- **No rack or portfolio view.** Sensor tiles are attached to fields (`src/_astro/src/components/game/view-model.ts:187-218`) and displayed inline; there is no owned rack with a status light or an empty slot that says what would fill it.
- **"Advice unchanged" and "cannot change advice" copy is absent.** A grep of `src/_astro/src/game/language.ts` finds no sensor-specific outcome line; the closest is a generic `ECOSYSTEM_CREDITS_SETTLED` at `language.ts:571`.
- **Raw ids lead the sensor list.** The field card prints `row.id` in monospace first (`field-desk.tsx:1602`) and the Water desk does the same for `sensorId` (`water-desk.tsx:1727`), contrary to the prompt's "pick by name and coverage".
- **Stale reading is only expiry, not a trust chip.** The card computes `expired` from published expiry days (`src/_astro/src/game/sensor-plan.ts:136-155`, rendered at `field-desk.tsx:1622-1635`), but there is no "too old to trust" warning with a fresh-read action beside the last-read age.

## Proposed UX

- **Shop equipment shelf (reuse Shop):** a "Sensors" shelf of physical cards, each with a coverage map/list by field name, a price tag in `$`, and a `noise now → noise owned` band with labelled ends and units. Owned cards move to an **Owned rack** with a status light, field coverage and an empty slot that says "a probe narrows this field's moisture band".
- **Buy dialog (reuse the action dialog's step → preview → receipt stages):** the sensor picker shows name + coverage, quantity fixed at one, cheapest covering sensor preselected, and already-owned sensors kept visible with "owned — covers Field 2" and disabled. Above Review, one block shows price, cash after, capital line before → after and the expected band narrowing (labelled *expected*). The receipt repeats those lines and offers "View the rack".
- **Field-card reading row (reuse Selected entity):** render the confidence band as a labelled low–high range with the value, source sensor, unit and age; add a drawer with the plain line "a narrower band is not a different truth". Stale readings get a warning chip and a one-click "Fresh read" work order.
- **Irrigation advice row (reuse Water desk / irrigation pass wizard):** tag the recommendation "based on sensor reading" and, when the engine publishes a change, show a before → after note with a "why" expander. If the sensor cannot change the advice, show an explicit honest note rather than implying an improvement.
- **Capital line (reuse Records / Finance desk):** add "Sensor capital" beside Cash/Debt/NAV, with a tooltip explaining it counts toward net worth and a link back to the rack. The balance sheet at settlement keeps the line rather than treating the purchase as an expense.
- **AI cockpit:** brief job rows for the purchase call and the following reading, with published noise multiplier before/after; no celebration, no anthropomorphism.
- **Empty state:** "No sensors owned. The shed has three models — buying one narrows the readings it covers."

## Data and server needs

- Publish a catalog shelf of available sensor models with `priceCents`, `coverage` (field names/acres), a display name, and the published pre/post noise values or confidence band ends with units. This is read-only catalog data; the UI must not compute the band.
- Add a `sensorCapitalCents` line to the finance/balance-sheet projection so the asset treatment is shown, not inferred from NAV.
- Publish a sensor-derived advice tag and, where available, the advice value before and after ownership (`adviceSource`, `adviceBefore`, `adviceAfter`, `changedBecauseOfSensor`). When the engine cannot attribute a change, publish an explicit `notPublished` reason.
- Publish a confidence band (`low`, `high`, `unit`, `basis: 'estimate'`, `ageDays`, `sourceSensor`) alongside the existing noise multiplier and confidence percentage.
- Add a "fresh read" action and a stale-reading threshold from the engine; the UI only renders what it receives.
- Privacy: none of these values are personal; sensor ids and field ids stay behind display names in the first layer.

## Accessibility

- The noise band is a labelled range with text "value, low, high, unit" for screen readers; never a glow or colour-only band. A tooltip explains "noise multiplier" once as "how much the reading wobbles around the true value".
- Owned vs available uses a text badge plus an icon, never colour alone; money is tabular (`$1,200.00`) and reading units are always shown and never mixed.
- Keyboard path: Shop shelf → sensor card → Buy → Review → confirm, with focus returning to the sensor card; the owned rack is arrow-key navigable; the reading drawer closes on Escape and returns focus to the field card.
- Reduced motion: the band contracts only when motion is allowed, otherwise it snaps to the final width. Sound is opt-in (one mechanical click on install).
- At 360 px the shelf, band and dialog stack in one column with no horizontal overflow; Buy and Compare are 44 px targets; axe reports no serious/critical violations with the dialog open; names match visible content.

## Player mental model and learnability

- **Prerequisites:** the student knows a measurement can be uncertain and that equipment costs money.
- **Likely misconception:** "A better sensor shows the true value exactly." The drawer must say the sensor narrows the wobble, not reveals the exact truth — the current `noise ×N` chip (`field-desk.tsx:1612-1616`) invites the opposite reading.
- **First success:** buying the cheapest sensor and seeing the irrigation band narrow on the field card.
- **Teaching order:** what a reading band is → what a sensor covers → what it costs → how the band changes → how advice follows → how capital is counted.
- **Safe practice:** Practice mode with a sandbox balance; buy, compare and undo without touching the real season.

## Usability risks

- **A purchase looks cosmetic because the advice did not move** — prevention: tag the advice row when it uses the sensor and show the band change; recovery: an honest "advice unchanged" note with a report option.
- **The sensor reads as a pure expense** — prevention: preview the capital line in the buy dialog; recovery: link the balance-sheet line back to the rack.
- **An old reading is trusted as live** — prevention: show age on every reading and a stale chip on old ones; recovery: one click requests a fresh read.
- **Trust risk: a narrow band read as certainty** — prevention: always show band width and the word "estimate"; recovery: compare with a scout reading in the drawer.
- **A missing noise value read as zero noise** — prevention: show "band not published", never 0 or a flat line (`src/_astro/src/game/format.ts:57-58` already models this); recovery: explain what is unknown and link to a scout read.
- **A disabled sensor option with no visible reason** — prevention: keep unaffordable/owned sensors on the shelf with the shortfall or "owned — covers Field 2"; recovery: offer the owned sensor or a different field.

## Emotional experience and pacing

- **Before:** frugal curiosity, the pleasure of a well-chosen tool.
- **During:** the weight of spending cash, then the small thrill of a tighter number.
- **After:** confidence if the advice changed; honest doubt if it did not.
- **Peak and ending:** the peak is the first irrigation call that visibly improves because of the sensor; the ending is a balance sheet where the tool still counts. Remove the feeling of having been sold a decorative gadget — today's `noise ×N` chip without a capital line does exactly that.

## Juice and feedback moments

- **Sensor installed** (level 2): the card clicks into the rack and the band contracts; reduced motion: final band; sound: one mechanical click, opt-in.
- **Tighter reading arrives** (level 2): the band narrows with the old width ghosted behind it; reduced motion: static comparison; sound: none.
- **First advice change** (level 3 — earned, rare, player-caused): the irrigation row flips with a small "sensor" tag; reduced motion: tag appears; sound: soft confirmation chime, opt-in. Never celebrate a routine reading.

## Open questions

- How technical should the noise band be before it stops being fun for students?
- Should the capital line be visible during purchase, or only at settlement?
- Do overlapping sensors need a visual coverage map, or is a list of fields enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its source sensor, confidence band and age.
- [ ] An owned sensor's narrower band is visible on the field card and the rack.
- [ ] The purchase appears in the capital line at settlement, not as a pure loss.
- [ ] If the sensor does not change the advice, the game says so instead of implying it did.
- [ ] No sensor id, field id or raw tool name appears in the shop, rack or receipt; sensors are picked by name and coverage.
- [ ] The price is unit-labelled and the noise band is display-only; the buy preview shows price, cash after and capital effect before commitment.
- [ ] The receipt repeats the settled price and the capital line change, and the rack shows the sensor afterwards.
- [ ] An unaffordable or overlapping sensor is visible with its reason rather than silently missing.
- [ ] At 360 px the shelf and dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The noise multiplier, sensor catalogue, irrigation advice and capital valuation are engine-owned (`src/farmbench`); the UI displays them and never recomputes a reading.
- Whether a tightened reading reaches an advice is an engine wiring question; the UI reports what changed and never simulates a change.
- A published confidence band, sensor capital line and advice attribution are server/engine projection work; until then the UI keeps honest "not published" states (`src/_astro/src/game/format.ts:57-58`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
