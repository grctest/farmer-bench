# Spray-resistance treadmill - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk is strong on resistance (per-target mode history, risk band, a capped meter, programs and per-field weed resistance) and the Sprayer care card is nearly a complete label/hygiene surface with both rinsate paths priced and the detection chance stated, but the triage wizard runs no label-check list and shows no expected efficacy after resistance, there is no re-entry countdown banner, no safety card for PPE or certification hazard, the neighbours card counts complaints without their kind, and the season summary never attributes yield, quality or score to the spray pattern.

## What the prompt asks for

- Resistance as a trajectory: repeated same-mode sprays degrade efficacy, the same-mode trip is flagged, and history is visible per product.
- Changeover matters: an incompatible switch on an unclean sprayer is refused unless an override is deliberately accepted; cleaning costs labour, water and disposal.
- Rinsate is a decision: the legal path is priced; the illegal path carries a seeded detection chance and a penalty when caught.
- Drift has neighbours: wind and buffer checks gate a spray, and a complaint moves neighbour standing with a `crop_damage` kind.
- Re-entry is a rule: field work is blocked until the interval passes, with a visible countdown.
- Safety has a price: missing PPE and certification raise the Night injury hazard; buying them lowers it.
- The treadmill has an outcome: a season of same-mode spraying ends with lower yield or quality and a lower score - or it does not, and the UI says which honestly.
- Controls: a field picker, a product select grouped by mode, a rate number with a stepper, a measured wind readout, and a rinsate radio pair with each price.
- Bounds: rate bounded by the label band with a unit chip, stage and area pre-filled, volume derived and shown before confirm.
- A preview listing every label check with pass or reason, the changeover state and the expected efficacy after resistance, and a receipt that repeats them with the resistance tick.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pressure against the threshold | yes | partial | partial | `pest-desk.tsx:440-443`; `pest-plan.ts:132-190` |
| Resistance history per target and mode | yes | partial | no | `pest-desk.tsx:1125-1133,1752-1825`; `pest-plan.ts:277-415` |
| Same-mode trip flagged as a word | partial | partial | no | risk band and note `pest-desk.tsx:1758-1762`; `pest-plan.ts:320-334`; no literal "trip" flag |
| Changeover blocked, clean and override both priced | partial | partial | no | `sprayer-hygiene-card.tsx:108-158` residue, changeover required and cleanout cost; no override control |
| Rinsate legal and illegal paths priced | yes | partial | no | `sprayer-hygiene-card.tsx:321-400` legal cost, illegal fine and detection % |
| Label pre-flight checks | partial | partial | no | `sprayer-hygiene-card.tsx:161-226` stage, product, rate, buffer, PHI, hours since application, plant-back, MoA, strict mode and block reasons |
| Preview of the pass with expected efficacy | partial | partial | no | `pest-triage-wizard.tsx:238-353` threshold, resistance, window, wind, spray/beneficial/wait values; no label checks or post-resistance efficacy |
| Re-entry blocks work with a countdown | partial | partial | no | REI as a record fact `pest-desk.tsx:1977`; engine block `engine/application-constraints.ts:641-645,1377-1382`; no banner |
| Drift complaint kind moves standing | partial | no | no | complaint counts `neighbours-desk.tsx:87-88,243-245`; kinds exist in the engine `engine/community.ts:56,128,597` |
| PPE and certification change the hazard | no | partial | no | compliance tools exist (`tools/registry/compliance.ts:960,990`); no safety card in `src/_astro` |
| Season outcome attributes yield and score | no | no | no | no pest-attribution surface in `pest-desk.tsx` or the season recap |
| Product and mode by name, not id | partial | partial | no | mode names in history; product ids in `sprayer-hygiene-card.tsx:239,284` and records |
| Rate bounded with unit, volume derived | partial | partial | no | generic schema form via `action-inputs.tsx`; no label-band bound in the wizard |
| Empty state | partial | n/a | n/a | "No spray or treatment records reported..." `pest-desk.tsx:1754-1758` |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No label-check list in the triage preview.** The pass form knows the label gates at dispatch (`field-work.ts:374`), but the wizard shows only threshold, resistance, a generic window fact and wind (`pest-triage-wizard.tsx:238-353`); stage, rate band, buffer, pollinator and rainfast checks are not listed with pass or reason before the spray.
- **No expected efficacy after resistance.** The history says a mode repeated; the preview never states "expected efficacy 40% of label at the current resistance".
- **No changeover state in the wizard.** The Sprayer card shows a residue and a required changeover (`sprayer-hygiene-card.tsx:114-135`), but the pass flow does not read it; a pass can be composed without seeing that the tank holds another product class.
- **No override path.** Clean is priced; there is no "accept the contamination debit" control beside it.
- **No re-entry countdown.** REI appears as one fact in a selected record (`pest-desk.tsx:1977`) and the engine blocks work (`engine/application-constraints.ts:1377-1382`), but no banner says "Field work blocked until Evening, day 12. 4 hours remain."
- **No safety card.** PPE stock, certification and the Night injury hazard are reachable only as generic compliance tools, if they appear at all; there is no card with status and the hazard each item would change.
- **The neighbours card loses the kind.** It counts complaints (`neighbours-desk.tsx:87-88,243-245`) but never shows `crop_damage` or which spray caused it.
- **No treadmill outcome.** The season summary reports a score like any other run; nothing compares the same-mode season with a rotation or attributes a yield or quality difference.
- **Ids lead in the sprayer card.** Products, machines, fields and apiaries render as ids (`sprayer-hygiene-card.tsx:113,239,284,412,434`).
- **No in-dialog receipt for a spray.** The journal keeps the turn receipt (`journal-panel.tsx:194-252`), but the triage wizard closes into the action form and the resistance tick is read later on the desk.
- **The rate band is not enforced in the wizard.** Only the generic form's validation stands between the player and an off-label rate.

## Proposed UX

- **Pest desk header** keeps the pressure meter, the threshold line labelled in words and the resistance segment strip; the history card stays as is, with a `trip` chip added on a high-risk target: `Mode 4 repeated 3x - efficacy falling`.
- **Triage wizard, three steps:** Field (name, crop, stage, acres) -> Problem (record by name with pressure and beneficial labels) -> Review. The review becomes the deal block:
  - Label checks as a checklist: `Stage: pass`, `Rate 1.2 L/ac within 0.8-1.5`, `Wind 8 km/h under 15`, `Buffer 30 m: 45 m to the creek`, `Pollinators: bloom - warning`, each with a one-word verdict and the reason.
  - `Expected efficacy after resistance: 62% (down from 88% - 3 sprays of the same mode)` with the estimate chip.
  - `Tank holds product A: clean $40 / 3 crew h / 200 L water, or accept the contamination debit $X`.
  - `Re-entry: 12 h, work resumes Evening`.
  - Cost and volume: `480 L at $2.10/L = $1,008 (estimate)`, rate bounded by a stepper with its unit chip.
- **Re-entry banner** on the field card and the spray form: "Field work blocked until Evening, day 12. 4 hours remain." with the reason and a `Plan for after` action.
- **Safety card** on the People or Pest desk: PPE stock by item, certification status, and `Night injury hazard x1.4 - buy a respirator to lower it`. Each line is a real action or an honest "not published".
- **Neighbours card:** the most recent complaint as `crop_damage - field 3 spray, standing -4`, linking to the complaint record; no raw ids.
- **Season outcome summary:** if the treadmill ran, `Same-mode season: yield factor 0.92 vs 1.04 with rotation; quality grade down one; score -18 - attributed to 6 same-mode sprays`. If the engine found no effect, it says "No measurable effect found" rather than implying one.

Primary flow: notice pressure against the threshold -> open triage -> read the label checks and post-resistance efficacy -> see the changeover choice -> confirm -> read the receipt with the resistance tick -> the history updates.

## Data and server needs

- A label-check projection per candidate pass: gate name, pass or reason, and the bound used (`engine/application-constraints.ts` already computes them).
- Expected efficacy after the current resistance for the selected product and mode (the agronomy spray-efficacy authority, `engine/agronomy-spray-efficacy.ts`).
- Sprayer changeover state in the pass context, with the clean cost and the override debit.
- `reiUntilTick` or hours remaining, plus the plain time words, on the field view (`engine/application-constraints.ts:1377-1382`).
- PPE allocation and the current hazard multiplier from the compliance observation (`tools/registry/compliance.ts:990`).
- Complaint kind and magnitude on the neighbour record (`engine/community.ts:597-666`).
- A season spray-pattern attribution from the run report: same-mode count, rotation comparison and the yield/quality delta, or an explicit "no effect".

## Accessibility

- Keyboard: the pressure meter is a labelled graphic with its value as text, history rows are reachable, form fields are in order; Escape closes the wizard with a discard guard and returns focus to the Pest desk.
- Status is icon + text + colour: safe, near threshold, over threshold, blocked, trip.
- Rates carry `L/ac`, wind `km/h`, buffers `m`, resistance a percentage with its basis.
- Reduced motion: no spray-plume animation; the pressure bar settles once. The threshold band is labelled in words, never only shaded.
- At 360 px the threshold label sits beneath the meter, the history stacks per mode, and the preview checks wrap one per line.

## Player mental model and learnability

- **Prerequisites:** pests damage crops, treatments exist, and labels have limits.
- **Likely misconception:** that every bug is a pest and every spray is progress. The correction: the threshold line and beneficial labels say otherwise, and resistance makes the same spray weaker.
- **First success:** spray within the labels, watch pressure fall, and see efficacy drop when the same mode repeats.
- **Teaching order:** threshold -> label checks -> changeover -> resistance -> re-entry -> drift/neighbours -> PPE.
- **Safe practice:** Practice mode; scouting is free, treatment is previewed with cost and residue, and a rotation can be compared with the treadmill.

## Usability risks

- **Spraying below the threshold** - prevention: the meter shows the line and the pass cost; recovery: the preview states the expected gain honestly.
- **Resistance is ignored** - prevention: the history is visible per product and the trip warning is text; recovery: the warning names an alternative mode.
- **A beneficial is mistaken for a pest** - prevention: the card labels beneficials distinctly; recovery: scout records separate them.
- **The illegal rinsate is assumed safe when undetected** - prevention: the detection chance is stated before the choice; recovery: the receipt says whether the roll triggered.
- **A resistance trip looks like a normal number** - prevention: a word plus an amber shape on the mode row, and the next spray's expected efficacy shown lower; recovery: the card names an alternative mode.
- **Unpublished efficacy reads as 100%** - prevention: `unavailable - not estimated` and no promised gain (`pest-plan.ts:1445-1451`); recovery: the outcome summary fills it in after the spray.

## Emotional experience and pacing

- **Before:** alertness - a field walker's attention.
- **During:** suspense as pressure meets the threshold, and the pull of the familiar product.
- **After:** satisfaction when a rotated treatment works; a creeping caution as resistance grows.
- **Peak and ending:** the peak is a saved crop through a resistance-aware choice; the ending is a season summary comparing the treadmill with rotation. Remove invincibility - no spray should feel free forever.

## Juice and feedback moments

- **Threshold band moves** (level 1): the meter steps with the band name in text; reduced motion: static band; sound: none.
- **Treatment applied** (level 2): pressure falls to the settled value and the cost posts; reduced motion: final values; sound: a soft spray bed, opt-in.
- **Resistance trip** (level 3, earned): an amber card names the mode, the efficacy left and an alternative; reduced motion: static card; sound: one low note, opt-in.
- **Drift complaint** (level 2): the neighbours card shows the kind and the standing change; reduced motion: static card; sound: none.

## Open questions

- How do we teach the threshold idea without it feeling like a hidden number?
- Should the resistance history be per product, per mode, or both?
- Is the treadmill best taught as a whole season, or as a single field's arc?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each label reason blocks a spray with a distinct readable code and a plain sentence.
- [ ] An unclean changeover is blocked, with clean and override both priced.
- [ ] The illegal rinsate path states its detection chance before the choice, and the receipt says whether it triggered.
- [ ] The resistance factor after each spray is visible and a trip is flagged.
- [ ] Re-entry blocks field work with a countdown.
- [ ] A drift complaint records its kind and moves neighbour standing.
- [ ] Missing PPE and certification change the injury hazard, and buying them changes it back.
- [ ] The season outcome attributes yield, quality and score to the spray pattern, or says it found no effect.
- [ ] No product id, mode number or tool name is the primary label; products and modes read by name with the history beside them.
- [ ] Rate is bounded by the label band with its unit, the volume is derived and shown, and an unpublished efficacy reads "unavailable", never 100%.
- [ ] The triage wizard is keyboard-complete, 360 px overflow-free and axe-clean with the preview open.

## Core dependencies (out of scope)

- Resistance trajectory, label checks, re-entry timing and buffer checks are engine application authority (`engine/application-constraints.ts`, `engine/agronomy-spray-efficacy.ts`); the UI displays them.
- Sprayer hygiene, rinsate legality and contamination debit are engine authority; the UI shows the costs.
- Drift complaints and neighbour standing are community authority (`engine/community.ts`); the UI shows the record.
- Injury hazard and PPE effects are safety authority; the UI shows the factor.
- The season attribution needs the run report to carry a spray-pattern comparison; until then the UI must say "no effect found" only when that is what the engine says.
