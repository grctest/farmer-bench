# Spray-resistance treadmill farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk is unusually strong on resistance history, threshold text and harvest attribution, and the engine already models resistance accrual, label gates, unclean changeover, rinsate detection, re-entry and drift complaints, but the Guided surface lacks a sprayer card (last product, cleanout), a re-entry banner with a countdown, a safety card, a label-check preview before the spray, a stated detection chance before the illegal rinsate choice, and any outcome summary comparing the treadmill with a rotation.

## What the prompt asks for

- Resistance is a trajectory: repeated same-mode sprays degrade efficacy, the trip is flagged, and history is visible per product.
- An incompatible switch on an unclean sprayer is refused unless an override is accepted; cleaning costs labour, water and disposal.
- The legal rinsate path is priced; the illegal path states its detection chance and penalty before the choice.
- Wind and buffer checks gate a spray, and a drift complaint moves neighbour standing with a `crop_damage` kind.
- Re-entry blocks field work until the interval passes, with a visible countdown.
- Missing PPE and certification raise the Night injury hazard; buying them lowers it.
- A season of same-mode spraying ends with lower yield or quality and a lower score, or the UI says honestly that it found no effect.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pressure meter with threshold band in text | partial | partial | no | `pest-desk.tsx:759-812` meters one selected record with a notch and status text; no field-level meter across the farm |
| Resistance trajectory per product / mode | partial | partial | no | History card `pest-desk.tsx:717-729`, `:859-930`; grouping and risk bands from `pest-plan.ts:337-413`; counts modes but never shows efficacy after each spray |
| Same-mode trip flagged | partial | partial | no | Risk band goes high at repeat ≥ 3 `pest-plan.ts:383-388` with advice `:405-413`; no engine trip code, no per-mode timeline |
| Changeover blocked when unclean | partial | partial | no | Engine `UNCLEANED_CHANGEOVER` with enabling tool `sprayer-hygiene.ts:253-275`; no sprayer card in the UI showing last product or cleanout state |
| Clean cost previewed | no | no | no | Constants exist (0.5 h labour, 200 L water, $40) `sprayer-hygiene.ts:39-41`; the generic form never states them before submit |
| Rinsate legal vs illegal with detection chance | partial | partial | no | Legal cost $15, illegal fine $250 at 25% detection `sprayer-hygiene.ts:44-46`; the `manage_sprayer` form is generic (`action-dialog.tsx:84-92`) and states no chance |
| Wind / buffer gates | partial | partial | no | Engine drift checks `application-constraints.ts:463-531`; wizard shows wind only if the weather reports it `pest-triage-wizard.tsx:126-135`; no buffer preview |
| Drift complaint with kind and standing | partial | partial | no | Engine `crop_damage` `community.ts:998-1000`; Neighbours desk shows a complaint count and reputation fields `neighbours-desk.tsx:238-240, 615-628`; no recent complaint kind or causing spray |
| Re-entry countdown blocks work | no | no | no | Engine REI helpers `application-constraints.ts:324-345, 641-650, 1377-1406`; the UI has no re-entry banner or countdown |
| Safety card (PPE, certification, hazard) | no | partial | no | Engine `ppeStatus(...).factor` `labor-system.ts:270-275`; certification lives in People `people-desk.tsx`; no safety card in the Pest desk |
| Label checks previewed before spray | partial | partial | no | The spray tool runs hard gates and reports reasons `field-work.ts:374`; the triage preview lists window and wind but not the checks that will run `pest-triage-wizard.tsx:238-276` |
| Season outcome attributes yield to the spray pattern | no | no | no | Season recap has score and decisions only `season-recap.ts:295-304`; no treadmill-vs-rotation comparison |

## Gaps

- The Pest desk is a record browser first and a decision surface second: the pressure meter and resistance segments only appear after selecting a record (`pest-desk.tsx:369-395`), so there is no at-a-glance "which field is over threshold and how close is resistance".
- Resistance history counts modes and uses a heuristic band, but the engine's real trajectory (`resistanceStampAfterPass`, `resistanceFactorAfterSpray`, `application-constraints.ts:1791-1860`) is never surfaced; the player sees a count, not the efficacy that is left.
- There is no sprayer card: last product, cleanout state and contamination per machine exist in the engine (`manage_sprayer status` returns `residueProductId`, `lastCleanoutDay`, contamination maps `sprayer-hygiene.ts:226-270`) and in `context.records`, but nothing assembles them.
- The changeover refusal arrives after submit; the "clean or override" choice is not presented as a priced pair anywhere.
- The illegal rinsate path is a generic boolean in a generic form; the 25% detection chance is never stated before the choice, which is exactly the honesty failure the prompt warns about.
- Re-entry exists only as a number inside a chip if a record happens to report `rei` (`pest-desk.tsx:958-986`); there is no banner, no countdown and no field-work block message.
- A drift complaint is counted but not narrated: the Neighbours desk shows a complaint total and reputation fields, not "wind drift on the neighbour's field, standing -8".
- The triage wizard's preview is honest ("values come from reported records only", `pest-triage-wizard.tsx:306`) but thin: it does not enumerate the label checks, the expected efficacy after resistance, the re-entry, or the sprayer changeover it will trigger.
- The season says nothing about the treadmill: no measured yield or quality difference, no score comparison against a rotation strategy, and no "found no effect" honest alternative.

## Proposed UX

- **Pest desk header:** a field strip - one row per field with crop, pressure against the threshold as a small bar with the band name in text, resistance band chip, and the last product used. Selecting a row filters the rest of the desk.
- **Resistance trajectory card:** per mode a sparkline of efficacy after each spray, the current factor ("efficacy 62% of label"), the same-mode streak, and a plain trip sentence: "You have sprayed mode 4 three times; the next spray is 40% weaker. Try mode 7 or a beneficial."
- **Sprayer card:** per machine, the last product, the cleanout state ("needs cleaning before a different mode"), the contamination debit, and two priced buttons - "Clean: 0.5 h crew, 200 L, $40" and "Override: accept the contamination debit".
- **Rinsate chooser:** two named paths - "Legal disposal, $15" and "Drain, $0 now - 25% chance of detection, $250 fine" - with the roll result after: "Not detected this time" in plain text, never silent.
- **Spray preview:** the checks that will run as a list with pass or reason (stage, rate, wind, buffer, pollinator, re-entry, changeover), the expected efficacy after resistance, the cost, and the re-entry window before confirm.
- **Re-entry banner** on field cards and in the chore dock: "Field work blocked until Evening, day 12. 4 hours remain." with the reason and a "plan for after" link.
- **Neighbours card line:** "Last complaint: drift, crop damage on field 3, day 9 · standing -8" with a link to the receipt.
- **Safety card:** PPE and certification rows with the current hazard factor and the change each purchase would make ("+$180 certification → hazard 1.4% → 1.0%").
- **Outcome summary** in the season recap: "Same-mode sprays: 14 of 18 · resistance high on 2 targets · yield factor 0.88 vs 0.97 for rotation" or, when the numbers do not support a claim, "No measurable effect found in this run".
- **Primary flow:** notice the field strip → open the trajectory → choose a different mode → preview the label checks and the changeover → clean or override → spray → read the outcome → plan the next pass.

## Data and server needs

- Project the per-field/per-target `resistanceFactor`, `sameModeStreak`, `efficacyAfter` and the trip flag from the engine (`application-constraints.ts:1791-1860`) into the Pest desk view (`protocol.ts:960-961`).
- Expose the sprayer hygiene summary (`residueProductId`, `lastCleanoutDay`, contamination by field and machine, storage efficacy) as a typed `SprayerDeskView` rather than a tool-only `manage_sprayer status` result (`sprayer-hygiene.ts:226-270`).
- Return the re-entry block (`blockedUntilTick`, `hoursRemaining`, `fieldId`) and the frost/activation window in the field projection; the UI must not compute ticks.
- Return the label-check results from the dry run as a typed list of `{ check, ok, reason }`, not only a single failure code.
- Return the rinsate outcome (`legal`, `detected`, `fineCents`, `costCents`) as typed details on the envelope so the card can say whether the roll fired.
- Expose the PPE/certification hazard factor and its delta per purchase from the labour system (`labor-system.ts:270-295`).
- Add a season attribution block (spray pattern, resistance end-state, yield/quality delta, or "no effect") to the report used by `buildSeasonRecap` (`season-recap.ts:295-304`).
- Keep `redactSeeds` (`observation.ts:77`) applied; the detection roll never reveals the seed.

## Accessibility

- Keyboard path through the field strip, the trajectory card and the preview; focus returns to the spray row after a refusal.
- Status is icon + text + colour: safe, near threshold, over threshold, blocked.
- Rates, wind and buffers carry units; resistance is a percentage with its basis ("of label efficacy").
- Reduced motion: no spray plume; the pressure bar settles once (`global.css:216-219`).
- The threshold band is labelled in words, not only shaded; the rinsate detection chance is a sentence, not a colour.

## Player mental model and learnability

- **Prerequisites:** pests damage crops, treatments exist, and labels have limits.
- **Likely misconception:** that every bug is a pest and every spray is progress. The correction: the threshold line, the beneficial labels, and the resistance trajectory say otherwise.
- **First success:** spray within the labels, watch pressure fall, and see efficacy drop when the same mode repeats.
- **Teaching order:** threshold → label checks → changeover → resistance → re-entry → drift/neighbours → PPE.
- **Safe practice:** Practice mode; scouting is free, treatment is previewed with cost and residue, and a rotation can be compared with the treadmill.

## Usability risks

- **Spraying below the threshold** - prevention: the strip shows the line and the pass cost; recovery: the preview states the expected gain honestly.
- **Resistance is ignored** - prevention: the trajectory is visible per mode and the trip warning is text; recovery: the warning names an alternative mode.
- **A beneficial is mistaken for a pest** - prevention: the card labels beneficials distinctly; recovery: scout records separate them.
- **The illegal rinsate is assumed safe when undetected** - prevention: the detection chance is stated before the choice; recovery: the receipt says whether the roll fired.

## Emotional experience and pacing

- **Before:** alertness - a field walker's attention.
- **During:** suspense as pressure meets the threshold, and the pull of the familiar product.
- **After:** satisfaction when a rotated treatment works; a creeping caution as resistance grows.
- **Peak and ending:** the peak is a saved crop through a resistance-aware choice; the ending is a season summary comparing the treadmill with rotation. Remove invincibility - no spray should feel free forever.

## Juice and feedback moments

- **Threshold band moves** (level 1): the meter steps with the band name in text; reduced motion: static band; sound: none.
- **Treatment applied** (level 2): pressure falls to the settled value and the cost posts; reduced motion: final values; sound: a soft spray bed, opt-in.
- **Resistance trip** (level 3, milestone): an amber card names the mode, the efficacy left and the alternative; reduced motion: static card; sound: one low note, opt-in.
- **Drift complaint** (level 2): the Neighbours card shows the kind and the standing change; reduced motion: static card; sound: none.

## Open questions

- How do we teach the threshold idea without it feeling like a hidden number?
- Should the resistance history be per product, per mode, or both?
- Is the treadmill best taught as a whole season, or as a single field's arc?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each label reason from the closed taxonomy blocks a spray with a distinct readable code.
- [ ] An unclean changeover is blocked, with clean and override both priced.
- [ ] The illegal rinsate path states its detection chance before the choice.
- [ ] The resistance factor after each spray is visible and the trip is flagged.
- [ ] Re-entry blocks field work with a countdown.
- [ ] A drift complaint records its kind and moves neighbour standing.
- [ ] Missing PPE and certification change the injury hazard, and buying them changes it back.
- [ ] The season outcome attributes yield, quality and score to the spray pattern, or says it found no effect.

## Core dependencies (out of scope)

- Resistance trajectory, label checks, re-entry timing and buffer checks are engine application authority (`application-constraints.ts`); the UI displays them.
- Sprayer hygiene, rinsate legality and the contamination debit are engine authority (`sprayer-hygiene.ts`); the UI shows the costs.
- Drift complaints and neighbour standing are community authority (`community.ts`); the UI shows the record.
- Injury hazard and PPE effects are safety authority (`labor-system.ts`); the UI shows the factor.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Pest desk is a record browser first and a decision surface second: the pressure meter and resistance segments only appear after selecting a record (`pest-desk.tsx:369-395`), so there is no at-a-glance "which field is over threshold and how close is resistance".
  - Resistance history counts modes and uses a heuristic band, but the engine's real trajectory (`resistanceStampAfterPass`, `resistanceFactorAfterSpray`, `application-constraints.ts:1791-1860`) is never surfaced; the player sees a count, not the efficacy that is left.
  - There is no sprayer card: last product, cleanout state and contamination per machine exist in the engine (`manage_sprayer status` returns `residueProductId`, `lastCleanoutDay`, contamination maps `sprayer-hygiene.ts:226-270`) and in `context.records`, but nothing assembles them.
  - The changeover refusal arrives after submit; the "clean or override" choice is not presented as a priced pair anywhere.
  - The illegal rinsate path is a generic boolean in a generic form; the 25% detection chance is never stated before the choice, which is exactly the honesty failure the prompt warns about.
  - Re-entry exists only as a number inside a chip if a record happens to report `rei` (`pest-desk.tsx:958-986`); there is no banner, no countdown and no field-work block message.
  - A drift complaint is counted but not narrated: the Neighbours desk shows a complaint total and reputation fields, not "wind drift on the neighbour's field, standing -8".
  - The triage wizard's preview is honest ("values come from reported records only", `pest-triage-wizard.tsx:306`) but thin: it does not enumerate the label checks, the expected efficacy after resistance, the re-entry, or the sprayer changeover it will trigger.
  - The season says nothing about the treadmill: no measured yield or quality difference, no score comparison against a rotation strategy, and no "found no effect" honest alternative.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
