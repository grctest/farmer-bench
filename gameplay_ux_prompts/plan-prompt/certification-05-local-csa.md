# Local CSA certification - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-05-local-csa.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I sell close to home, and the people who buy from me know how I farm." The player feels a community-scale identity: a CSA badge, a 12% premium at the buyers who require certification, and a direct link between their records and their local market access.

## Goals

- Present local CSA as a 12% premium that applies only at outlets that require certification; make that restriction the central lesson rather than a footnote.
- Make the buyer directory the heart of the feature: each outlet shows whether it requires certification, which one, and what premium it pays.
- Let the player enrol, keep records, pass audit and see the premium on eligible sales only.
- Prevent the classic misunderstanding: "I have the badge, so every buyer pays more."
- Keep status, records, audit, suspension and eligibility visible and recoverable.

## Where it appears

- **Guided Farm:** a "Sell local" card when the player first opens the market; a buyer-match step that explains the certification-requiring outlets; a records reminder.
- **Manual:** Records → Certifications → Local CSA row; Market → Buyers directory with requirement badges; More Tools index for certification and record tools; the sale screen.
- **AI cockpit:** the model's buyer choices, premium claims and records in the run timeline.

## Core loop

1. The player opens the market and sees that some buyers require certification and pay a local premium.
2. They open the local CSA card, review the 12% premium, fee, records and audit, and apply.
3. They keep records with evidence through the season.
4. At sale time they see, for each buyer, whether the premium applies and why.
5. They choose an eligible buyer or deliberately choose a non-eligible one and see the difference in the price preview.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View local CSA status | Records → Certifications | None | Status, 12% premium, fee, records, audit |
| Apply | Card → "Apply" | Acres, confirmation | Fee charged; dated status |
| Log record | Card or reminder | Field, kind, day, evidence | Record counted |
| Browse buyers | Market → Buyers | Filter: requires certification | Outlet list with requirement badges |
| Preview sale | Sale screen | Crop, quantity, buyer | Base price plus premium only if eligible |
| View audit | Card → Audit | None | Window, chance, result, suspension |

- The buyer directory is the picker: every row is a real option carrying its channel, crops accepted and requirement badge, the "Pays local CSA premium" filter is a labelled toggle with a result count, and Apply's acres are whole-numbered, bounded by the farm's acres and prefilled - no buyer id or certification code is ever typed.

## Screens and panels

- **Buyer directory:** outlet rows with buyer name, channel type, crops accepted, a "Requires certification" badge with the certification name, and the premium it pays. A filter for "Pays local CSA premium".
- **Local CSA card:** badge, 12% premium, fee, records complete, audit risk, status and next action.
- **Application dialog:** acres, fee preview, records required, audit chance, and a sentence that the premium is outlet-restricted.
- **Sale preview:** base price, local CSA premium line only when the outlet requires it, and an explanatory line when it does not ("This buyer does not require certification, so the premium does not apply").
- **Records drawer:** records by kind and date with evidence and completeness.
- **Audit panel:** window, chance, result, suspension and recovery.

## Feedback and consequences

- **Before commitment:** fee total, the restricted-premium explanation and the record/audit obligations.
- **After commitment:** ledger line, dated status, journal entry and a buyer list sorted by eligibility.
- A sale to a non-requiring buyer clearly shows the missed premium, so the player learns rather than feeling cheated.
- If the system cannot determine which certification an outlet requires, the buyer is shown as "not eligible" with a neutral explanation, never an optimistic premium.
- Missing records block the premium with the exact record needed.
- Audit and suspension stay visible until resolved.
- **In-dialog receipt:** Apply ends on the card with a receipt - fee posted once, dated status, records remaining and how many buyers currently require the certificate - and a sale receipt keeps the premium line separate from the base price while repeating the buyer's requirement.
- **Deal visible before commitment:** the sale preview shows `base + 12% local CSA = final` for a requiring buyer, or the explicit no-premium line for one that does not, before the player commits; the application summary states fee, records and audit chance in the same block.

## Progression and unlocks

- Appears when the player first sells to a local buyer. Early game teaches the buyer badges; later the player can plan production around the outlets that pay the premium.
- It links to the pollinator-friendly and organic journeys as a "local and sustainable" identity path without merging the certifications.

## Failure and recovery

- **Not eligible:** missing requirement and next action.
- **Missing record:** blocked premium with a pre-filled record form.
- **Ineligible outlet:** the premium line is absent and the reason is shown.
- **Audit failure/suspension:** persistent banner, reason, recovery steps and next audit.
- **Duplicate application/payment:** link to existing status; no second charge.

## Workers and automation

- Records can be batched through the plan queue; the sale screen can stage multiple sales with per-buyer premium previews.
- Crew duties do not make certification decisions.
- The AI cockpit shows each premium claim beside the buyer's requirement so a viewer can judge it.

## Accessibility and comfort

- Buyer eligibility is text plus badge, never colour alone; the directory is a keyboard-navigable table.
- Premiums are shown as separate lines with units and tabular figures.
- Filters have clear labels and results counts.
- Audit deadlines appear in the event rail and can be revisited.
- Reduced motion removes card transitions.
- Keyboard: the buyer directory is a table whose sortable header is reachable by Tab and whose filter announces its result count; Escape closes the application dialog and returns focus to the card. At 360 px buyer rows stack (name, badge, premium) with no horizontal overflow, Apply and the filter stay 44 px targets, and axe reports no serious or critical violations with the application dialog open.
- Names match visible content: the premium badge's accessible name includes the buyer and "12% local CSA premium", and "Requires certification" is spelled out rather than left as an icon.

## Player mental model and learnability

- **Prerequisites:** the student knows different buyers can offer different prices and that some buyers have requirements.
- **Likely misconception:** having the badge raises every price. The 12% premium applies only at outlets that require certification, so the buyer directory and the sale preview must make that restriction the central lesson.
- **First success:** apply, browse buyers filtered by "requires certification", and see the 12% line on an eligible sale preview.
- **Teaching order:** the buyer directory and its badges, the local CSA card, application and records, the audit, then reading the premium per buyer at sale.
- **Safe practice:** it appears when the player first sells to a local buyer, and the buyer-match step explains requiring outlets before any application.

## Usability risks

- **Assuming every buyer pays the premium** - prevention: each buyer row shows its requirement badge and the sale preview explains when the premium is absent; recovery: the filter lists eligible buyers.
- **Selling to a non-requiring buyer by mistake** - prevention: the preview shows the missed premium explicitly; recovery: the buyer list is re-sorted by eligibility.
- **Unknown outlet requirement** - prevention: an unresolvable requirement is shown as "not eligible" with a neutral explanation, never an optimistic premium; recovery: the reason is one click away.
- **Missing records** - prevention: the records drawer shows completeness; recovery: the blocked premium names the exact record needed.
- **An unresolved buyer requirement shows an optimistic premium** - prevention: an unknown requirement renders as "Not eligible - requirement unknown" in neutral words with no premium line; recovery: the row links to the buyer's rules and the eligible list.
- **The 12% badge is read as applying to every buyer** - prevention: the premium appears only inside a requiring buyer's row and the preview repeats the condition; recovery: after a non-requiring sale the receipt shows the missed premium as a lesson, not a silent discount.

## Emotional experience and pacing

- **Before:** community identity - I sell close to home.
- **During:** learning the buyer landscape like a local farmer.
- **After:** a fair premium when the outlet requires it, and a lesson when it does not.
- **Peak and ending:** the first eligible premium sale is the peak; the buyer directory review is the ending. Remove the feeling of being cheated - a missing premium must always be explained.

## Juice and feedback moments

- **Buyer directory reveal** (level 1): requirement badges populate the rows with a filter count; reduced motion: same table; sound: none.
- **Premium sale** (level 2): the local CSA line appears under the base price only for a requiring buyer; reduced motion: final figures; sound: none.
- **Application confirmed** (level 1): dated status appears with a buyer list sorted by eligibility; reduced motion: instant list; sound: none.

## Open questions

- Do students read buyer badges before or only after a missed premium?
- Is the 12% premium enough to justify the records and audit burden?
- Should the directory highlight buyers the player has never used?

## Acceptance criteria

- [ ] A student can identify which buyers require certification and pay the local CSA premium.
- [ ] The 12% premium appears only on eligible sales, with a reason when it does not.
- [ ] The fee and obligations are shown before applying.
- [ ] Records with evidence gate the premium and explain what is missing.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] An unknown outlet requirement is treated as not eligible, never optimistically.
- [ ] Duplicate applications never charge twice.
- [ ] Buyer selection is a picker with requirement badges, a labelled filter and a result count; acres are bounded, whole and defaulted.
- [ ] Apply and every sale end in an in-dialog receipt, and the sale receipt keeps base price and the 12% line separate.
- [ ] A non-requiring or unresolved buyer shows an explicit no-premium reason - never an optimistic or absent line.
- [ ] At 360 px the buyer directory does not overflow horizontally, and axe is clean with the application dialog open.
- [ ] A test names the rule that a buyer's requirement, not the badge alone, decides the premium.

## Core dependencies (out of scope)

- Outlet requirement resolution and premium settlement are core/catalog-owned; the UI must display the actual outcome, including when an outlet's requirement cannot be resolved.
- Audit draws and transition accounting are engine-owned.
