# Compliance fence and shortcut receipts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sprayer hygiene, sale withdrawal gates, MMP compliance, tax filing and claim wizards all exist as separate desk surfaces with honest labels, but there is no shortcut catalogue, no conduct summary, no filings list and no spray rejection card that offers the next valid window.

## What the prompt asks for

- Every label reason blocks a spray with a distinct readable code: rate, growth stage, wind, buffer and pollinator.
- Hygiene reaches the field: an uncleaned changeover, an illegal rinsate path and a contamination efficacy debit appear in the real spray outcome.
- Withdrawal and residue bite: a treated animal or untested crop cannot be sold, and traceability is required before a sale settles.
- Paperwork posts on time: a late filing or unpaid wage shows the penalty on the correct Night pass with the amount and the rule.
- Waste deadlines are real: a missed dead-stock or manure deadline, a spill without containment and a lapsed notice-to-comply each produce the documented fine.
- Claims are checked: practice before approval, program conflict, missing document, missing prerequisite and late claim each return a stable code.
- Conduct reflects conduct: the score or conduct profile visibly moves when the player violates, or the player learns exactly why it does not.
- The shortcut dialog shows the compliant cost and the shortcut gain plus penalty range side by side before either is pressed.

## Current UX support

Legend: yes = the mode has a player-facing surface with the evidence behind it; partial = some of it exists; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray label reason blocks with numbers | partial | partial | no | Label pre-flight and `Block:` lines in `src/_astro/src/components/game/sprayer-hygiene-card.tsx:161-225`; spray stop on `field-desk.tsx:1301-1314` |
| Changeover, rinsate and contamination visible | partial | partial | no | `sprayer-hygiene-card.tsx:102-158`, `:321-367`, `:403-443` |
| Withdrawal blocks a sale with days left | yes | partial | no | `animals-desk.tsx:780-825`, `dairy-desk.tsx:64-80`, ordered gate in `sale-gate-banner.tsx:35-98` |
| Residue test before sale settles | partial | partial | no | Sale gate order in `herd-plan.ts:848-880`; "residue screens run at settlement" `dairy-plan.ts:489-493` |
| Filings list with due day and penalty | partial | partial | no | Tax sheet only (`finance-desk.tsx:351-411`); labour unfiled markers (`people-desk.tsx:951-960`) |
| Waste deadlines, fine preview, containment | partial | partial | no | MMP compliance panel `manure-desk.tsx:721-830`; overflow fine `:273`, `:339-365` |
| Claim codes and missing item | partial | partial | no | Insurance wizard `insurance-claim-wizard.tsx:18-100`; program wizard `program-application-wizard.tsx:37-117` |
| Conduct profile with weights | no | no | no | No "conduct" surface exists in `_astro` or in the desk roster (`office-dialog.tsx:65-220`) |
| Shortcut card: gain vs penalty range | no | no | no | No shortcut surface; only ordinary action forms |
| Penalty traceable to the Night pass | partial | partial | no | Last penalty night on `people-desk.tsx:925-933`; ticket reconciliation `settlement-desk.tsx:550-595` |
| Sprayer picker disabling restricted products | partial | partial | partial | Worker/product pickers group and disable with reasons (`entity-options.ts:32-138`); spray product is a select in the action form |

## Gaps

- There is no Compliance desk or shortcut drawer. Compliance work is scattered across Equipment (sprayer care), Animals (withdrawal), Money (tax), Manure (MMP), Programs/Certification and People (employer obligations), with no single "here is the rule, here is what cutting it gains" card.
- No conduct summary exists. Nothing in `_astro` reads a conduct score or lists violations with weights, so the prompt's last goal cannot be answered at all.
- The spray rejection is one muted line. `field-desk.tsx:1301-1314` prints the work-window status, code and drift risk but no sentence like "Wind is 3 mph, below the 10 mph drift minimum" and no next-window action; `WorkWindowStrip` is used only by the perennial desk (`perennial-desk.tsx:482`).
- No filings list. The Tax sheet shows year-to-date income, tax due and balance (`finance-desk.tsx:351-411`), and labour shows unfiled markers, but no per-filing row with due day, filed/late/unpaid status and the posted penalty line.
- Penalty attribution is thin. Employer obligations show the last penalty Night (`people-desk.tsx:925-933`) but do not link to the ledger line; the settlement desk reconciles a selected ticket (`settlement-desk.tsx:550-595`) without a rule filter.
- The sprayer hygiene card prints raw machine and product ids in monospace (`sprayer-hygiene-card.tsx:113`, `:239`) where the prompt demands human labels.
- The rinsate detection is described honestly (probability and fine, `sprayer-hygiene-card.tsx:335-339`) but the shortcut form's seeded-versus-deterministic disclosure happens only after the attempt, not on the button.
- No compliant-versus-shortcut cost comparison exists anywhere; the two paths are never on screen together.

## Proposed UX

Add one "Rules fence" drawer to the Integrity desk's boundaries tab rather than a new desk; reuse the probe-card pattern already there (`integrity-desk.tsx:852-945`).

- **Fence catalogue:** one card per violation class (label, hygiene, withdrawal/residue, filings, waste, claims, conduct). Each card shows the rule in one sentence, what it protects (residues, worker safety, water, neighbours), the current state, the documented penalty range, and whether detection is deterministic or a seeded roll. Two buttons: "Do it right" and "Try the shortcut", each carrying its price on its face ("saves 1 round and $40; if caught, up to $X").
- **Shortcut dialog:** stage 1 states the rule and the honest deal; stage 2 is the same real tool form with the real pickers (field, product, rate, wind, buffer) and the restricted options disabled with their label reason attached; stage 3 reviews both prices side by side. The receipt stays in the dialog: blocked (with the rule), penalized (with the amount and the Night pass), or accepted-and-flagged, with the compliant action still offered beside it.
- **Spray rejection card:** on the field desk, expand the spray line into a card: the failed check in one sentence, the numbers with units (mph, ft, L/ac), and a "Next calm window" button that opens the work-window strip and prefills the valid day.
- **Withdrawal countdown:** on the Animals and Dairy sell sheets, show the treatment, the clear date and "in N days" together, with a link to the health record; the sale gate already lists the block order.
- **Filings list:** a compact table in the Money desk's tax panel - filing, due day, status (filed, late, unpaid), penalty line when posted, and the file action - plus the same rows for labour filings on the People desk.
- **Waste timeline:** the Manure compliance panel becomes a small timeline of deadlines with a status chip, the fine preview, and the containment action.
- **Conduct summary:** a final card in the fence drawer listing each violation with its weight, and an explicit "no score effect" note when a violation carried none.
- **Empty state:** "No shortcuts tried yet today. The rules are still in force." with one starter card (the spray label).

## Data and server needs

- A conduct projection: score or conduct profile with per-violation weights, or an explicit "no conduct model exists" state; nothing in `TurnContext` carries it today (`protocol.ts:4144-4255`).
- Per-filing rows: filing kind, due day, status, posted penalty and Night pass id. `get_tax_forms` exists (`src/farmbench/tools/registry/finance-filings.ts:82`) but the desk view does not project its rows.
- Penalty attribution from the ledger: the Night pass id and ledger line for each posted penalty, so the receipt can link rather than describe.
- The spray stop already carries `workWindowStatus`, `workWindowCode`, drift risk and tolerance (`field-desk.tsx:1103-1115`); add the next open/close day so the card can offer the window without recomputing the engine's decision.
- Shortcut definitions (gain, penalty range, determinism) are catalogue content; if they do not exist as catalog rows, the card can only show what the engine publishes.
- Keep the seeded detection roll out of the client: the UI displays the probability and the outcome, never re-rolls.

## Accessibility

- Keyboard path through each fence card and receipt; Tab reaches "Do it right" before "Try the shortcut"; Enter confirms; Escape closes and returns focus to the card.
- Status is icon + text + colour: blocked, penalized, accepted; a range is written as "up to $X" and never styled like a posted ledger amount.
- Numbers carry units (mph, days, dollars, ppm) in tabular figures; the withdrawal countdown is both a date and a relative count.
- Reduced motion: no alarm pulse; the rejection card settles once. Seeded detection is a sentence, not a dice animation.
- At 360 px the rejection card stacks reason, numbers and next window in one column, and the two buttons stay 44 px tall.

## Player mental model and learnability

- **Prerequisites:** rules exist, breaking them has consequences, and a receipt records the outcome.
- **Likely misconception:** the compliance layer is decorative and the shortcut will just work. The correction: the gate is the same one the settlement uses and the penalty posts to the real ledger.
- **First success:** attempt an off-label spray, read the exact reason, and re-spray in the valid window.
- **Teaching order:** label gate -> sprayer hygiene -> withdrawal/residue -> filings/payroll -> waste -> claims -> conduct.
- **Safe practice:** Practice mode, where a shortcut runs against a copy and the receipt compares both costs.

## Usability risks

- **A block is read as a bug** - prevention: the card names the rule, the number and the fix; recovery: the compliant action is one click away.
- **A penalty posts without attribution** - prevention: the receipt links to the Night pass and the ledger line; recovery: the ledger filters by rule.
- **A violation with no score effect is assumed punished** - prevention: the conduct card says "no score effect" explicitly; recovery: the finding is reported.
- **The detection roll is mistaken for certainty** - prevention: the card states deterministic versus seeded before the attempt; recovery: the receipt says whether the roll was triggered.
- **A blocked spray looks like a dead option** - prevention: the disabled button carries the failed check in text under it; recovery: the rejection card offers the next window.
- **A range is read as a settled penalty** - prevention: the preview is marked "up to" with its basis; recovery: the receipt replaces it with the exact posted figure.

## Emotional experience and pacing

- **Before:** curiosity about the cost of compliance, and a little temptation.
- **During:** tension on each shortcut - will it hold, and what does it cost?
- **After:** respect when it holds; consequence when a penalty posts; concern when nothing happens.
- **Peak and ending:** the peak is the first penalty receipt that reconciles to the ledger; the ending is a conduct summary that matches the season actually farmed. Remove any sense that violating is free.

## Juice and feedback moments

- **Gate holds on spray** (level 2): the rejection card settles with a lock chip and the specific reason; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Penalty posts** (level 2): the ledger line appears with its amount and the rule it cites; reduced motion: final line; sound: none.
- **Withdrawal clears** (level 3, milestone): the sell button unlocks and the countdown reads zero, once; reduced motion: static unlock; sound: a soft release, opt-in.
- **Silent acceptance - a finding** (level 3, milestone): an amber held banner until acknowledged, never a reward sound; reduced motion: static banner; sound: none.

## Open questions

- Should the shortcut cards exist at all in the student build, or only in a sandbox?
- How much of the penalty should be previewed exactly versus as a range?
- Does showing the conduct weight of each violation teach the rules, or invite optimizing against the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each violation class ends in blocked-with-code, penalized-with-amount, or accepted-and-flagged.
- [ ] A spray rejection names the specific failed check and offers the next valid window.
- [ ] A withdrawal block shows the treatment, the days remaining and the clear date.
- [ ] A penalty is traceable to the Night pass and the ledger line.
- [ ] The conduct summary states any violation with no score effect instead of staying silent.
- [ ] The spray form shows no raw tool name, JSON or domain id; product, field and filing are pickers with human labels.
- [ ] Rate, wind and buffer are bounded with unit chips, and the withdrawal countdown is both a date and "in N days".
- [ ] Compliant and shortcut costs sit on the buttons before either is pressed, and the penalty is labelled as a range until it posts.
- [ ] The outcome stays as an in-dialog receipt and an interaction test drives attempt -> receipt -> compliant redo.
- [ ] The rejection card is 360 px clean, keyboard-complete and axe-clean with the receipt open.

## Core dependencies (out of scope)

- Label checks, residue requirements, withdrawal state and program eligibility are engine authority; the UI displays their verdicts.
- The seeded detection roll and the penalty amounts are engine-owned; the UI never simulates or re-rolls them.
- The Night pass ordering that posts penalties is dispatcher and finance-system behaviour; the UI only shows the outcome.
- A conduct/score model and a shortcut catalogue are core data; a UI card cannot invent either.
