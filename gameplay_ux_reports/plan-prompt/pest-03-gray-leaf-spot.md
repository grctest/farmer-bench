# Gray leaf spot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-03-gray-leaf-spot.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the gray leaf spot profile, $30/acre cost, 65% efficacy, 18% maximum loss and 12-hour leaf-wetness threshold are projected and readable in the Pest desk, but the wetness-driven risk that the prompt is about is never shown as hours, there is no fungicide window for corn anywhere in the UI or the engine's window rules, and the mode-rotation and harvest-grade consequences are absent.

## What the prompt asks for

- Leaf-wetness conditions and canopy density readable as the driver of infection pressure.
- The economic threshold and the 18% maximum loss understood before $30/acre is spent.
- A fungicide window and PHI, with a mistimed spray shown as a visible miss.
- Resistance from repeated same-mode use, visible before the next spray.
- Infection lowering real corn yield/grade and following the lot to sale.
- The 480-degree-day band labelled advisory.
- A weather-driven risk card with a 7-day wetness strip and the sentence "12+ wet hours favours infection".
- A fungicide-window strip (open / closing / closed-PHI) and a receipt whose first line is the window verdict.
- A stale or missing wetness reading shown as "not reported", never as dry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gray leaf spot pressure on a corn field | partial | partial | no | `crop-plan.ts:201`; one profile from `observe-alerts.ts:3997` |
| 12-hour wetness threshold stated | partial | partial | no | `pest-desk.tsx:1552-1554`; field `protocol.ts:3162` |
| Wetness hours actually shown | no | no | no | no leaf-wetness field in `protocol.ts` or `weather-strip.tsx` |
| 7-day weather context | partial | no | no | `weather-strip.tsx:67-175` shows rain and temperatures, not wetness hours |
| $30/acre, 65%, 18% max loss | yes | partial | no | `pest-desk.tsx:1348`; `pest-plan.ts:1387-1408`; profile `pests.ts:369-381` |
| Fungicide window strip | no | no | no | `CROP_SPRAY_WINDOWS` has dry_bean, barley, potato only (`pests.ts:1340-1373`) |
| PHI at the decision | partial | partial | no | `pest-desk.tsx:1948-2067` separate label panel only |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628`; `:1749` |
| Mode rotation offered | no | partial | no | product picker only (`action-fields.ts:553-560`) |
| 480-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555`; `:444-461` |
| Harvest grade/yield attribution | partial | partial | partial | `pest-desk.tsx:463-591`; `harvest-attribution.ts:241` |
| Lost sale after infection | partial | yes | partial | `lot-quality.ts:149`; `settlement-preview.ts:387` |
| Mistimed-spray outcome | no | no | partial | `action-dialog.tsx:883-990` receipt has no window verdict |
| Stale wetness as "not reported" | no | no | no | nothing to be stale yet |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **Wetness is described but never measured on screen.** The engine derives `leafWetnessHours` from rain, temperature and humidity (`pests.ts:867-893`) and the profile carries a 12-hour threshold, yet the UI shows only the threshold sentence (`pest-desk.tsx:1552`) and a general 7-day outlook (`weather-strip.tsx:67`). The player can never see "9 wet hours yesterday, 14 forecast today".
- **No fungicide window exists for corn.** `CROP_SPRAY_WINDOWS` covers dry bean, barley and potato only (`pests.ts:1340-1373`), so `cropSprayWindowAlert` can never fire for gray leaf spot and the open/closing/closed strip has no data source.
- **No advisory ghost on the gauge.** `ThresholdMeter` draws the pressure fill and the threshold notch only (`pest-desk.tsx:1649-1702`); the degree-day advisory is a prose line and a dashed box.
- **PHI lives in a separate catalog panel.** The label table is a standalone card below the drawer (`pest-desk.tsx:1948-2067`); the product picker in the spray form shows no PHI, REI, rainfast hours or buffer beside each product (`action-inputs.tsx:240-340`).
- **Rotation is not offered.** The compare lists one Spray option (`pest-plan.ts:1387-1408`); the form lists products but no "different mode from last time" flag, and the resistance factor is persisted per field (`pest-plan.ts:431-472`).
- **Pressure units are inconsistent** (`0.34 / 0.22` on the field chip, `0.3 vs threshold 0.2` on the stand card, `34%` in the drawer).
- **The harvest path has no corn leaf-disease timing gate.** The engine grades sclerotinia, fusarium and potato blight timing (`crop-quality.ts:2010`, `:2042`, `:2096`) but nothing equivalent for gray leaf spot, so the "mistimed spray = visible miss" chain stops before settlement.
- **Alert copy leaks tool names** (`pests.ts:783`) and the Alerts tab renders them (`game-ui.tsx:101-113`).
- **The 7-day strip is not a risk strip.** It shows `tMax/tMin` and precipitation per day (`weather-strip.tsx:37-60`), with no canopy, wetness or infection sentence.

## Proposed UX

- **Humid-weather banner.** One line at the top of the corn field card: "Humid week · 12+ wet hours favours gray leaf spot" with a rain glyph, opening the disease drawer.
- **Weather-driven risk card.** A 7-day row of day cells, each with a stacked wetness bar, its hour value as text, and a band (dry / damp / infection-favouring). Below it: "Canopy closed - the lower leaves stay wet longer." Each bar has an sr-only table twin.
- **Pressure gauge with a ghost.** Solid pressure fill, threshold notch, and a hatched ghost segment tagged **Advisory** for the degree-day projection; the caption says the ghost is not a loss.
- **Window strip.** Open (green) / closing (amber) / closed-PHI (red) with days remaining and the PHI date, plus "spray for partial protection" when closed but inside PHI.
- **Treatment compare.** Spray `$30/ac`, `65% efficacy`, `resistance +`; Rotate mode `slower resistance`; Wait `risk up to 18% (estimate)`. Each card shows the projected pressure bar.
- **Rotation chip in the form.** "Last mode: Mode 4 (2 uses). Pick a different mode to slow resistance." with the persisted factor and band.
- **Primary flow:** humid banner -> drawer -> Compare -> Spray -> form with product (PHI and resistance beside each), acres bounded, machine -> Review `Spray 40 acres - $1,200 - window closes in 2 days` -> receipt with the window verdict first, then $30 x acres, pressure before -> after and resistance delta.
- **Mistimed outcome.** "Applied outside the infection window - little effect" with a partial-protection note and a re-apply option inside PHI.
- **Empty state.** "No corn scouted yet - scout a field to start a disease watch."

## Data and server needs

- Publish daily leaf-wetness hours (observed and forecast) per field from the same inputs as `leafWetnessHours` (`pests.ts:867-893`), with a stale marker and the last known time.
- Add a corn spray-window rule (or state explicitly that corn has none) so the window strip has honest data (`CROP_SPRAY_WINDOWS`, `pests.ts:1340`).
- Publish the economic threshold and preventable-loss estimate from `pestTreatmentDecision` (`pests.ts:1053-1110`).
- Publish degree days accrued against 480 as an advisory with a text summary.
- Publish the persisted resistance factor and a projected delta for the chosen mode (`projectResistanceTrajectory`, `pests.ts:1282`).
- Carry PHI, REI, rainfast hours and buffer on each product option in the spray form, sourced from `CROP_PROTECTION_LABELS`.
- Publish a corn disease timing adjustment at harvest, or mark the grade effect "not modelled" instead of implying it.

## Accessibility

- Keyboard path through the weather strip (day cells as a table), the gauge and the confirm; focus returns to the disease chip.
- Wetness bars carry their hour value as text and an sr-only table; status uses icon + word.
- Units: hours, `$`, `$/acre`, acres, bu, days.
- Reduced motion: the ghost bar and pressure animation become static values.
- The window badge's accessible name is its words ("Window closing - 2 days"), not its colour.
- 360 px: the strip becomes stacked day rows; no horizontal overflow; 44 px targets on day cells and window chips.

## Player mental model and learnability

- **Prerequisites:** the student can read a weather strip and knows humidity affects a crop.
- **Likely misconception:** spraying any time protects the crop. The window strip must show open, closing and closed with the PHI zone before the $30/acre pass.
- **First success:** scout after a humid week, read the wetness card, and spray inside the window with the window-met badge shown.
- **Teaching order:** wetness and canopy -> pressure gauge -> threshold -> window and PHI -> resistance and rotation.
- **Safe practice:** a mistimed spray is reported honestly with a partial-protection option, and every rejection keeps the form.

## Usability risks

- **Spraying outside the infection window** - prevention: the window strip with days remaining and a warning before confirm; recovery: the honest miss message with a re-spray option inside PHI.
- **Confusing the advisory ghost with actual pressure** - prevention: the ghost is hatched and tagged Advisory; recovery: the settled gauge is the only decision input.
- **Repeating one mode until efficacy collapses** - prevention: the resistance row and third-pass warning; recovery: rotation is offered in the form.
- **Assuming the sale price ignores the disease** - prevention: the lot card shows the grade attribution before sale; recovery: the same discount appears at every outlet.
- **A spray control disabled by a closed window that says nothing** - prevention: it reads "Window closed - spray for partial protection"; recovery: Wait or Harvest sit beside it.
- **A missing wetness reading read as dry** - prevention: "wetness not reported" with the last known time; recovery: Scout re-reads the canopy and the risk sentence says the reading is stale.

## Emotional experience and pacing

- **Before:** attention - humid weather and a canopy closing.
- **During:** a weather-smart decision - read the strip, check the window, weigh $30/acre.
- **After:** confidence if the window was met; honesty if it was missed.
- **Peak and ending:** the window decision is the peak; the harvest attribution beside the settled grade is the ending.

## Juice and feedback moments

- **Window met** (level 1): a green badge with the days remaining confirms the timing; reduced motion: static badge; sound: none.
- **Fungicide work order** (level 2): ledger line and journal post once; reduced motion: instant; sound: mist, opt-in.
- **Wetness strip** (level 1): bars grow through the week with text hour values; reduced motion: static values; sound: none.
- **Resistance band change** (level 1): the band word changes with a sentence, warm not alarm colours; reduced motion: same; sound: none.

## Open questions

- Can a student infer "wet canopy favours infection" from the strip, or does it need a one-line primer?
- Should a mistimed spray be partially refundable, or is the loss the lesson?
- Is mode rotation understandable without a chemistry primer?

## Acceptance criteria

- [ ] A student can see why the weather raises risk and decide without JSON.
- [ ] The preview shows $30/acre, the window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable.
- [ ] A stale or missing wetness value reads "not reported", never as dry hours; a disabled spray explains itself in text.
- [ ] No tool name, JSON or raw threshold constant appears on the weather strip, window badge or receipt; the advisory ghost is labelled in words.
- [ ] Acres is bounded and defaults to the field; hours, `$/acre`, `$` and days each carry units at every appearance.
- [ ] The window state sits next to Review before commitment, and the receipt repeats it with the settled pressure.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the mistimed-spray outcome.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms.
- The 480-degree-day band (advisory today) and the threshold formula.
- A corn spray-window rule and a corn disease timing grade at harvest.
- Resistance constants and settlement/harvest wiring.
