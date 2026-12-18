# Spray-resistance treadmill - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Pest desk now does the hard part of the lesson: `thresholdStatus` compares any reported pressure against a threshold and prints "Pressure 42 is above threshold 30" (`src/_astro/src/game/pest-plan.ts:147-190`), `resistanceRisk` counts distinct modes per target and says "rotate chemistry to slow resistance" (`pest-plan.ts:230-262`), `resistanceHistory` reads per-mode treatment history (`:338-...`), and the desk renders a `ThresholdMeter`, `ResistanceSegments`, a stage-window strip, a protection-label catalog and a harvest-attribution section (`src/_astro/src/components/game/pest-desk.tsx:443-475,344,337-342`). The guided triage wizard carries threshold, resistance, efficacy, wind and re-entry into its preview (`pest-triage-wizard.tsx:120-156,201-280`). What is missing is the *treadmill's consequence*: no per-spray efficacy-after-resistance number on the receipt, no trip flag on a mode row, no sprayer cleanout/override pricing view on the Pest desk, no rinsate choice with a stated detection chance, no neighbour complaint receipt, and no season outcome that attributes yield/quality/score to the spray pattern. The warning is legible; the slow loss is not yet closed into a loop.

## What the prompt asks for

- Resistance is a trajectory: repeated same-mode sprays degrade efficacy, the same-mode trip is flagged, and history is visible per product.
- Changeover matters: an incompatible switch on an unclean sprayer is refused unless an override is accepted; cleaning costs labour, water and disposal.
- Rinsate is a decision: the legal path is priced; the illegal path carries a seeded detection chance and a penalty when caught.
- Drift has neighbours: wind and buffer checks gate a spray, and a `crop_damage` complaint moves standing.
- Re-entry is a rule: field work is blocked until the interval passes, with a visible countdown.
- Safety has a price: missing PPE and certification raise the Night injury hazard; buying them lowers it.
- The treadmill has an outcome: a season of same-mode spraying ends with lower yield/quality and score, or the UI says it found no effect.
- Controls: field picker, product select grouped by mode, rate with stepper and L/ac unit, measured wind, radio rinsate choice - never product or mode ids.
- Preview lists each label check with pass/reason, expected efficacy after resistance, cost and changeover state; the receipt repeats them with the resistance tick.
- Accessibility: keyboard meter/history/preview, focus returns after a refusal, icon+word+colour status, 360 px stacked checks, axe-clean with preview open.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but incomplete or generic; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pressure against threshold with trend | partial | partial | no | `pest-plan.ts:147-190`; `pest-desk.tsx:140-153,443-446` ThresholdMeter; no trend line |
| Resistance history per mode/product | partial | partial | no | `pest-plan.ts:230-262,338-...`; `pest-desk.tsx:206-249,444-447` ResistanceSegments |
| Same-mode trip flagged on the row | no | no | no | No trip flag; `resistanceRisk` warns from two modes upward (`pest-plan.ts:261`) |
| Spray preview shows label checks + efficacy | partial | partial | no | `pest-triage-wizard.tsx:144-156,239-280` efficacy/resistance/window/wind lines; no per-check pass table |
| Expected efficacy after resistance shown | partial | no | no | `pest-triage-wizard.tsx:144-146` raw efficacy value; no "after resistance" figure |
| Unclean changeover blocked with clean/override | partial | partial | no | `suggestions.ts:325-333` sprayer-residue advisory; no pricing card in the spray flow |
| Rinsate legal vs illegal with detection chance | no | no | no | No rinsate choice surface found in the client |
| Wind and buffer checks gate the spray | partial | partial | no | Wind string in triage (`pest-triage-wizard.tsx:126-133`); no buffer reason table |
| Re-entry blocks with a countdown | partial | partial | no | Window/REI facts in triage (`:23,124,265-268`); no field-card countdown banner |
| Neighbour complaint with `crop_damage` kind | no | no | no | No complaint receipt in the pest surfaces; `neighbours-desk.tsx` is separate and not linked from the spray preview |
| PPE / certification hazard factor | no | no | no | No safety card in the spray flow; `language.ts` COPY only explains codes |
| Season outcome attributes yield/score | no | no | no | `season-recap.tsx:226-238` score components, no spray-pattern attribution |
| Picker over id for products/modes | partial | partial | no | `pest-desk.tsx:378-405` record ids in monospace; triage uses group labels (`pest-triage-wizard.tsx:429-431`) |
| In-dialog receipt with resistance tick | no | no | no | Generic receipt `action-dialog.tsx:984-1065`; no spray-specific resistance line |

## Gaps

- **No trip flag and no efficacy-after number.** `resistanceRisk` names repeated modes (`pest-plan.ts:321-332`), but nothing marks a mode row "trip - efficacy now 40% of label" or shows the next spray's reduced expectation.
- **No per-check label table.** `pest-triage-wizard.tsx:239-280` pushes flat lines for threshold, resistance, window and weather; the prompt's ordered checks (stage, rate, wind, buffer, pollinator) each with pass or a reason are not rendered. A "ProtectionLabelCatalogPanel" exists (`pest-desk.tsx:344`) but is a catalog, not a pass/fail gate on the confirm face.
- **Changeover is an advisory, not a decision.** `suggestions.ts:325-333` flags dirty sprayer residue and offers a clean action; there is no blocked switch with clean/override both priced in labour, water and disposal.
- **No rinsate choice.** No legal pad / drain radio with a stated detection chance exists in the client.
- **No neighbour complaint receipt.** Drift complaints are community authority; a `crop_damage` kind and standing delta are not shown in the spray outcome.
- **No safety economics.** PPE/certification status and the Night injury hazard are not projected into a Safety card with before/after factor.
- **No season attribution.** `season-recap.tsx:226-238` lists score components and gates but never compares treadmill with rotation or attributes yield/quality to the spray pattern.
- **Ids lead in the record list.** `pest-desk.tsx:378-405` shows monospace record ids and a Copy id button; the prompt wants products and modes by name with history beside them.
- **A disabled spray reason is available but not unified.** `action-dialog.tsx:368-371` shows `action.reason`, so a wind-blocked spray can explain itself there; the triage list does not surface that reason on the disabled row.

## Proposed UX

Reuse the Pest desk and guided triage wizard; add a sprayer card and a neighbours/safety strip, no new desk.

- **Pressure meter with threshold line** already rendered by `ThresholdMeter` (`pest-desk.tsx:445`); add the band name in text beneath the bar and a sparkline of recent pressure readings, labelled advisory.
- **Resistance history as a per-mode timeline:** each row mode name, spray count, efficacy after each spray and a `trip` flag (amber word + shape), with an "alternative modes" link. Feed it from `resistanceHistory`/`resistanceRisk` (`pest-plan.ts:230-262,338-...`).
- **Spray preview as a check table:** one row per label gate - stage, rate (L/ac, bounded by the label band), wind (measured), buffer, pollinator, PHI/REI - each `Pass` or a plain reason, followed by `Efficacy after resistance: 40% (estimate)`, `Volume: rate × acres`, `Cost` and `Changeover: clean / contaminated`, all above Confirm (`action-dialog.tsx:492-588` holds the preview stage).
- **Sprayer card:** last product as a labelled chip, cleanout state, and two priced buttons - `Clean (labour, water, disposal)` and `Override (contamination debit)`; an incompatible switch is refused with both prices visible.
- **Rinsate radio pair:** `Legal pad - $X` / `Drain - illegal, detection chance Y%, penalty $Z when caught`, with the chance stated before the choice and the outcome recorded on the receipt whether or not the roll triggered.
- **Re-entry banner** on the field card: "Field work blocked until Evening, day 12. 4 hours remain." with the reason, fed from the window facts already read at `pest-desk.tsx:288-291`.
- **Neighbours and safety strip:** standing, most recent complaint kind (`crop_damage`) and the spray that caused it; PPE/certification status and the injury hazard factor with before/after.
- **Outcome receipt** kept until dismissed: checks passed, efficacy after resistance, cost, re-entry until, resistance tick, and next steps `Spray a different mode` / `Done`.
- **Season summary:** compare treadmill against a rotation baseline for the same seed with measured yield, quality and score differences, or say plainly "no effect found".

Primary flow: meter → resistance history → triage preview → confirm → resistance tick on the receipt → next pass with a different mode → season comparison.

## Data and server needs

- Per-spray efficacy-after-resistance and a `trip` flag on the mode row; `resistanceRisk` already counts modes but the server must publish the factor.
- A label-gate result per check (stage, rate, wind, buffer, pollinator, PHI/REI) with pass/reason, so the preview is a table rather than an inferred list.
- Sprayer changeover state with clean costs and an override debit, plus a rinsate detection chance and posted penalty.
- A drift-complaint record with kind and standing delta linked to the causing spray; `neighbours-desk.tsx` currently does not join the spray flow.
- PPE/certification status and Night injury hazard factor with before/after prices.
- A season-outcome attribution (yield, quality, score) comparing pattern to baseline for the same seed.
- Redaction: product and mode names for pickers; no product id or mode number as the primary label (`pest-desk.tsx:378-405` prints ids today).

## Accessibility

- Keyboard path through the pressure meter (labelled graphic with its value as text), resistance rows and spray fields in order; Escape closes the triage wizard with a discard guard and returns focus to the Pest desk (`action-dialog.tsx:262-285` is the existing pattern).
- Status is icon + text + colour: safe, near threshold, over threshold, blocked; the threshold band is labelled in words beneath the bar.
- Rates, wind and buffers carry units; resistance is a percentage with its basis.
- Reduced motion: no spray plume; the pressure bar settles once. Decision surfaces stay at level 1 (`juice.ts:11-16`: Manual 1, AI 0-1, Guided 2 with 3 at milestones).
- At 360 px the resistance timeline stacks per mode (horizontal scroll only if explicitly labelled), and preview checks wrap one per line; 44 px on the clean/override buttons; axe-clean with preview open.

## Player mental model and learnability

- **Prerequisites:** pests damage crops, treatments exist, and labels have limits.
- **Likely misconception:** every bug is a pest and every spray is progress. Correction: the threshold line, beneficial labels and a falling efficacy-after-resistance figure say otherwise.
- **First success:** spray within the labels, watch pressure fall, then see efficacy drop when the same mode repeats.
- **Teaching order:** threshold → label checks → changeover → resistance → re-entry → drift/neighbours → PPE.
- **Safe practice:** Practice mode; scouting is free, treatment is previewed with cost and residue, and a rotation can be compared with the treadmill.

## Usability risks

- **Spraying below the threshold** - prevention: the meter shows the line and the pass cost; recovery: the preview states the expected gain honestly.
- **Resistance is ignored** - prevention: per-mode history and a worded trip flag; recovery: the card names an alternative mode (`pest-plan.ts:261`).
- **A beneficial is mistaken for a pest** - prevention: distinct labels and icons on beneficial records; recovery: scout records keep them separate.
- **The illegal rinsate is assumed safe when undetected** - prevention: state the detection chance before the choice; recovery: the receipt says whether the roll triggered.
- **A resistance trip looks like a normal number** - prevention: word + amber shape on the mode row and the lower efficacy in the next preview; recovery: an alternative mode is named.
- **Unpublished efficacy reads as 100%** - prevention: "unavailable - not estimated" and no promised gain (`coverage-receipt.tsx:126-128` is the honesty pattern); recovery: the outcome fills it after the spray.
- **A blocked spray is disabled with no reason** - prevention: `action.reason` in `action-dialog.tsx:368-371` plus a reason on the triage row; recovery: the next valid window is offered.

## Emotional experience and pacing

- **Before:** alertness, a field walker's attention.
- **During:** suspense as pressure meets a threshold and the pull of the familiar product; the preview prices and judges the pass.
- **After:** satisfaction when a rotated treatment works; a creeping caution as resistance grows.
- **Peak and ending:** the peak is a saved crop with a resistance-aware choice; the ending is a season summary that compares treadmill with rotation. Remove invincibility - no spray should feel free forever.

## Juice and feedback moments

- **Threshold band moves** (level 1): the meter steps with the band name in text; reduced motion: static band; sound: none.
- **Treatment applied** (level 2): pressure falls to the settled value and cost posts; reduced motion: final values; sound: soft spray bed, opt-in.
- **Resistance trip** (level 3, earned finding): an amber card names the mode, efficacy left and the alternative; reduced motion: static card; sound: one low note, opt-in.
- **Drift complaint** (level 2): the neighbours card shows the kind and standing change; reduced motion: static card; sound: none.

## Open questions

- How do we teach the threshold idea without it feeling like a hidden number?
- Should resistance history be per product, per mode, or both - and which one does a student actually read?
- Is the treadmill best taught as a whole season or as a single field's arc with a visible efficacy decay?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each label reason from the closed taxonomy blocks a spray with a distinct readable code (`language.ts:7-...`).
- [ ] An unclean changeover is blocked, with clean and override both priced.
- [ ] The illegal rinsate states its detection chance before the choice.
- [ ] The resistance factor after each spray is visible and the trip is flagged.
- [ ] Re-entry blocks field work with a countdown.
- [ ] A drift complaint records its kind and moves neighbour standing.
- [ ] Missing PPE and certification change the injury hazard, and buying them changes it back.
- [ ] The season outcome attributes yield/quality/score to the spray pattern, or says it found no effect.
- [ ] No product id, mode number or tool name leads on the Pest desk; products and modes read by name with history beside them.
- [ ] Rate is bounded by the label band with its unit, and unpublished efficacy is "unavailable", never 100%.
- [ ] The triage wizard is keyboard-complete, 360 px overflow-free and axe-clean with the preview open.

## Core dependencies (out of scope)

- Resistance trajectory, label checks, re-entry timing and buffer checks are engine application authority; the UI displays them (`pest-plan.ts:147-190,230-262`).
- Sprayer hygiene, rinsate legality and contamination debit are engine authority; the UI shows the costs.
- Drift complaints and neighbour standing are community authority; the UI shows the record.
- Injury hazard and PPE effects are safety authority; the UI shows the factor.
- Per-spray efficacy, a trip flag and the season attribution are server projections that do not exist in the client today; without them the treadmill's consequence cannot be shown.
