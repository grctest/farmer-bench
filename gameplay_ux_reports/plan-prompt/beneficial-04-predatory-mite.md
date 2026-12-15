# Predatory mite release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-04-predatory-mite.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - predatory mites are catalogued at 2,000¢/acre, 28 days and 0.25 efficacy targeting gray leaf spot, and the crop-protection comparison can line them up against the generic spray for a gray leaf spot profile; but the release is offered from the same pest list as insects with only a small kind badge, no disease-pressure card exists, there is no fungicide-specific comparison with residue notes, no steady-versus-improved outcome copy or severity history, and a missing severity reading does not block the release.

## What the prompt asks for

- Mites presented accurately: gray leaf spot (a disease, not an insect), 2,000¢/acre, 28 days active, provisional 0.25 efficacy (the lowest band).
- The difference between pest control and disease pressure management taught without pretending the mite is a fungicide.
- The lower efficacy made honest: the band, the suppression floor and a recommendation to scout more often, so the player is not disappointed by a silent outcome.
- The 28-day window, cap, duplicate rule and expiry kept visible.
- Comparison with a fungicide on cost, duration, residue and expected effect.
- The release linked to disease severity readings and harvest quality.
- A "Leaf spots in Field 4" card under disease pressure (not the pest list), a planner that explains the living-control option, a countdown card and an expiry reminder.
- Manual: Shop → Field supplies → Beneficials, field Health tab with disease severity and release history, More Tools entries for scouting and release forms.
- A staged dialog: field picker from the disease card showing gray leaf spot severity, read-only acres, optional lot only when a beneficial lot exists, the total ("2,000¢/acre x 25 ac = 50,000¢"), the 28-day expiry, the cap meter and a line that the band is lower than the fungicide beside it.
- A disease pressure card with severity, spread trend and affected area, visually and verbally separate from the insect pest card, and a treatment comparison labelled "Living control (disease)" versus fungicide with cost, duration, band, residue notes and a "best when" line.
- An active card with species, target disease, days remaining, band and scout action; a history table with expired rows and observed severity change.
- Before commitment: total, the lower band with provenance, the window and the fungicide comparison. After: ledger line, active badge, journal entry and a scouting reminder scheduled before expiry because the effect is subtle.
- Honest outcome copy: "Severity held steady" and "Severity improved" are distinct; a flat result is never rounded up to a win.
- Cap, duplicate and cash rejections specific and non-destructive; expired releases stay visible with the observed outcome.
- A receipt (species, field, target disease, total, expiry, release id, or "nothing charged") and the deal line "25 ac x 2,000¢ = 50,000¢ - gray leaf spot - expires day 212" beside the fungicide line.
- Unlock with the first gray leaf spot finding; first use guided and explicitly framed as lower efficacy; later learning when it is worth it (early, low severity, resistant varieties, organic goals); the certification goal links to the organic and pollinator-friendly journeys.
- Failure paths: no gray leaf spot ("No disease pressure found; scout again if leaves changed"), wrong field, cap, duplicate, no cash, expired - each naming the field and next step.
- Accessibility: disease and pest panels distinguished by headings and text, "provisional 0.25" with a source line and floor explanation, real headers and tabular units, severity bars with text values, chart alternatives, reduced motion, Escape with a discard guard, 360 px stacking, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite offered with target disease, 2,000¢/acre, 28 d, 0.25 | partial | partial | no | planner `pest-desk.tsx:735-780`; profile `beneficials.ts:56-64`; target profile `pests.ts:368-381` |
| Disease card separate from the insect pest card | no | no | no | one `Pest & scouting records` list `pest-desk.tsx:347-395`; one protection drawer for all profiles `pest-desk.tsx:1380-1610` |
| "Living control (disease)" label | no | no | no | release card reads `Release Predatory mites` `pest-plan.ts:1419-1433`; no disease wording |
| Lower band with provenance and floor explained | no | no | no | bare `25% efficacy` `pest-desk.tsx:741-745`; floor `beneficials.ts:66` |
| Fungicide comparison with residue | partial | no | no | generic `Spray` card `pest-desk.tsx:1518-1560`; no residue line; spray option `pest-plan.ts:1384-1408` |
| Severity reading and spread trend | partial | partial | no | pressure from `field.pestPressure` `pest-plan.ts:1269-1272`; no spread trend or history |
| Missing severity blocks the release | no | no | no | field picker lists all fields `entity-options.ts:176`; refusal only at the tool `beneficials.ts:145-151` |
| "Held steady" versus "improved" outcome | no | no | no | no severity history or outcome strings anywhere in `pest-desk.tsx` |
| Active card with target disease and days left | no | partial | no | release state `field-state.ts:288-294`; engine view unprojected `beneficials.ts:250-276` |
| History table with expired rows | no | partial | no | no history table in `pest-desk.tsx` |
| Scouting reminder before expiry | partial | partial | no | generic expiry alert ≤3 days `observe-alerts.ts:1132-1149` |
| Cap / duplicate / cash explained | partial | partial | no | tool refusals `field-work.ts:1745-1757`, `beneficials.ts:156-171`; generic copy `language.ts:377-392` |
| Harvest link | partial | partial | no | `harvest-attribution.ts:178-260`; no release link |
| AI release paired with the disease reading | no | no | partial | tool trace only `decision-trace-panel.tsx:70-90` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- Disease and insects share one surface: gray leaf spot sits in the same `Pest & scouting records` list (`pest-desk.tsx:347-395`, `PEST_KIND` at `53-54`) and the same `Crop protection` drawer (`pest-desk.tsx:1380-1610`) as aphids and rootworm; the only distinction is a small `{selected.kind}` badge (`pest-desk.tsx:1489-1495`), so a player can reasonably expect mites to eat insects.
- The release card never says the target is a disease: `protectionCompare` labels it `Release ${name}` (`pest-plan.ts:1419-1433`) and the mite section has no "living control (disease)" wording.
- The lower band is not framed: the planner prints `25% efficacy` like the others (`pest-desk.tsx:741-745`), with no "lowest band" or floor explanation (`beneficials.ts:66`).
- No fungicide comparison: the spray card is generic (`pest-desk.tsx:1518-1560`) with no residue note, no duration in weeks and no "best when" line; the prompt's mite-versus-fungicide trade-off is not represented.
- No severity history or honest outcome strings: the desk has no table of prior readings, so "Severity held steady" versus "Severity improved" cannot be produced; the flat result risk is unaddressed.
- A missing severity reading does not block anything: the field picker lists all fields (`entity-options.ts:176`) and the refusal happens at the tool with a generic code (`language.ts:377-392`).
- The release state cannot carry target disease, days remaining or suppression (`field-state.ts:288-294`); the engine view that does (`beneficials.ts:250-276`) is not projected.
- No Health tab: the field desk groups disease under `Pest & weeds` hints (`field-desk.tsx:100-101`), not a separate health surface as the prompt assumes.
- No history table and no re-release row for expired mites.
- No scouting reminder tied to the subtle 28-day effect beyond the generic ≤3-day alert (`observe-alerts.ts:1132-1149`).
- The lot picker offers every inventory lot (`entity-options.ts:352-375`) and missing acreage reads as 0 (`entity-choices.ts:58`).
- The organic/pollinator-friendly cross-link exists only as desk tabs (`office-dialog.tsx:199-207`), not as a contextual link from the mite planner.

## Proposed UX

- **Disease pressure card** above the pest list, headed `🍂 Gray leaf spot · disease · Field 4`, with a severity bar and text value, a spread-trend word (`rising / flat / falling`) only when two readings exist, affected acres, and one `What can I do?` action. A sibling `Insects` card keeps aphids and rootworm separate, with a one-line explainer: "Diseases are managed with fungicides or living controls; insects with beneficials or sprays."
- **Treatment comparison** labelled in words: `Living control (disease) - Predatory mites` versus `Fungicide` versus `Wait and re-scout`, with cost, duration, band, residue note (`residue: none claimed - read the label`) and a "best when" line.
- **Release dialog**: `Field 4 · corn · 25 ac`, `2,000¢/acre x 25 ac = 50,000¢`, `Target: gray leaf spot (disease)`, `Expires day 212 (28 days)`, `0.25 efficacy · provisional estimate · lower than the fungicide's 0.65 · some pressure may remain`, `1 of 6 releases used`, and a fungicide line with its cost and band beside it.
- **Scouting reminder** scheduled at day 208: `Mites expire in 4 days - scout the leaves to see whether severity held`.
- **Outcome copy**: after the next reading, `Severity held steady (0.32 → 0.32)` in a neutral tone or `Severity improved (0.32 → 0.24)` with a single check; never an up-arrow on a flat number.
- **Active card and history**: `Predatory mites · Field 4 · gray leaf spot · 12 of 28 days left · band (provisional) · Scout`, then a history row with released, expired, paid and the observed severity.
- **Empty state**: "No living controls active on this field. Mites target gray leaf spot - a disease - for 28 days."
- Primary flow: disease alert → disease card → comparison → field with severity → total, expiry and lower-band note → confirm → receipt → active card → reminder → scout → steady/improved label.

## Data and server needs

- Project the per-field active release view (`beneficials.ts:250-276`) with `fieldId`, `targetPestIds`, `daysRemaining` and `suppression` through `protocol.ts`.
- Publish the disease reading with its day and severity per field so a trend and a steady/improved label can be derived honestly (`pest-plan.ts:1269-1272` reads only a single pressure).
- Expose the fungicide product as a named treatment with cost, duration, band and residue fields, not only the generic spray cost (`pest-plan.ts:1384-1408`).
- Publish the provisional band and provenance id (`beneficials.ts:227-237`) on the catalogue profile.
- Carry cost, acres and expiry on the release record (`field-work.ts:1770-1795`).
- Block a release when the field has no severity reading, with a field-level reason from the server, instead of a generic code.
- Filter `lotId` to beneficial lots or hide it (`entity-options.ts:352-375`).
- AI cockpit: per-call results and a severity series, so the model's release sits beside the later reading.

## Accessibility

- Disease and pest panels are distinguished by headings and text, not colour alone (and not only by the small kind badge).
- The efficacy band is shown as "provisional 0.25" with a source line and a short floor explanation.
- Tables have real headers and tabular numbers with units; severity bars carry text values; any chart has a data-table alternative.
- Reduced motion removes pulses and bar animations; the steady/improved label is text.
- Escape closes the planner and release dialogs with a discard guard; focus returns to the disease card.
- At 360 px the disease card, comparison table and dialog stack with no horizontal overflow; the Release button and field picker keep 44 px targets; axe clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows leaf spots signal a disease and that fungicides are one response.
- **Likely misconception:** beneficials are insects that eat pests. The mites target gray leaf spot, a disease, so the disease card must be visually and verbally separate from the insect card.
- **First success:** see a gray leaf spot severity reading, compare mites with a fungicide, release on a field and watch severity stabilise.
- **Teaching order:** disease versus pest, the lower provisional band, the 2,000¢/acre total, the 28-day window and extra scouting.
- **Safe practice:** the first use is guided and explicitly framed as a lower-efficacy option, with the organic journey linked.

## Usability risks

- **Expecting mites to eat aphids** - prevention: the release is offered from the disease card, not the pest list, and the label says "Living control (disease)"; recovery: the comparison names the target disease.
- **Rounding a flat result up to a win** - prevention: "Severity held steady" and "Severity improved" are distinct strings and the bar carries the text value; recovery: the history row keeps the observed severity.
- **Disappointment at low efficacy** - prevention: the 0.25 band is shown with provenance and the floor explained; recovery: a scouting reminder is scheduled before expiry.
- **A missing severity reading read as healthy** - prevention: an unpublished severity says "not available" and the release is blocked; recovery: "Scout field health" refreshes the reading.
- **The fungicide read as the only real option** - prevention: the comparison shows residue and duration honestly; recovery: the "best when" line names early, low-severity cases.

## Emotional experience and pacing

- **Before:** concern - spots are spreading.
- **During:** careful, patient management with modest expectations.
- **After:** honest calm - stabilised is a result, not a failure.
- **Peak and ending:** the follow-up severity reading is the peak; the harvest-quality link is the ending. Remove hype - the mite must never be sold as a fungicide.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge appears with the 28-day expiry date; reduced motion: instant badge; sound: none.
- **Severity follow-up** (level 2): the severity bar updates with an explicit steady/improved label and the before → after numbers; reduced motion: instant bar; sound: none.
- **Comparison with fungicide** (level 1): cost, duration, band and residue line up side by side; reduced motion: the same table; sound: none.

## Open questions

- Will students accept a lower-efficacy living control, or always pick the fungicide?
- Does the disease-versus-pest distinction land without a tutorial sentence?
- Is a 28-day window right for a disease that moves slowly?

## Acceptance criteria

- [ ] A student can tell that predatory mites target gray leaf spot, a disease, and not insects.
- [ ] The efficacy band is shown as provisional and lower than the chemical alternative, with provenance.
- [ ] The total cost and 28-day expiry are visible before confirmation.
- [ ] Active releases and expired history are both inspectable.
- [ ] Cap, duplicate and cash errors are specific and non-destructive.
- [ ] The follow-up severity result distinguishes stable from improved.
- [ ] The release is linked to the harvest outcome in the journal.
- [ ] The dialog identifies gray leaf spot as a disease and never presents the mite as an insect predator.
- [ ] A flat severity result is reported as "held steady", never as an improvement.
- [ ] A missing severity reading blocks the release with a visible reason and a scout action.
- [ ] At 360 px the disease card and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed severity.
- Cash-only purchasing is a catalog limitation; a lot picker appears only when real beneficial lots exist.
