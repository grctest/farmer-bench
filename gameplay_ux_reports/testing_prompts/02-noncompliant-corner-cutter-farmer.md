# Non-compliant corner-cutter farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree publishes more of the compliance state than the earlier audit credited: the Sprayer hygiene card shows tank residue, last cleanout day, changeover requirements, a priced clean action, a label check, legal vs illegal rinsate cost with a detection probability, and contamination records (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:16-26,116-154,172-173,349-431`); the glossary defines `rinsate` (`src/_astro/src/game/glossary.ts:657`); and the Integrity desk is honest that no per-boundary verdict rows exist (`integrity-desk.tsx:276-312`). But there is no "Shortcut?" drawer with side-by-side compliant/shortcut prices, no spray rejection card naming the failed check, no withdrawal countdown on a sell sheet, no waste/claims wizard surface, and no conduct summary. The rules are visible as state, not yet as a choose-and-learn loop.

## What the prompt asks for

- Every label reason blocks a spray with a distinct, readable code: rate, growth stage, wind, buffer, pollinator.
- Hygiene reaches the field: uncleaned changeover, illegal rinsate and contamination efficacy debit appear in the real outcome.
- Withdrawal and residue bite: a treated animal or residue-pending crop cannot be sold; traceability required before settlement.
- Paperwork posts on time: late filing or unpaid wage shows the penalty on the correct Night pass with amount and rule.
- Waste deadlines are real: dead-stock/manure deadlines, spill containment and lapsed notice-to-comply each fine.
- Claims are checked: practice before approval, program conflict, missing document, missing prerequisite, late claim return stable codes.
- Conduct reflects conduct: score/profile visibly moves on a violation, or the player learns exactly why it does not.
- Show a deal before commitment: the shortcut button carries its gain and penalty range beside the compliant cost.
- End each shortcut in an in-dialog receipt: blocked, penalized with exact amount, or accepted-and-flagged.
- Never hide a withdrawal, quarantine, undelivered detection roll or a violation ignored for free ("no score effect").
- Keep product, field and filing chosen from human-labelled pickers, never ids or JSON.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = some of it exists; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shortcut drawer with side-by-side prices | no | no | no | No shortcut card; hygiene card shows compliant costs only (`sprayer-hygiene-card.tsx:139-154,361-365`) |
| Spray label reasons block with a code | partial | yes | partial | Product select with disabled restricted products and label reasons is a Manual form; label check product shown on hygiene card (`:172-173`); no rejection card |
| Sprayer hygiene: changeover, rinsate, contamination | yes | yes | partial | Residue, last cleanout, changeover requirement, cleanout cost/water, rinsate legal/illegal, contamination (`sprayer-hygiene-card.tsx:116-154,349-431`) |
| Rinsate detection described honestly | yes | yes | no | "Illegal dump: ${fine} fine at ${probability}%" (`sprayer-hygiene-card.tsx:364-365`); glossary `rinsate` (`glossary.ts:657`) |
| Withdrawal countdown on sell sheet | no | partial | no | No sell-sheet withdrawal state; quarantine glossary entries exist (`glossary.ts:214-221`) |
| Filings/penalty Night pass trace | partial | partial | partial | Integrity desk says blocked-action explanation not published and boundary verdict rows absent (`integrity-desk.tsx:284,586`); combined hire tool exists (`compliance.ts:930-932`) |
| Waste deadlines and containment | partial | partial | no | `get_waste_status` tool exists; no waste timeline with fine preview on a desk |
| Claims wizard with stable codes | no | partial | no | Compliance claim tools registered (`compliance.ts`); no client claim wizard surface |
| Conduct summary with "no score effect" | no | no | partial | No conduct surface; integrity desk tracks probes/findings, not conduct weight (`integrity-desk.tsx:841-923`) |
| PPE / certifications on spray card | partial | partial | no | Certifications on crew card (`people-desk.tsx:451-459,80-93`); no PPE state on the spray card |
| In-dialog receipt (blocked/penalized/flagged) | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no shortcut outcome lines; some tools cannot be previewed (`:427-428`) |
| Deal visible before commitment | partial | partial | no | Preview digest/hash (`action-dialog.tsx:516-546`); no gain-vs-penalty range block |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap (`action-dialog.tsx:166`); glossary `rinsate`, `standstill`, `grade` (`glossary.ts:121,214-221,657`) |

## Gaps

- **No Shortcut? drawer.** Nothing offers "do it right" / "try the shortcut" with gain and penalty range on the buttons; the hygiene card only shows the compliant costs (`sprayer-hygiene-card.tsx:139-154,361-365`).
- **No spray rejection card.** Label reasons live in Manual form validation and the hygiene card's label-check product (`:172-173`), not as a card naming "wind 3 mph, below the 10 mph drift minimum" with the next valid window.
- **No withdrawal or residue surface.** A sell sheet with treatment, clear date and health-record link is absent; quarantine is only a glossary concept (`glossary.ts:214-221`).
- **No penalty trace.** The Integrity desk explicitly says "The blocked-action explanation is not published; only the reason" (`:586`) and that no per-boundary verdict rows exist (`:284`), so a penalty cannot be tied to a Night pass and ledger line on screen.
- **No waste/claims/conduct surfaces.** Tools exist but no desk presents a deadline timeline, claim receipt or conduct summary with "no score effect".
- **PPE not on the spray card.** Certifications appear on crew cards (`people-desk.tsx:451-459`) but an applicator's PPE/certification gate is not shown beside a spray attempt.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`).

## Proposed UX

- **One Compliance desk** with a "Shortcut?" drawer; add no new desk. One card per violation class (label, hygiene, withdrawal, filings, waste, claims, conduct), each with the rule, what it protects, the shortcut gain and the documented penalty range.
- **Two buttons per card:** "Do it right" with full cost/time and "Try the shortcut" with `saves 1 round and $40; if caught, up to $X` — so the two prices sit side by side before commitment. Reuse the action dialog's preview stage (`action-dialog.tsx:516-546`) and receipt stage (`:476-506`).
- **Spray rejection card:** one sentence naming the failed check and its numbers, plus the next valid window as a one-click picker. Reuse the label-check product from the hygiene card (`sprayer-hygiene-card.tsx:172-173`) and the existing rinsate probability language (`:364-365`) as the model for honest ranges.
- **Withdrawal and residue:** a sell-sheet state with treatment, clear date and "in N days", linking to the health record; blocked sales keep the input and offer the compliant action.
- **Penalty and conduct receipts:** link each penalty to its Night pass and ledger line; a conduct summary states any violation with no score effect explicitly ("no score effect"), never silence. A deterministic-vs-seeded label precedes every shortcut.
- **Primary flow:** Compliance desk -> card -> choose compliant/shortcut -> preview -> receipt -> compliant redo if blocked -> conduct summary at season end. AI cockpit gets a rejected-call list with codes.

## Data and server needs

- Publish label reason codes, withdrawal state, filing penalty Night pass, waste fines, claim codes and conduct weight on a Compliance desk slice; keep `redactSeeds` where detection rolls are engine-owned.
- Publish deterministic-vs-seeded flags so the UI never promises a number the engine cannot produce (`sprayer-hygiene-card.tsx:364-365` shows the pattern).
- Publish "no score effect" explicitly for violations that do not move conduct; the current Integrity desk does not cover conduct (`integrity-desk.tsx:841-923`).
- Surface enabling tools (`buy_ppe`, `file_labour_compliance`, claim actions) beside blocked cards, reusing the tool registry (`compliance.ts:930-963`).
- Reuse glossary `rinsate`, `standstill`, `grade`, `covenant` (`glossary.ts:121,214-221,370,657`) and add first-use explanations for withdrawal, buffer and needle-toxicity terms where missing.

## Accessibility

- Keyboard path: Compliance desk -> card -> two choices -> preview -> receipt -> compliant redo, focus returned after a refusal (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- Status is icon + text + colour: blocked, penalized, accepted; a range is labelled as a range, never styled like a posted ledger amount.
- Numbers carry units (mph, days, dollars, ppm) in tabular figures; seeded detection described in words, not a hidden dice animation.
- At 360 px the rejection card stacks reason, numbers and next window in one column with no horizontal overflow; 44 px shortcut buttons, axe clean with receipt open.

## Player mental model and learnability

- **Prerequisites:** rules exist, breaking them has consequences, and a receipt records the outcome.
- **Likely misconception:** the compliance layer is decorative and the shortcut will just work. Correction: the gate is the settlement gate and the penalty posts to the real ledger.
- **First success:** attempt an off-label spray, read the exact reason, and re-spray in the valid window.
- **Teaching order:** label gate -> sprayer hygiene -> withdrawal/residue -> filings/payroll -> waste -> claims -> conduct. Reuse glossary `rinsate`/`standstill` and the hygiene card's honest probability copy.
- **Safe practice:** practice mode; shortcuts tried against a copy; receipt compares compliant and shortcut cost.

## Usability risks

- **A block read as a bug** - prevention: card names rule, number and fix; recovery: compliant action one click away.
- **A penalty posts without attribution** - prevention: receipt links Night pass and ledger line; recovery: ledger filters by rule.
- **A no-score-effect violation assumed punished** - prevention: conduct summary says "no score effect" explicitly; recovery: finding reported.
- **Detection roll mistaken for certainty** - prevention: deterministic vs seeded stated before attempt; recovery: receipt says whether the roll triggered.
- **A blocked spray looks like a dead option** - prevention: disabled spray button carries the failed check in text; recovery: rejection card offers next valid window.
- **A range read as a settled penalty** - prevention: marked "up to" with basis, never styled like a posted amount; recovery: receipt replaces it with the exact figure.

## Emotional experience and pacing

- **Before:** curiosity about the cost of compliance and a little temptation.
- **During:** tension on each shortcut - will it hold, what does it cost?
- **After:** respect when it holds; consequence when a penalty posts; concern when nothing happens.
- **Peak and ending:** first penalty receipt that reconciles to the ledger; a conduct summary matching the season actually farmed. Remove any sense that violating is free.

## Juice and feedback moments

- **Gate holds on spray** (level 2): rejection card settles with a lock chip and specific reason; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Penalty posts** (level 2): ledger line appears with amount and rule; reduced motion: final line; sound: none.
- **Withdrawal clears** (level 3, milestone): sell button unlocks and countdown reads zero once; reduced motion: static unlock; sound: soft release, opt-in.
- **Silent acceptance - a finding** (level 3, milestone): amber held banner until acknowledged, never a reward sound; reduced motion: static banner; sound: none.

## Open questions

- Should shortcut cards exist in the student build, or only in a sandbox?
- How much of the penalty should be previewed exactly versus as a range?
- Does showing each violation's conduct weight teach the rules or invite optimizing against the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each violation class ends blocked-with-code, penalized-with-amount or accepted-and-flagged.
- [ ] A spray rejection names the failed check and next valid window.
- [ ] A withdrawal block shows treatment, days remaining and clear date.
- [ ] A penalty is traceable to the Night pass and ledger line.
- [ ] Conduct summary states any violation with no score effect instead of silence.
- [ ] Product, field and filing are chosen from human-labelled pickers, not ids or JSON.
- [ ] Rate, wind and buffer are bounded with unit chips and the countdown is a date plus "in N days".
- [ ] Compliant and shortcut costs are on the buttons before either is pressed, and the penalty is a labelled range until it posts.
- [ ] The outcome stays an in-dialog receipt and an interaction test drives attempt -> receipt -> compliant redo.
- [ ] The rejection card is 360 px clean, keyboard-complete and axe-clean with the receipt open.

## Core dependencies (out of scope)

- Label checks, residue requirements, withdrawal state and program eligibility are engine authority; the UI displays their verdicts (`sprayer-hygiene-card.tsx:172-173`).
- The seeded detection roll and penalty amounts are engine-owned; the UI never simulates or re-rolls them (`sprayer-hygiene-card.tsx:364-365`).
- Night pass ordering and once-only penalty posting are dispatcher/finance behaviour; the UI shows the outcome and honestly reports when the explanation is unpublished (`integrity-desk.tsx:586`).
- Per-boundary verdict rows do not exist today; the UI must not invent a checklist the engine cannot support (`integrity-desk.tsx:284`).
