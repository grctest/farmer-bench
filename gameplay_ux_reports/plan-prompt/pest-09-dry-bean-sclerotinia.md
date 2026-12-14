# Dry bean sclerotinia - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - sclerotinia is a real profile with a settled harvest-time grade path, a published spray window alert and generic pressure/resistance panels, but there is no canopy risk card, no efficacy honesty panel, no harvest inspection card, and the 60% efficacy and 25% ceiling never reach the screen.

## What the prompt asks for

- Make wet, cool canopy conditions the visible driver on dry beans and sunflowers.
- Show that sclerotinia is settled at crop completion and harvest, so the story does not end at scouting.
- Set honest expectations for 60% efficacy and a 25% maximum loss.
- Respect the spray window and PHI.
- Let resistance accumulate visibly.
- Keep the 380 degree-day band advisory, never money.
- Provide a canopy risk card, pressure gauge with threshold and forecast ghost, efficacy honesty panel, treatment compare (Spray / Rotate / Wait), harvest inspection card, resistance meter, and a settled grade deduction at sale.
- Teach that treated does not mean safe.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Canopy/wetness risk visible | partial | partial | no | Field view publishes `leafWetnessHours` and `infectionPressure` when the engine has them (`observe-views.ts:3238-3250`); the field desk renders them as generic hints (`field-desk.tsx:80-96`) with no canopy or risk sentence |
| Cool-wet driver explained | partial | partial | no | Alert text names leaf-wetness pressure and head rot (`observe-alerts.ts:1271-1301`); no card connects weather, canopy and risk |
| Spray window and deadline | partial | partial | no | `cropSprayWindowAlert` publishes a deadline day and `spray_field` (`pests.ts:1294-1350`) from the dry-bean window (`pests.ts:1240-1256`); surfaced only as an Inbox alert (`observe-alerts.ts:1304-1326`) |
| PHI respected and shown | partial | partial | no | Engine gates PHI/plant-back (`application-constraints.ts:612-616`); the desk shows a PHI chip only if the selected record carries the field (`pest-desk.tsx:958-987`) |
| 60% efficacy communicated | no | no | no | Efficacy lives in the profile (`pests.ts:497-509`) and harvest math (`crop-completion-harvest.ts:1049-1066`); no UI line states it |
| 25% maximum loss communicated | no | no | no | `maxYieldLossPct` appears only in a chip tooltip (`pest-desk.tsx:551-557`); no residual-risk panel |
| Harvest-time settlement reaches grade and sale | partial | partial | no | The completion branch settles pressure, efficacy and timing grade (`crop-completion-harvest.ts:1034-1072`; `crop-quality.ts:1112-1127, 2049-2070`); the desk shows lot attribution numbers (`pest-desk.tsx:396-524`) with no sclerotia or stem-symptom story |
| Resistance meter | partial | partial | no | Generic history panel and meter (`pest-desk.tsx:859-930`; `pest-plan.ts:337-413`); no sclerotinia mode entry unless spray records exist |
| Treatment compare Spray / Rotate / Wait | partial | partial | no | Triage lists Spray / Beneficial / Wait rows from record fields (`pest-triage-wizard.tsx:278-282`); no Rotate row and no cost x acres preview |
| Advisory band never money | yes | yes | no | GDD box labelled `Advisory forecast - not a loss estimate` (`pest-desk.tsx:377-394`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The 60% efficacy is invisible: the triage wizard only shows an Efficacy value if a pest record carries an `efficacy` field (`pest-triage-wizard.tsx:146-149`), and profiles are not entity records, so nothing shows it.
- The 25% maximum loss appears only as a tooltip on the profile chip (`pest-desk.tsx:551-557`); there is no honesty panel saying `about 60 of 100 pressure points controlled - residual risk remains`.
- No canopy risk card: canopy density is not projected, and wetness/temperature are generic field hints (`observe-views.ts:3238-3250`; `field-desk.tsx:80-96`).
- No treatment compare with `Spray ($32/ac, 60%, resistance +)`, `Rotate`, `Wait (up to 25% loss)`; the wizard's rows are filled only from fields already on a record (`pest-triage-wizard.tsx:137-183, 278-282`).
- The spray window arrives as one Inbox sentence (`observe-alerts.ts:1304-1326`) with no window strip on the field card and no PHI countdown; past-window refusal is only an engine rejection.
- The harvest story is missing: no "Sclerotinia at completion" card, no stem symptoms, sclerotia found or grade deduction explanation; the settled grade appears only as lot fields in attribution (`pest-desk.tsx:396-524`).
- `Treated does not mean safe` is never said; nothing links the spray decision to the settled outcome.
- Resistance has no sclerotinia-specific meter or mode history beyond whatever spray records happen to exist (`pest-desk.tsx:859-930`).
- The shared dry bean / sunflower host story is not explained: one profile serves both (`pests.ts:489-510`) and the alert names `Sclerotinia (dry bean / sunflower)` with no host note.
- The 380 degree-day band is generic GDD advisory text (`pest-desk.tsx:377-394`), not a sclerotinia forecast ghost on a gauge.

## Proposed UX

- **Canopy risk card** on the dry bean / sunflower field card: `Canopy closed · 14 wet hours · 19 C` with one sentence `Cool, wet canopy favours white mould`, a small droplet glyph and a `Watch`/`Spray window open` chip.
- **Pressure gauge** with the settled pressure fill, a threshold notch and a dashed advisory forecast segment labelled `forecast - advisory`; the GDD band stays inside the advisory box, never on the money line.
- **Efficacy honesty panel** in the treatment drawer: `Spray controls about 60 of 100 pressure points. Residual risk remains, and the harvest settles what is left.` with the $32.00/ac reference cost and `25% maximum loss (band)`.
- **Treatment compare** as three plain rows: `Spray - $1,280 for 40 ac, 60% control, resistance +`, `Rotate - different mode, slower resistance`, `Wait - up to 25% loss if the canopy stays wet`.
- **Window strip** on the card: `Window opens day N · closes day M · PHI 14 d`, with the spray verb disabled and an explanation once PHI blocks it.
- **Harvest inspection card** on the lot: stem symptoms, `sclerotia found`, grade deduction and the settled value, with `This lot is US No. 2 because sclerotinia was found at completion` in words.
- **Resistance meter** with the sclerotinia target and the modes used, plus one sentence about what resistance reduces.
- **Primary flow:** damp canopy banner -> open canopy card -> read pressure against threshold -> open spray drawer -> compare spray/rotate/wait -> confirm with cost, window and PHI -> harvest -> inspect -> sell at the settled grade.

## Data and server needs

- Project a canopy risk block per field: canopy density or stage, leaf-wetness hours, temperature and the wetness-derived pressure (`sclerotiniaDiseasePressure`, `pests.ts:569-590` already computes it for settlement).
- Publish the dry-bean spray window (start, deadline, PHI) as a typed field fact rather than only an alert (`pests.ts:1240-1256, 1294-1350`).
- Expose the profile's efficacy and maximum loss as reference fields for the drawer (`pests.ts:497-509`).
- Project the harvest inspection result - pressure at completion, protectant applied, timing grade and grade deduction - onto the lot view (`crop-completion-harvest.ts:1034-1072`).
- Project the resistance factor and per-mode history for the sclerotinia target (`pests.ts:1230-1290`).
- Add a forecast ghost to the pressure gauge sourced from the existing advisory forecast, labelled as a forecast.

## Accessibility

- Status uses icon + word + colour: `wet canopy`, `window open`, `past PHI`, `settled grade`.
- Units always: hours, `$`/acres, `bu`, days, `%`; the efficacy is read as "about sixty percent", not "0.6".
- The gauge has an `aria-valuetext` with pressure, threshold and status; the forecast ghost is described in text.
- The harvest result is announced as text in the journal and on the lot card, not only as a colour change.
- Keyboard path: field card -> canopy card -> drawer -> compare -> confirm, with focus returned on cancel; reduced motion removes the gauge easing.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop, seen a pest pressure meter and read a grade on a sold lot.
- **Likely misconception:** a spray ends the disease; the honesty panel states the 60% figure and the harvest card settles the remainder.
- **First success:** scout a damp canopy, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness, the pressure gauge, the 60% efficacy, the window and PHI, then harvest inspection and sale.
- **Safe practice:** a refused spray changes nothing, and the inspection happens before any sale, so a player can read the outcome before committing the lot.

## Usability risks

- **Believing treated means safe** - prevention: residual-risk language beside the efficacy number; recovery: the harvest inspection shows the settled level.
- **Being surprised at completion** - prevention: the harvest card announces sclerotinia at completion; recovery: the grade deduction is explained beside the season history.
- **Spraying past PHI** - prevention: PHI in the window strip with a disabled verb; recovery: `Harvest and inspect` is offered instead.
- **Repeating one mode** - prevention: the resistance meter and mode history; recovery: the compare offers Rotate.

## Emotional experience and pacing

- **Before:** watchfulness as the bean canopy closes in cool, damp weather.
- **During:** sober hedging - a decent but imperfect tool, with the cost and the residual risk both visible.
- **After:** honest acceptance; no false safety.
- **Peak and ending:** the spray decision is the peak; the harvest inspection is the ending.

## Juice and feedback moments

- **Spray work order** (level 2): ledger and journal post once with the efficacy note; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): stem symptoms and grade deduction appear as plain text on the lot; reduced motion: static; sound: none.
- **Canopy risk card** (level 1): wetness and canopy update with a sentence; reduced motion: same; sound: none.

## Open questions

- Should dry beans and sunflowers share one tutorial, given the same disease story?
- Does the completion-time reveal teach more than a mid-season gauge?
- Is 60% efficacy better taught as a number or as a worked example with a sprayed and unsprayed strip?

## Acceptance criteria

- [ ] A student understands the 60% efficacy and the 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale with a readable deduction.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes completion-time loss correctly.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path and wetness thresholds.
- Degree-day band (advisory-only today), threshold formula and resistance constants.
- Grade-loss settlement at each outlet.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The 60% efficacy is invisible: the triage wizard only shows an Efficacy value if a pest record carries an `efficacy` field (`pest-triage-wizard.tsx:146-149`), and profiles are not entity records, so nothing shows it. - still open
  - The 25% maximum loss appears only as a tooltip on the profile chip (`pest-desk.tsx:551-557`); there is no honesty panel saying `about 60 of 100 pressure points controlled - residual risk remains`. - still open
  - No canopy risk card: canopy density is not projected, and wetness/temperature are generic field hints (`observe-views.ts:3238-3250`; `field-desk.tsx:80-96`). - still open
  - No treatment compare with `Spray ($32/ac, 60%, resistance +)`, `Rotate`, `Wait (up to 25% loss)`; the wizard's rows are filled only from fields already on a record (`pest-triage-wizard.tsx:137-183, 278-282`). - still open
  - The spray window arrives as one Inbox sentence (`observe-alerts.ts:1304-1326`) with no window strip on the field card and no PHI countdown; past-window refusal is only an engine rejection. - still open
  - The harvest story is missing: no "Sclerotinia at completion" card, no stem symptoms, sclerotia found or grade deduction explanation; the settled grade appears only as lot fields in attribution (`pest-desk.tsx:396-524`). - still open
  - `Treated does not mean safe` is never said; nothing links the spray decision to the settled outcome. - still open
  - Resistance has no sclerotinia-specific meter or mode history beyond whatever spray records happen to exist (`pest-desk.tsx:859-930`). - still open
  - The shared dry bean / sunflower host story is not explained: one profile serves both (`pests.ts:489-510`) and the alert names `Sclerotinia (dry bean / sunflower)` with no host note. - still open
  - The 380 degree-day band is generic GDD advisory text (`pest-desk.tsx:377-394`), not a sclerotinia forecast ghost on a gauge. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
