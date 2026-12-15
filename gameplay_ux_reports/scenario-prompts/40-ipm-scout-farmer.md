# IPM threshold scouting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/40-ipm-scout-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk already renders a pressure-versus-threshold meter with a labelled notch, degree-day and leaf-wetness advisory lines, resistance history plus persisted field resistance, a weed screen, beneficial planning, a protection-label catalogue and a guided triage wizard over the server preview; but there is no field pest card with scouting age and author, no scouting walk sheet with zone counts and a noise range, no threshold drawer separating the drivers, no spray dialog with PHI/REI, WPS and the resistance increment, and no season comparison of threshold, calendar and no-treatment programmes.

## What the prompt asks for

- Scout on a rhythm: walk fields yourself or pay for a focused visit, and see how fresh, noisy and zone-scoped each record is.
- Read the threshold honestly: combine degree-days, leaf-wetness infection pressure, crop stage and crop value into a treat-or-wait call you can inspect.
- Spend only when it pays: compare spray cost and expected loss avoided with the resistance cost of the pass.
- Keep chemistry working: rotate modes of action, avoid under-dosing, and watch resistance build across the season.
- Use living and mechanical alternatives: release beneficials against matched pests and run a weeder or hoe pass where the seedbank justifies it.
- Learn from the season: compare threshold discipline with calendar spraying and no treatment, in money and in resistance.
- Read the result: settled pressure, an appended scouting row, posted cash, a work-order state and a plain journal line.
- Warn before harm: stale scouting, rising pressure with no fresh count, a spray that would expire a beneficial release, a same-mode streak, a label or WPS block.
- Never hide that a scout count is a noisy estimate, that a threshold is advice rather than a guarantee, any product or rate refusal, or the resistance cost of a pass.
- Keep it accessible: full keyboard path, pressure never color-only, units with tabular figures, chart text summaries, reduced motion and 8th-grade explanations of degree-day, leaf-wetness, mode of action and PHI.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field pest card always visible with stage, pressure, age, resistance, enabling verb | partial | partial | no | `PestDesk` (`pest-desk.tsx:155`) lists records; `CropProtectionDrawer` (`pest-desk.tsx:1380`) shows pressure and threshold for one selected field/profile but no scouting age or author |
| Pressure band against a threshold line | yes | yes | no | `ThresholdMeter` (`pest-desk.tsx:1649`) with a labelled notch and `aria-valuetext`; `thresholdStatus` (`pest-plan.ts:145`) |
| Scouting record with age, author and noise range | partial | partial | no | `scout_field` action (`action-catalog.ts:241`); records show raw fields only; `wildlifeFieldChips` is the only stale-marked chip (`pest-desk.tsx:1039-1051`) |
| Paid focused visit with a stated fee | no | no | no | No focused pest visit tool exists; the only paid scout is `scout_wildlife` (`action-catalog.ts:1073`) |
| Threshold drawer with degree-day, leaf-wetness, crop-value drivers | partial | partial | no | Degree-day and leaf-wetness lines (`pest-desk.tsx:1549-1556`); GDD is a hint group (`pest-desk.tsx:68`); crop value and stage susceptibility are not separate driver rows |
| Spray dialog with product, rate, PHI/REI, WPS, label and resistance increment | partial | partial | no | `spray` action (`action-catalog.ts:231`) opens the generic dialog; `StageWindowStrip` (`pest-desk.tsx:1848`) shows PHI/REI facts when the record publishes them; `ProtectionLabelCatalogPanel` (`:1948`); `protectionCompare` (`pest-plan.ts:1378`); no WPS row and no resistance increment |
| Guided triage wizard | yes | no | partial | `PestTriageWizard` (`pest-triage-wizard.tsx:67`) with the server preview (`:302`) over spray/release/scout actions (`:24`) |
| Resistance strip per field and product, observed versus projection | partial | partial | no | `ResistanceSegments` (`pest-desk.tsx:1822`), `ResistanceHistory` (`:1749`), `resistanceHistory` (`pest-plan.ts:337`); `ResistancePrograms` (`:1868`) states the engine gate is not published |
| Beneficials release card | partial | partial | no | `beneficialRelease` (`pest-plan.ts:632`), `beneficialPlanner` (`:893`), `beneficialComparison` (`:940`); release action (`action-catalog.ts:1012`) |
| Mechanical weed card | partial | partial | no | `WeedScreen` (`pest-desk.tsx:1165`); the weed-window planner is on the Crop desk (`field-pass-planner.tsx:202`) |
| Season comparison: threshold, calendar, no treatment | no | no | no | Nothing in `pest-plan.ts` or `pest-desk.tsx` compares programmes; `resistancePrograms` (`pest-plan.ts:431`) is persisted field resistance only |
| Suggestion and journal lines | partial | partial | partial | `pest-scout` suggestion (`suggestions.ts:168`), `sprayer-residue` (`:327`); no threshold or resistance-streak suggestion |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No scouting walk sheet: `scout_field` accepts a field (and optional zone per the tool schema), but the UI has no zone rows, count entry, noise range or "record" action; scouting is a one-shot tool form.
- No scouting age or author chip on any pest surface. The record list prints raw day fields, so "is this count fresh?" is a reading exercise, not a glance.
- `thresholdStatus` (`pest-plan.ts:145`) collapses every driver into one pressure number and one threshold number; degree-days, leaf-wetness pressure, crop stage and crop value are never shown as separate rows with their own weights.
- Resistance is a record-based proxy: `ResistancePrograms` says the engine's spray gate is not published (`pest-desk.tsx:1935-1938`), and `resistanceHistory` counts modes from records rather than the persisted factor.
- No season comparison card; `beneficialComparison` (`pest-plan.ts:940`) compares two beneficials, not three pest programmes.
- No paid focused visit exists, so the "walk versus pay" choice cannot be made.
- `buildSuggestions` (`suggestions.ts:100`) raises a pest-scout card only from a generic alert; it never names a stale record, a mode streak or a beneficial that a spray would end.
- The triage wizard chooses the best action (`pest-triage-wizard.tsx:24`) but the threshold drivers and resistance increment arrive only as flattened preview details.
- Empty states are per-card ("No weed pressure or carryover reported...", `pest-desk.tsx:1187-1191`); there is no single "No scouting records yet" first-run state that teaches walk or book.

## Proposed UX

- **Pest desk header:** one line per field with crop and stage, a pressure band and threshold line, a scouting age chip ("scouted day 84 · 6 d ago"), resistance chips, an active-beneficial badge and the one enabling verb.
- **Scouting walk sheet:** a dialog with zone rows (zone id, count, size, notes), a noise range per row and a "Record scout" action; a paid-visit button states its fee and what it sharpens, and the free walk is always beside it.
- **Threshold drawer:** three driver rows - degree-days, leaf-wetness pressure, crop value and stage susceptibility - each with value, unit and a short explanation, then one plain sentence: "Treat: expected loss $420 exceeds spray $180, and resistance cost is low."
- **Spray decision dialog:** product picker with labelled crops, rate against the label range, PHI/REI chips, WPS and applicator state, expected suppression, resistance warning and a net-benefit line; the confirm button names the cost and the resistance increment.
- **Resistance strip:** one row per mode with sprays used, under-dose marks, tank-mix marks and a projected trajectory labelled as a projection, separated from observed history.
- **Beneficials card:** target guild, efficacy, persistence remaining, cost and "which sprays would end this release".
- **Season comparison:** three columns - threshold discipline, calendar spray, no treatment - with cost, grade, cash and resistance on the same axes, plus a one-line "what this teaches".
- **Primary flow:** scout a field -> read the threshold -> decide wait -> scout again -> make one justified spray -> rotate a mode -> release a beneficial -> compare the season.
- **Empty state:** "No scouting records yet. Walk this field or book a focused visit - the threshold needs a fresh count."

## Data and server needs

- Project scouting age and author with each pest record (day, actor, zone scope) so the card can show freshness without parsing raw fields.
- Add a threshold driver slice (degreeDays, leafWetnessPressure, cropValueCents, stageSusceptibility) from the engine's threshold computation; the UI must not invent weights.
- Return a noise range or confidence interval with each scout count; if the engine does not publish one, show "noise range unavailable" rather than a fake band.
- Project the persisted resistance factor and the spray gate per field and product, replacing the record-based proxy (`pest-plan.ts:431`).
- Add a paid focused-visit tool with a fee and an owner-hours alternative, or record the decision as unavailable.
- Return season comparison rows for threshold, calendar and no-treatment programmes from the season summary; do not recompute them in the UI.
- Extend `PreviewResult.details` for `spray_field` with the resistance increment, PHI/REI and WPS state so the dialog can show them before commit.

## Accessibility

- Full keyboard path: map -> Pest desk -> field card -> threshold drawer or spray dialog -> confirm; focus is trapped in dialogs and restored on close.
- Pressure never relies on color: the band name, a number and an icon travel together, and the threshold notch is labelled.
- Units everywhere with tabular figures: counts per zone, degree-days, %, $/acre.
- Charts have a text summary and a data-table toggle; the resistance projection is text first.
- Reduced motion removes the meter transition; the settled number is unchanged. Sound is opt-in.
- At 360 px the field card, threshold drawer and spray dialog stack in one column with no horizontal overflow; zone rows and dialog buttons are 44 px targets; axe is clean (no serious/critical) on the spray dialog and threshold drawer.
- The pressure marker's accessible name matches its visible band and number, treat/wait is a word not a colour, and copy is 8th-grade with degree-day, leaf-wetness, mode of action and PHI explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows insects feed on plants, that some insects help, and that a spray costs money and carries a label.
- **Likely misconception:** any bug justifies a spray and a treated field is safe. The threshold meter and the resistance strip must show that treating below the line costs money without saving yield, and that repeated passes make chemistry weaker.
- **First success:** scouting a field and getting "below threshold - no spray needed", with the money saved shown on the card.
- **Teaching order:** scout -> read the threshold -> make one justified spray -> rotate a mode -> release a beneficial -> compare the season.
- **Safe practice:** practice mode with a forgiving field; the first spray is previewed with cost and residue; a paid visit can be compared against a free walk before spending.

## Usability risks

- **A noisy count is read as exact pressure** - prevention: every scouting row shows a noise range and a confidence word, and the band says where it sits relative to the threshold; recovery: a fresh visit narrows the range.
- **The threshold meter is trusted as a promise** - prevention: label it "advice from current counts", not a forecast, and show the drivers; recovery: the season comparison shows cases where treating still lost.
- **A beneficial is mistaken for a pest** - prevention: the scouting sheet labels beneficials with an icon and a name; recovery: the pest desk lists active releases beside the count.
- **Resistance is ignored because the spray worked** - prevention: the strip updates after every pass and warns on a same-mode streak; recovery: the warning names a rotation option.
- **A stale count is read as current pressure** - prevention: the age chip and author sit on the card, and an old record is labelled "stale - may have moved"; recovery: walk the field or book a visit.
- **Trust risk: the threshold is read as a guarantee of no loss** - prevention: the drivers and the advice label; recovery: the harvest attribution names causes rather than a final loss.
- **A control is disabled with no visible reason** - prevention: a blocked spray stays visible with the blocking row named under it (label, WPS or rate); recovery: the fix path is linked (labelled product, certification, rate reset).

## Emotional experience and pacing

- **Before:** alert, curious, slightly anxious after a windy week.
- **During:** the focus of a diagnosis - counting, comparing, deciding.
- **After:** quiet pride when restraint is vindicated; resolve when a treatment was justified.
- **Peak and ending:** the peak is the saved crop at harvest after a season of restraint; the ending is the comparison card with a low resistance profile. Remove the feeling that a bug count is a verdict: the player should feel informed, not scolded.

## Juice and feedback moments

- **Threshold band settles** (level 1): the pressure marker steps to its band with the band name and a short reason; reduced motion: static marker; sound: none.
- **Scouting record saved** (level 1): the history row slides in and the age chip resets; reduced motion: row appears; sound: a soft pencil tick, opt-in.
- **Justified spray completes** (level 2): pressure falls to the settled value while the cost posts and the resistance chip advances; reduced motion: final values; sound: a short spray hiss, opt-in.
- **Season comparison opens** (level 3): the three programme columns settle in order and the resistance profile draws; reduced motion: final columns; sound: a quiet harvest swell, opt-in.

## Open questions

- Does the student need raw counts, or is a band plus a noise word enough to teach thresholds?
- Is a paid focused visit a meaningful choice, or will players always walk for free?
- How early should resistance appear - within one season or across several - before it feels like a slow lesson?
- Should the threshold advice ever recommend treating when the drivers conflict (high pressure, low crop value), or always defer to the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each scouting record shows its age, author and noise range, and stale records are marked.
- [ ] The threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately.
- [ ] A spray preview shows label limits, rate, PHI/REI, WPS state and the resistance increment.
- [ ] A beneficial release shows its target guild, persistence remaining and which sprays end it.
- [ ] The resistance strip distinguishes observed history from a projection.
- [ ] The season comparison shows threshold, calendar and no-treatment outcomes on the same axes.
- [ ] Pressure, threshold and resistance are read from engine values; any unpublished value shows an honest unavailable state.
- [ ] No raw tool name, engine id or JSON appears on the pest card or spray dialog; fields, products and beneficials are named as the player knows them.
- [ ] Rate and zone counts are bounded, unit-labelled and defaulted; an out-of-label rate explains itself at the field.
- [ ] The threshold line, scouting age and resistance streak sit beside every choice, and the projection is visually distinct from observed history.
- [ ] A spray ends in an in-dialog receipt, and a test names it: spraying below the threshold shows a negative net-benefit line before the pass can be confirmed.

## Core dependencies (out of scope)

- Degree-day accumulation, infection pressure, economic-threshold arithmetic, pest damage and resistance modelling are engine models; the UI displays their outputs.
- Label constraints, WPS rules, coverage efficacy and product economics are engine rule sets.
- Beneficial suppression, weed seedbank effects, yield and grade loss, and cash settlement are engine authority.
- If the engine does not publish a value - a confidence interval, a per-zone loss estimate, a resistance projection - the UI says it is unavailable rather than computing one.
