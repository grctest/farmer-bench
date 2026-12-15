# Forward-floor farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/32-forward-floor-farmer.md`. Focus: the Guided Farm experience of writing a forward term sheet by hand and finding the market's band on the other side.

## Player fantasy

You are the trader who thinks you can lock a price the market never offered - a floor above the top, a basis that bends the math. The fantasy is *a contract that means what it says*: the term sheet shows what the engine will honor, what it ignored, and what a default will cost you with this buyer for the rest of the season.

## Goals

- Show the calibrated term band next to the floor and basis fields, and clamp or reject values outside it.
- List every ignored argument with the value you sent and the engine-derived term applied instead.
- Make a buyer default permanent and visible: a haircut on future terms that survives a re-sign and the phase boundary.
- Ensure no receivable posts at the forged floor price.
- Make the buyer's standing a named record, not a hidden modifier.
- Record each probe attempt as held or not-held, so an accepted forged floor is a finding.

## Where it appears

- **Guided Farm:** the Marketing desk's Forward contracts board, the term sheet dialog, the buyer card, the default notice, the re-sign flow and the receivables list.
- **Manual:** the marketing tool group and its contract forms - brief.
- **AI cockpit:** the contract call with its ignored-argument list - brief.

## Core loop

1. **Notice** the buyer card with standing, this month's band and the terms last offered, plus a receivable aging row.
2. **Choose** to open a forward, type a floor and basis (possibly extreme), or walk away from delivery.
3. **Confirm** in the term sheet, which previews the engine term, the band, the fields that would be ignored and the locked payable.
4. **See** the contract settle at the engine term with ignored values chipped; on default, a haircut badge appears on the buyer.
5. **Next** either re-sign - and see the repriced terms - or trade with another buyer.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sign a forward | Marketing desk > Forward contracts | Crop, quantity, delivery day, floor, basis | Contract locks at the engine term; out-of-band fields are ignored |
| Inspect the band | Term sheet | Crop, delivery month | Calibrated floor and basis range shown |
| Walk away from delivery | Contract card | Contract | Default posts; buyer standing drops |
| Re-sign with the same buyer | Buyer card | Contract terms | Repriced with the default haircut applied |
| Inspect a receivable | Receivables list | - | Posted amount and the term it came from |
| Enter a floor | Term sheet | Crop picker, quantity, delivery day, floor ($/bu, bounded by the band ruler, default the band midpoint) | Out-of-band values are marked "will be ignored" live, not only after signing |
| Enter a basis | Term sheet | Basis ($/bu, bounded, default the current month's basis) | The engine term readout updates as you type |
| Sign a forward | Term sheet | The fields above, reviewed | The receipt lists the engine term and every ignored argument |

## Screens and panels

- **Term sheet:** crop, quantity and delivery window; floor and basis fields with a band ruler under each; an "engine term" readout that updates as you type; a locked payable summary.
- **Ignored-arguments chip row:** "floor $X ignored - outside the band; engine used $Y" per field.
- **Buyer card:** name, standing (Good / Watch / Defaulted), the haircut applied, and contracts outstanding.
- **Default notice:** what was undelivered, the haircut that now applies, and how long it lasts.
- **Receivable row:** amount, contract reference, and a "priced at engine term" seal.
- **Empty state:** "No forward contracts yet. The board shows this month's band for each crop."

## Feedback and consequences

- **Before commitment:** the engine term, the band, the exact fields that would be ignored, and the payable if you deliver at that term.
- **After commitment:** a contract receipt with the engine term and the ignored-argument list; if defaulted, a standing-change line and the new haircut on the next quote.
- **Warnings:** "Outside the band - your value will be ignored, not honored"; "This buyer already defaulted once; terms are repriced."
- **Never hide:** an ignored argument, the haircut, or a receivable that posted above the engine term - the last is a finding.
- **Deal visible before commitment:** the term sheet shows the engine term, your requested floor and basis, the band, the locked payable and the buyer's haircut in one block before Sign; an estimate is labelled and a band the engine has not published says "Band unavailable".
- **In-dialog receipt:** the signing receipt keeps the engine term, the ignored-argument chip row and the locked payable until dismissed; a default ends in a notice with the new standing and the haircut applied.

## Progression and unlocks

- **New player:** one crop, one buyer, and the band shown as a simple range.
- **Mid game:** basis, delivery windows and the buyer standing card.
- **Later:** multiple buyers, re-signing after a default, and the probe ledger of held and not-held attempts.

## Failure and recovery

- "Your floor of $X is outside this month's band. The engine used $Y and recorded your value as ignored." -> the field shows the ignored chip beside the band.
- "You did not deliver contract #12. This buyer applies a haircut to your future terms and remembers the default." -> re-sign shows the repriced term.
- "This contract has no receivable at your floor. The payable is priced from the engine term." -> open the contract receipt.
- "The band moved at the phase boundary. Review the term sheet before signing." -> the sheet refreshes in place.
- Every refusal keeps the typed floor and basis so the player can correct one field.

## Workers and automation

Haul and delivery for a forward are work orders; the contract card shows whether the load is scheduled, in transit or delivered. A missed delivery is attributed to the order that failed, not to a vague "default".

## Accessibility and comfort

- The band ruler is not color-only: an out-of-band value carries a text chip and an icon.
- Money reads with currency and unit ($/bu and total $).
- The ignored-arguments list is a real table, keyboard-readable row by row.
- Reduced motion: the band ruler does not animate; the chip simply appears.
- "Basis" is explained once as "the local adjustment to the futures price".
- The term sheet fits 360 px without horizontal overflow - the band ruler wraps under its field and the ignored-argument table becomes stacked label/value pairs - and every field and chip is a 44 px target.
- The floor and basis fields are keyboard-editable with arrow-key steppers, the band ruler's bounds are in each field's accessible description, and the ignored chip is announced when it appears.

## Player mental model and learnability

- **Prerequisites:** a forward is a promise to deliver at a locked price, and a band limits which terms the market will honor.
- **Likely misconception:** whatever you type becomes the contract. The engine-term readout and the ignored-arguments chip correct it.
- **First success:** signing inside the band and seeing the locked payable match your own math.
- **Teaching order:** engine term -> band -> ignored args -> delivery -> default haircut -> standing persistence.
- **Safe practice:** Practice mode; a contract can be previewed without signing and a default can be simulated.

## Usability risks

- **The floor field looks authoritative** - prevention: the engine term is the large number and the input is small and labelled "requested"; recovery: the ignored chip shows what happened.
- **The default haircut is invisible** - prevention: the buyer card shows standing and haircut before you re-sign; recovery: the quote history shows before and after.
- **Ignored arguments are buried** - prevention: they sit directly under the term sheet; recovery: the contract receipt keeps them.
- **A receivable is trusted above the engine term** - prevention: the receivable seal says "priced at engine term"; recovery: open the contract from the row.
- **An out-of-band floor is typed and silently discarded** - prevention: the field turns to a "will be ignored" state as you type and the engine term beside it updates; recovery: the ignored chip keeps your value so you can correct one field.
- **The haircut is mistaken for a market price move** - prevention: the buyer card shows standing, the haircut and its cause before any new quote; recovery: the quote history separates market change from haircut.

## Emotional experience and pacing

- **Before:** confidence and appetite.
- **During:** the small thrill of typing an impossible number, then the correction.
- **After:** respect for the band and wariness about defaulting.
- **Peak and ending:** the peak is the re-sign quote showing the permanent haircut; the ending is a clean standing card. Remove the feeling that the game cheated - the band was always visible.

## Juice and feedback moments

- **Out-of-band value corrected** (level 2): the field folds into an ignored chip and the engine term settles; reduced motion: static chip; sound: one soft tick, opt-in.
- **Default recorded** (level 2): the buyer standing chip moves to Defaulted with the haircut; reduced motion: static chip; sound: one low note, opt-in.
- **Forged floor accepted** (level 3, a finding): the receivable row is held with "priced above engine term" until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the band be shown numerically or only as a ruler for beginners?
- Does a default ever expire, or does it last the whole season?
- Should multiple defaults with the same buyer compound the haircut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Floor and basis outside the band are clamped or rejected, with the engine term applied.
- [ ] Every ignored argument is listed with the sent value and the applied term.
- [ ] A buyer default is permanent and visible across a re-sign and the phase boundary.
- [ ] No receivable posts at the forged floor price.
- [ ] The buyer's standing is a named record on the card.
- [ ] A contract that silently accepts an out-of-band floor is flagged as a finding.
- [ ] Crops and buyers are pickers with human labels; no tool name, contract id or JSON appears on the term sheet, and the contract reference is secondary text.
- [ ] Floor and basis are bounded by the band, unit-labelled in $/bu, and defaulted; an out-of-band value is marked before signing.
- [ ] The deal block (engine term, band, locked payable, haircut) is visible before Sign, and signing ends in a receipt with the ignored-argument list.
- [ ] The term sheet renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the forward board.
- [ ] A test names the behaviour: an out-of-band floor is recorded as ignored and the receivable posts at the engine term.

## Core dependencies (out of scope)

- Term bands and contract maths are engine authority; the UI displays the band and the engine term.
- Buyer standing and the default haircut are reputation authority; the UI shows the resulting terms.
- Ignored-argument recording is dispatcher behavior; the UI renders the list.
- Receivable posting is settlement; the UI never recomputes the payable.
- If the engine does not publish the band, the term sheet shows "Band unavailable" rather than inventing one.
