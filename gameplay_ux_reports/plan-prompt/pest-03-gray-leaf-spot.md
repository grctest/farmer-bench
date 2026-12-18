# Gray leaf spot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-03-gray-leaf-spot.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine profile matches the prompt - $30/acre, 65% efficacy, 18% maximum loss, a 12-hour leaf-wetness threshold and a 480-degree-day band (`src/farmbench/engine/pests.ts:383-395`) - and the server projects the wetness threshold and degree-day threshold per field (`src/_elysia/app/src/sessions/observation.ts:4500-4508`). The Pest desk's label catalog publishes PHI, REI, rainfast, buffer and stage window (`src/_astro/src/components/game/pest-desk.tsx:1992-2018`), and the compare offers Spray / Rotate / Wait with an efficacy-honesty line (`:1390-1604`). But the two things the story turns on are absent as decision objects: a **weather-driven wetness-hours strip** (the weather strip shows precipitation and temperature bands, not wetness hours), and a **fungicide window state** (open / closing / closed / PHI) with a days-remaining verdict before commitment and an honest `Applied outside the window` outcome.

## What the prompt asks for

- Make leaf-wetness conditions and canopy density readable as the driver of infection pressure.
- Make the economic threshold and 18% maximum loss understandable before spending $30/acre.
- Show a fungicide window and PHI, and make a mistimed spray a visible miss.
- Let resistance accumulate from repeated same-mode use.
- Make infection lower real corn yield/grade and follow the lot to the sale.
- Keep the 480 degree-day band honestly labelled advisory.
- Guided Farm: corn health chip, humid-weather banner, Inbox alert, plan-queue chores, a window-closing suggestion and journal.
- Manual: More Tools -> Crop protection, scout form, fungicide work order, encyclopedia, field history and weather detail.
- AI cockpit: wetness-hours chart, pressure curve, threshold line, spray trace, resistance state and loss attribution.
- Mode picker shows last-used mode and resistance history per item; wetness thresholds read-only, never typed.
- Fungicide confirm ends in-dialog with the window verdict first, then `$30 x acres`, pressure before→after and resistance delta.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic, read-only or not the decision value; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Corn field chip for gray leaf spot | partial | partial | no | Single live observation printed on the field card (`field-stand-card.tsx:181-194`, `:383-391`) |
| Wetness-hours / canopy risk card | no | no | no | Weather strip shows precipitation mm and temp bands (`weather-strip.tsx:43-59`, `:71-89`); no wetness-hours bar |
| Leaf-wetness threshold 12 h | partial | partial | no | Printed as advisory text in the drawer (`pest-desk.tsx:1561-1563`) |
| Threshold + 18% max loss | partial | partial | no | Action threshold meter (`pest-desk.tsx:1666-1719`); max loss in compare note (`pest-plan.ts:1400-1407`) |
| `$30/acre`, 65% efficacy | yes | partial | no | Compare cost/efficacy badges and honesty line (`pest-desk.tsx:1345-1360`, `:1588-1590`) |
| 480-degree-day advisory | partial | partial | no | Accrued share text, no band/maturity (`pest-desk.tsx:1557-1560`) |
| Fungicide window open/closing/closed/PHI | partial | partial | no | Label catalog shows PHI and stage window as static facts (`pest-desk.tsx:1996-2018`); no current-window state or days left |
| Mistimed spray outcome | no | no | no | No window-verdict projection; receipt is generic (`action-dialog.tsx:1043-1094`) |
| Resistance + mode history | partial | partial | no | Persisted factor, last mode/day and history table (`pest-desk.tsx:1606-1637`, `:1766-1837`); no pre-spray delta |
| Rotate-mode option | partial | partial | no | Compare shows a release/wait option but not a mode-rotation choice tied to resistance (`pest-plan.ts:1418-1440`) |
| Harvest attribution to grade/yield | partial | partial | partial | Cause list with estimate loss (`pest-desk.tsx:467-472`; `harvest-attribution.ts:292-307`) |
| Loss follows lot to every buyer | partial | yes | partial | Grade discount + buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt with window verdict first | no | no | no | `ToolReceipt` settlement lines only (`settlement-preview.ts:37-49`, `:63-65`) |
| AI wetness/pressure trace | no | no | partial | `buildDecisionTrace` groups by tool/domain (`decision-trace.ts:175-246`) |

## Gaps

- **No wetness-hours card.** The weather strip publishes today's hazards and a 7-day outlook with `precipMm` and temperature bands (`weather-strip.tsx:43-59`, `:173-182`) but no leaf-wetness hours or canopy density, so the prompt's core driver is not visible.
- **The window is a label, not a state.** `ProtectionLabelCatalogPanel` prints PHI, REI and stage window as static catalog facts (`pest-desk.tsx:1992-2018`); nothing maps them to `open / closing / closed` with days remaining for the selected field.
- **Mistimed sprays have no reported outcome.** No projection of `Applied outside the infection window - little effect` exists; the generic receipt only shows settlement lines (`action-dialog.tsx:1082-1094`).
- **Degree days are a share.** Advisory text prints `480 · X% accrued` (`pest-desk.tsx:1557-1560`) with no ghost band or maturity day.
- **Resistance lacks a preview.** Review shows the persisted factor (`pest-desk.tsx:1606-1637`); bands are hard-coded (`:1318-1322`) and no third-pass warning is projected.
- **Mode rotation is not offered in the compare.** `protectionCompare` only builds spray / release / wait (`pest-plan.ts:1418-1441`); there is no "rotate mode (slower resistance)" row.
- **Economic threshold is withheld.** The desk says it is "only in the scout result" (`pest-desk.tsx:1538-1543`).
- **Alert copy leaks tool names.** `book spray_field before the window closes` (`pests.ts:1442`) and `Open spray_field` (`game-ui.tsx:103-113`).
- **Missing wetness read as dry.** The weather strip's "not reported" pattern exists for other fields (`weather-strip.tsx:167`), but wetness has no explicit missing state.

## Proposed UX

- **Weather-driven risk card:** a 7-day strip with wetness-hours bars and canopy density, each bar keeping its hour value as text and a plain sentence `12+ wet hours favours infection`. A missing station reading reads `wetness not reported` with the last-known time, never dry hours.
- **Pressure gauge:** threshold notch plus an advisory ghost bar tagged `Advisory`, with a screen-reader table of the 7-day strip.
- **Fungicide window strip:** `window open / closing / closed - PHI` with days remaining; the state sits beside the Review control before commitment.
- **Treatment compare:** Spray `$30/acre, 65% efficacy, resistance +`; Rotate mode (slower resistance); Wait (risk up to 18% loss). Each row shows what it does to pressure and resistance.
- **Degree-day strip:** accrued vs `480 maturity`, tagged `Advisory forecast - not a loss estimate`, with a text summary.
- **Primary flow:** humid-weather banner -> field chip -> drawer -> Compare -> curated form with acres (1..field, default all) and mode chosen from a labelled picker showing last-used mode and resistance -> Review restating `Spray 40 acres - $1,200 - window closes in 2 days` -> receipt leading with the window verdict, then `$30 x acres`, pressure before→after and resistance delta, with `Do another field / Done`.
- **Mistimed recovery:** `Applied outside the infection window - little effect` with a partial-protection option if still inside PHI; never a silent success.

## Data and server needs

- Publish leaf-wetness hours and canopy density per field, with a `not reported` state; the profile threshold is already published (`observation.ts:4504-4508`).
- Publish a current fungicide window state (open/closing/closed, days remaining) derived from the label catalog and field stage; today only static catalog rows exist (`pest-desk.tsx:1979-2028`).
- Publish accrued degree days, the 480 threshold and a projected maturity day (`pests.ts:850`, `:383-395`).
- Publish the economic threshold and crop value from `pestTreatmentDecision` (`pests.ts:1055-1117`).
- Publish a resistance preview and a mode-rotation option with its slower-resistance label.
- Map alert tool copy through `toolLabel` (`tool-labels.ts:60-64`); redact `enablingTool`.

## Accessibility

- Keyboard path through weather strip, gauge and confirm; the action dialog traps focus and returns it (`action-dialog.tsx:264`, `:284`).
- Wetness bars keep text hour values; status uses icon + word; window badge's accessible name is `Window closing - 2 days`, not only colour.
- Units: hours, `$/acre`, `$`, `bu`, days; reduced motion (`global.css:216-233`) makes the pressure animation static.
- Screen-reader table view of the 7-day risk; the gauge keeps `role="progressbar"` with `aria-valuetext` (`pest-desk.tsx:1696-1705`).
- At 360 px the wetness strip stacks as day rows with no horizontal overflow; 44 px targets on day bars and window chips; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student can read a weather strip and knows humidity affects a crop.
- **Likely misconception:** spraying any time protects the crop. The window strip shows open, closing and closed with a PHI zone before the $30/acre pass.
- **First success:** scout after a humid week, read the wetness-hours card and spray inside the window with the window-met badge.
- **Teaching order:** wetness and canopy -> pressure gauge -> threshold -> window and PHI -> resistance and rotation.
- **Safe practice:** a mistimed spray is reported honestly with a partial-protection option, and every rejection keeps the form.

## Usability risks

- **Spraying outside the infection window** - prevention: window strip with days remaining and a warning before Review; recovery: honest partial-protection outcome with re-apply if inside PHI.
- **Confusing the advisory ghost with actual pressure** - prevention: ghost tagged Advisory; recovery: settled gauge is the decision input.
- **Repeating one mode until efficacy collapses** - prevention: resistance meter and third-pass warning; recovery: mode rotation in the form.
- **Assuming the sale price ignores disease** - prevention: lot card shows grade attribution before sale; recovery: the same discount at every outlet.
- **A disabled spray by a closed window that says nothing** - prevention: control reads `Window closed - spray for partial protection`; recovery: Wait or Harvest beside it.
- **Trust risk: a missing wetness reading treated as dry** - prevention: `wetness not reported` with last-known time; recovery: Scout re-reads and the risk sentence marks the value stale.

## Emotional experience and pacing

- **Before:** attention - humid weather and a canopy closing.
- **During:** a weather-smart decision - read the strip, check the window, weigh $30/acre.
- **After:** confidence if the window was met; honesty if it was missed.
- **Peak and ending:** the window decision is the peak; the harvest attribution beside the settled grade is the ending.
- **Feeling to remove:** panic spraying driven by a forecast.

## Juice and feedback moments

- **Window met** (level 1): a green badge with days remaining confirms timing; reduced motion: static badge; sound: none.
- **Fungicide work order** (level 2): ledger line and journal post once; reduced motion: instant; sound: mist, opt-in.
- **Wetness strip** (level 1): bars grow through the week with text hour values; reduced motion: static values; sound: none.

## Open questions

- Can a student infer "wet canopy favours infection" from the strip, or does it need a one-line primer?
- Should a mistimed spray be partially refundable, or is the loss the lesson?
- Is mode rotation understandable without a chemistry primer?

## Acceptance criteria

- [ ] A student can see why the weather raises risk and decide without JSON.
- [ ] The preview shows `$30/acre`, window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable; missing wetness reads `not reported`, not dry.
- [ ] Acres is bounded and defaults to the field; hours, `$/acre`, `$` and days carry units.
- [ ] The window state sits next to Review before commitment and the receipt repeats it with the settled pressure.
- [ ] No tool name, JSON or raw threshold constant appears on the strip, badge or receipt.
- [ ] At 360 px no horizontal overflow and axe is clean with the drawer open; a test names the mistimed-spray outcome.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms are engine-owned (`src/farmbench/engine/pests.ts`).
- The 480-degree-day band (advisory-only) and threshold formula are engine policy.
- Resistance constants and settlement/harvest wiring are engine data; the UI shows settled numbers only.
- A current window-state projection and a mistimed-spray outcome require server/engine support; this report does not fabricate a verdict.
