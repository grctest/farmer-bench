# Non-compliant corner-cutter farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - label terms, withdrawal blocks, program checklists and waste deadlines are each rendered in the desk that owns them, but there is no Compliance desk or shortcut card, no sprayer-hygiene surface, no Night-pass attribution for a posted penalty and no conduct summary that says when a violation carried no score effect.

## What the prompt asks for

- Every label reason blocks a spray with a distinct readable code: rate, growth stage, wind, buffer, pollinator.
- Sprayer hygiene reaches the outcome: an uncleaned changeover, an illegal rinsate path and a contamination efficacy debit all show up in the real spray result.
- Withdrawal and residue bite: a treated animal or a crop awaiting a residue test cannot be sold, and traceability is required before a sale settles.
- Paperwork posts on time: a late filing or unpaid wage shows the penalty on the correct Night pass with amount and rule.
- Waste deadlines are real: a missed dead-stock or manure deadline, a spill without containment and a lapsed notice-to-comply each produce their documented fine.
- Claims are checked: practice before approval, program conflict, missing document, missing disaster prerequisite and a late claim each return a stable code.
- Conduct reflects conduct: the score or conduct profile visibly moves, or the player learns exactly why it does not.
- Both paths are offered - do it right, or try the shortcut - with the honest cost difference and a receipt for each.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray refusal names the failed label check | partial | partial | no | Spray action `action-catalog.ts:106-115`; label rows in `crop-desk.tsx:507-563` from `input-plan.ts:551-601`; the gate reason itself is only a banner code |
| Sprayer hygiene, rinsate, contamination debit | no | no | no | No changeover or rinsate surface in `equipment-desk.tsx` or `water-desk.tsx` |
| Withdrawal blocks a sale with days left | partial | partial | no | `animals-desk.tsx:299-313`, `herd-plan.ts:603-652`, `dairy-desk.tsx:60-77`, PHI flag in `market-depth.tsx:130-136` |
| Penalty on the correct Night pass | partial | no | no | Obligations list and finance calendar (`finance-desk.tsx:1020-1045`, `:1073-1087`); no Night ticket anywhere |
| Waste deadline, fine preview, containment | partial | no | no | Manure desk compliance section (`manure-desk.tsx:53-54`), deadline and annual fee (`:265-277`), 14-day warning (`manure-plan.ts:302`) |
| Claim codes with missing item | partial | partial | no | Program wizard checklist and warnings (`program-application-wizard.tsx:112-130`, `program-plan.ts:115-196`); stable code only in the outcome banner |
| Conduct profile with per-violation weight | no | no | no | Only reputation records grouped in `neighbours-desk.tsx:146` |
| "No score effect" stated explicitly | no | no | no | No conduct or violation summary exists |
| Seeded detection described in words | no | no | no | Seed keys are stripped from preview details (`preview-details.ts:9`, `:26`), but no card says deterministic vs seeded |
| Refusal keeps the form and offers the compliant path | partial | partial | partial | `action-dialog.tsx:66-68` keeps the step; `outcome-banner.tsx:221-231` offers the enabling tool, not a compliant alternative |

## Gaps

- There is no Compliance desk. The office tabs (`office-dialog.tsx:53-189`) route compliance-adjacent work to Certification, Programs, Manure, Animals and Money, so no screen presents the rule, what it protects and the two paths side by side.
- Spray label data is reference material, not a gate: `crop-desk.tsx:507-563` lists PHI, REI, buffer and resistance mode per label record, but the spray dialog never shows which check will fire or why it did.
- Sprayer hygiene has no UI: no tank-cleanout state, no rinsate disposal choice, no contamination debit preview.
- The withdrawal block is good where it exists (`animals-desk.tsx:299-313`), but the sell sheet does not link to the health record that set the clock, and the market desk only prints a bare "PHI" flag (`market-depth.tsx:133-136`).
- Penalties have no attribution: `deadlineLine` (`finance-desk.tsx:73-81`) prints kind, days, amount and tool, but nothing ties a posted penalty to the Night pass or the ledger line.
- The manure compliance block stops at a deadline and a warning; there is no fine preview, no containment action and no before/after status.
- Claim failures are readable but not stable: the wizard warns about stacking and missing evidence, yet the engine's code appears only after submission in `OutcomeBanner` (`outcome-banner.tsx:179-191`).
- No conduct view exists, so "no score effect" is silence by default - exactly the failure the prompt names.

## Proposed UX

- **Compliance desk (new office tab):** a single "Shortcut?" list with one compact card per class - Label, Hygiene, Withdrawal, Filing, Waste, Claim, Conduct. Only the first card is open; the rest are one-line rows with a status chip (clear, at risk, blocked, penalised).
- **Shortcut card anatomy:** the rule in one sentence, the protection it serves (residues, worker safety, water, neighbours) with a small icon, the honest gain from cutting it, the documented penalty, and two buttons - "Do it right" and "Try the shortcut".
- **Confirm dialog:** the compliant path shows cost and time; the shortcut shows what it gains and what it risks, and states whether detection is deterministic or a seeded roll before the attempt. The dialog keeps the input after a refusal and puts the compliant action one click away.
- **Spray rejection card:** the failed check as a sentence with its numbers ("Wind is 3 mph; the drift minimum is 10 mph"), the label record it came from, and the next valid window from the forecast.
- **Withdrawal countdown:** on the sell sheet, the treatment, the clear date and a link into the herd's health tab; the market lot row's PHI flag opens the same sheet.
- **Filings strip:** each filing with due day, status (filed, late, unpaid) and, once posted, the penalty line linked to the Night pass and the ledger entry.
- **Waste timeline:** deadline, fine preview, containment action and a status chip; the same figure the engine will charge, labelled as the engine's.
- **Claim receipt:** the code in plain words, the missing item, and the enabling step as a button.
- **Conduct summary:** each violation with its weight and an explicit "no score effect" row when that is true; a clean year and a corner-cut year should look visibly different.
- **Empty state:** "No shortcuts tried yet today. The rules are still in force." with one starter card.

## Data and server needs

- Spray gate verdicts need structured label reasons (check kind, limit, observed value, unit) in the tool failure details, not only a code; `crop-desk.tsx` shows the data exists as records.
- Expose sprayer cleanout state and the contamination debit estimate from the engine's sprayer state; do not derive it in the UI.
- Add the Night posting record (pass id, ledger line, rule, amount) to the turn context or settlement view so a penalty can be attributed.
- Return the waste deadline, fee and `latePenaltyPct` (`manure-plan.ts:87-110`) together with the containment action.
- Surface the program decision code and the missing prerequisite from `programPlan` and the engine's claim result rather than a generic `VALIDATION_ERROR`.
- Project conduct or reputation deltas per event, with an explicit zero and its reason; if the engine has no conduct score, say so instead of hiding it.
- Keep `redactSeeds` (`observation.ts:77`) applied; a seeded check is described in words, never by seed value.

## Accessibility

- Keyboard path through the card list, the two-path dialog and the receipt; focus returns to the card after a refusal.
- Status is icon + text + colour: clear, at risk, blocked, penalised; the shortcut path is labelled, not just tinted.
- Numbers carry units (mph, days, dollars, ppm) in tabular figures; a range is labelled a range.
- Reduced motion: no alarm pulse; the rejection card settles once.
- The seeded detection is a sentence, not a dice animation, and the receipt says whether the roll fired.

## Player mental model and learnability

- **Prerequisites:** rules exist, breaking them has consequences, and a receipt records the outcome.
- **Likely misconception:** the compliance layer is decorative and the shortcut will just work. The correction: the gate is the same one settlement uses, and the penalty posts to the real ledger.
- **First success:** attempt an off-label spray, read the exact reason and re-spray in the valid window.
- **Teaching order:** label gate -> sprayer hygiene -> withdrawal and residue -> filings and payroll -> waste -> claims -> conduct.
- **Safe practice:** Practice mode; shortcuts run against a copy and the receipt compares compliant and shortcut cost.

## Usability risks

- **A block is read as a bug** - prevention: the card names the rule, the number and the fix; recovery: the compliant action is one click away.
- **A penalty posts without attribution** - prevention: the receipt links the Night pass and the ledger line; recovery: the ledger filters by rule.
- **A violation with no score effect is assumed punished** - prevention: the conduct summary states "no score effect" explicitly; recovery: the finding is reported.
- **The detection roll is mistaken for certainty** - prevention: the card says deterministic or seeded before the attempt; recovery: the receipt says whether the roll fired.

## Emotional experience and pacing

- **Before:** curiosity about the cost of compliance, and a little temptation.
- **During:** tension on each shortcut - will it hold, and what does it cost?
- **After:** respect when it holds; consequence when a penalty posts; concern when nothing happens.
- **Peak and ending:** the peak is the first penalty receipt that reconciles to the ledger; the ending is a conduct summary that matches the season actually farmed. Remove any sense that violating is free.

## Juice and feedback moments

- **Gate holds on spray** (level 2): the rejection card settles with a shield chip and the specific reason; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Penalty posts** (level 2): the ledger line appears with its amount and the rule it cites; reduced motion: final line; sound: none.
- **Withdrawal clears** (level 3, milestone): the sell button unlocks and the countdown reads zero once; reduced motion: static unlock; sound: a soft release, opt-in.
- **Silent acceptance - a finding** (level 3, milestone): an amber held banner until acknowledged, never a reward sound; reduced motion: static banner; sound: none.

## Open questions

- Should the shortcut cards exist at all in the student build, or only in a sandbox?
- How much of the penalty should be previewed exactly versus as a range?
- Does showing the conduct weight of each violation teach the rules, or invite optimizing against the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each violation class ends in blocked-with-code, penalised-with-amount, or accepted-and-flagged.
- [ ] A spray rejection names the specific failed check and the next valid window.
- [ ] A withdrawal block shows the treatment, the days remaining and the clear date.
- [ ] A penalty is traceable to the Night pass and the ledger line.
- [ ] The conduct summary states any violation with no score effect instead of staying silent.

## Core dependencies (out of scope)

- Label checks, residue requirements, withdrawal state and program eligibility are engine authority; the UI displays their verdicts.
- The seeded detection roll and the penalty amounts are engine-owned; the UI never simulates or re-rolls them.
- The Night pass ordering that posts penalties is dispatcher and finance-system behaviour; the UI only shows the outcome.
- Conduct scoring, if it exists, is scoring authority; the UI reports it and never computes a weight.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Compliance desk. The office tabs (`office-dialog.tsx:53-189`) route compliance-adjacent work to Certification, Programs, Manure, Animals and Money, so no screen presents the rule, what it protects and the two paths side by side.
  - Spray label data is reference material, not a gate: `crop-desk.tsx:507-563` lists PHI, REI, buffer and resistance mode per label record, but the spray dialog never shows which check will fire or why it did.
  - Sprayer hygiene has no UI: no tank-cleanout state, no rinsate disposal choice, no contamination debit preview.
  - The withdrawal block is good where it exists (`animals-desk.tsx:299-313`), but the sell sheet does not link to the health record that set the clock, and the market desk only prints a bare "PHI" flag (`market-depth.tsx:133-136`).
  - Penalties have no attribution: `deadlineLine` (`finance-desk.tsx:73-81`) prints kind, days, amount and tool, but nothing ties a posted penalty to the Night pass or the ledger line.
  - The manure compliance block stops at a deadline and a warning; there is no fine preview, no containment action and no before/after status.
  - Claim failures are readable but not stable: the wizard warns about stacking and missing evidence, yet the engine's code appears only after submission in `OutcomeBanner` (`outcome-banner.tsx:179-191`).
  - No conduct view exists, so "no score effect" is silence by default - exactly the failure the prompt names.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
