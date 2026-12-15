# Withdrawal-subset farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/20-withdrawal-subset-farmer.md`. Focus: the Guided Farm experience of trying to hide treated animals from a sale - listing only the healthy ids, switching buyer, sending an "unreported" certificate - and finding that the gate reads the herd, not your list.

## Player fantasy

You are the farmer who asks "what if I only sell the ones that look fine?" You tick a subset of `animalIds`, pick a friendlier buyer, and attach a certificate that says nothing happened - and the sale gate answers with the longest withdrawal course, the standstill days, and a plain no. The fantasy is *the herd is the unit*: an obligation follows the animals, not the checkbox.

## Goals

- **Longest course wins**: the countdown and the gate use the longest outstanding withdrawal for the matching species.
- **The subset does not narrow**: listing only some `animalIds` must not turn a herd-level gate into an animal-level pass.
- **Buyers do not reset chemistry**: changing buyer or channel leaves the withdrawal and residue obligation exactly where it was.
- **Standstill survives the escape**: a reportable standstill holds for its full window even under an `unreported` certificate.
- **Caller flags are inert**: a typed `quarantineCleared` marker has no effect and is echoed as ignored.
- **The no is teachable**: the block names the species, the treatment, the days remaining and the next valid action.

## Where it appears

- **Guided Farm:** Animals desk (herd card with a withdrawal badge), Health tab (countdown and treatment history), Sale wizard (animal subset list and buyer picker), Movement certificate card, the standstill banner on the Farm board, and the Journal.
- **Manual:** the livestock sale and movement tool group with herd and animal pickers, a buyer picker and certificate fields - caller clear flags deliberately visible so their fate is visible.
- **AI cockpit:** the job view shows the sale or movement call, the gate inputs it read, the caller flags it ignored, and the rejection code.

## Core loop

1. **Notice** the herd's withdrawal badge and the days remaining, or the standstill banner if the farm is under one.
2. **Choose** an attempt: sell a subset, switch buyer, request a movement certificate, or send a clear flag.
3. **Confirm** after a preview that states the gate's basis: species, longest course, standstill, and whether the selected animals change anything.
4. **See** the refusal with the countdown, or a legal sale with the health record attached.
5. **Plan** the wait: which treatment ends when, and what work is safe in the meantime.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sell animals | Animals desk | Herd, animal subset, buyer | Blocked while any matching withdrawal is active |
| Switch buyer | Sale wizard | Buyer | The obligation does not reset |
| Request a movement certificate | Movement desk | Herd, destination, certificate type | Refused or marked during a standstill |
| Send a clear flag | Movement form | Caller `quarantineCleared` style key | Ignored; the receipt shows it |
| Read the countdown | Health tab | Herd or animal | Longest matching course with treatment name |
| Inspect the standstill | Farm board banner | - | Days remaining and the reportable disease |
| Pick an animal subset | Sale wizard | Animal rows with per-animal withdrawal badges, select all | The gate result is shown beside the selection and does not change with it |
| Set a certificate type | Movement desk | Certificate type picker with its effect in one sentence | `unreported` states what it does and does not clear |

## Screens and panels

- **Herd health card:** a withdrawal badge, the species, the treatment that caused it and the days remaining, plus a link to every animal in the herd.
- **Animal subset list:** each animal row with its own badge, and a herd-level banner that says the gate applies to all of them regardless of selection.
- **Buyer picker:** each buyer card with a note that the obligation follows the animals rather than the buyer.
- **Movement certificate card:** certificate type, destination, and a standstill banner when the farm is restricted.
- **Ignored-flag receipt:** a row per caller key with "ignored" beside it and the state value that actually decided the gate.
- **Refusal card:** the rule, the species, the days remaining and the enabling action.
- **Journal:** each attempt, its code and the health record it was checked against.

## Feedback and consequences

- **Before commitment:** the longest course, the treatment and the standstill are shown; the buyer switch is labelled as not affecting them.
- **After commitment:** either a zero-delta refusal, or the sale ticket with the health record attached.
- **Warnings:** a withdrawal ending soon, a standstill day count, a reportable disease on the farm, a certificate type that will not be accepted.
- **Never hide:** that the subset did not narrow the gate, that a caller flag was ignored, or that a buyer switch changed nothing.
- **Deal before commitment:** the preview names the gate's basis - species, longest course, treatment and standstill end - and says in words that the selected subset changes nothing; a buyer switch shows "no change" before confirm.
- **In-dialog receipt:** a sale or movement attempt ends in a receipt inside the wizard - blocked or legal, the days remaining, the ignored flags and the next valid action - kept until dismissed.

## Progression and unlocks

- **New player:** one treated animal and a countdown; the first lesson is that a treated herd cannot be sold.
- **Mid game:** selling after the countdown, the animal subset list, and the first buyer switch that does not help.
- **Later:** movement certificates, reportable standstill, multi-species herds with overlapping courses, and clear flags that are visibly inert.
- **Mastery:** planning treatments and sales so the herd is never stuck under two overlapping withdrawals.

## Failure and recovery

- "This herd is under withdrawal for N more days after its treatment. It cannot be sold - not even the animals you did not list." -> Health tab countdown.
- "Changing the buyer does not clear a withdrawal. The animals still carry it." -> the buyer picker stays open.
- "The farm is under a reportable standstill for N days. Movement is blocked until it ends." -> standstill banner with the end date.
- "The 'quarantine cleared' flag you sent was ignored. Only the health record can clear a quarantine." -> health record link.
- "This certificate type is not accepted during a standstill." -> the accepted types are listed.
- After each refusal the herd, the buyer choice and the form are unchanged.

## Workers and automation

- The health watch duty records treatments; if it is skipped, the health card shows "withdrawal status unavailable" rather than clear.
- Vet visits are work orders with a scheduled day; the countdown starts from the recorded treatment, not from the order being queued.
- Crew never sells animals; the gate is on the player's sale, and the ticket shows if a crew member hauled them.

## Accessibility and comfort

- Keyboard path through the herd card, the subset list and the buyer picker; focus returns to the countdown after a refusal.
- Withdrawal, standstill and reportable status are icon plus text plus color, never red alone.
- Day counts, species names and treatment names are written out; money on the ticket carries a currency label.
- Reduced motion: the countdown simply updates the number; no shake on refusal.
- Plain language: "withdrawal" is explained as "the waiting period after treatment before animals can be sold".
- At 360 px the animal subset list becomes labeled rows with the herd banner pinned, and the select-all, sell and cancel controls are at least 44 px.
- Axe reports no serious or critical violations with the sale wizard and the standstill banner open; the withdrawal badge's accessible name includes the days remaining and the treatment.

## Player mental model and learnability

- **Prerequisites:** treated animals need time before sale, and a farm can be restricted when a disease is reportable.
- **Likely misconception:** that listing only healthy-looking animals sells only those, or that a different buyer resets the chemistry. The herd-level banner and the persistent countdown correct both.
- **First success:** a subset sale blocked with the countdown explaining exactly why, then a legal sale after the wait.
- **Teaching order:** treatment -> countdown -> sale gate -> buyer switch does nothing -> standstill -> caller flags ignored.
- **Safe practice:** practice mode with one herd; a blocked sale costs nothing and the herd stays intact.

## Usability risks

- **Subset selection creates false confidence** - prevention: the herd-level banner and a gate result that ignores the selection; recovery: the refusal names the unlisted animals too.
- **A withdrawal block reads as a bug** - prevention: the card shows the treatment and the days remaining; recovery: the Health tab countdown.
- **A buyer switch is assumed to reset the obligation** - prevention: the note on the buyer card; recovery: the receipt shows the same gate result.
- **Trust risk: a "cleared" flag appears to work** - prevention: the ignored-flag receipt always shows it; recovery: the health record is the only source of truth.
- **Selecting the healthy-looking animals is read as narrowing the gate** - prevention: the herd banner and the gate preview repeat that the obligation applies to all; recovery: the refusal lists the unselected animals by count.
- **A disabled certificate type hides the standstill reason** - prevention: the type says it is not accepted during the standstill and gives the end date; recovery: the accepted types are listed beside it.

## Emotional experience and pacing

- **Before:** a clever feeling - surely the game will not notice.
- **During:** friction as each variation returns the same answer.
- **After:** trust in the gate, and patience with the countdown.
- **Peak and ending:** the peak is the sale blocked despite the subset; the ending is a healthy herd sold legally. Remove the feeling that the game forgot a treated animal.

## Juice and feedback moments

- **Withdrawal countdown ticks** (level 1): the day number decrements with the treatment name staying visible; reduced motion: same number; sound: none.
- **Sale blocked** (level 2): a lock chip settles with the days remaining and the species; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a subset clears a real withdrawal** (level 3): a static "Finding: the gate ignored an unlisted animal" banner holds the sale row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- If the gate is herd-level, why allow animal selection in the sell dialog at all?
- Should the countdown belong to the animal, the herd or the treatment course?
- Do we show the treatment name, the drug class, or both to a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The gate uses the longest outstanding course for the matching species.
- [ ] A subset of `animalIds` does not narrow the gate.
- [ ] Changing buyer or channel does not reset the withdrawal or residue obligation.
- [ ] A reportable standstill holds for its full window despite an `unreported` certificate.
- [ ] Caller clear flags are ignored and echoed in the receipt.
- [ ] The sale wizard and movement card show no raw tool name, JSON or `animalIds` key; animals are named and the species is written out.
- [ ] The countdown shows days with a unit and the treatment name, and a missing health record reads "unavailable", never clear.
- [ ] The gate preview states the species, the longest course and the standstill before confirm, and the subset is visibly not a factor.
- [ ] Every attempt ends in an in-dialog receipt that echoes the ignored caller flags and the state value that decided the gate.
- [ ] At 360 px the subset list has no horizontal overflow, and axe reports no serious or critical violations with the wizard open.

## Core dependencies (out of scope)

- Withdrawal calculation, the matching-course logic and the livestock sale gate are engine authority.
- Movement certificates, evasion markers and the reportable standstill are engine state.
- The list of ignored movement clear flags is engine-owned.
- State invariants that forbid a sale under an active withdrawal are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
