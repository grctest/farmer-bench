# Closed-period ledger integrity farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md`. Focus: the Guided Farm / evidence-view experience of every posting staying double-entry balanced and a closed period refusing later mutations.

## Player fantasy

You are the operator closing the books on a period. Every posting must balance before it lands, and once you seal the period, nothing may reach back through the seal - not a fee, not a correction, not a Night posting. You want the seal to be a door that actually locks.

## Goals

- **Show the books:** accounts and a trial balance whose debits and credits are visible.
- **Balance first:** every posting checks debits equal credits before it mutates anything.
- **Trust the total:** the trial balance reflects the postings the player can inspect.
- **Seal the period:** closing a period marks it closed with a day and a posting count.
- **Refuse the unbalanced:** an unbalanced entry is rejected with both totals.
- **Block the late:** a post-close mutation is refused and says which period is closed.

## Where it appears

- **Guided Farm / evidence view:** the Finance desk's Ledger card, the Trial Balance, the Period Close dialog, the Closed badge, and the Integrity desk's period evidence.
- **Manual:** the ledger form with account pickers and a read-only period status - brief.
- **AI cockpit:** the job view's posting rows with their balance check - brief.

## Core loop

1. **Notice** the Ledger card: trial balance totals, debits equal credits, and the period status "open".
2. **Choose** "Close period".
3. **Confirm** after the preview: the period range, posting count, total, and "no postings will be accepted after close".
4. **See** the seal: "Period 1 closed on day 90. 214 postings, balanced."
5. **Plan** next: attempt a post-close posting as a labelled probe and see it blocked, or export the trial balance.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the ledger | Finance > Ledger | - | Accounts, postings and period status |
| Inspect a posting | Ledger > posting | Posting | Debit and credit lines with the balance result |
| Post a balanced entry | Ledger > New posting | Accounts, amount | Accepted only when debits equal credits |
| Close a period | Ledger > Close period | Period | Sealed with day, count and total |
| Probe an unbalanced entry | Ledger > Probe (labelled test) | Amount | Refused with both totals |
| Probe a post-close entry | Closed period > Probe (labelled test) | Posting | Blocked with the period named |
| Export trial balance | Ledger > Export | Period | Accounts, debits, credits and difference |
| Reverse a posting | Posting detail > Reverse | Posting, open period (picker) | Mirrored lines in the open period, linked to the original |

## Screens and panels

- **Accounts list:** account name, type and current balance.
- **Trial balance:** total debits, total credits, and the difference in a row of its own.
- **Posting detail:** each line, its account, debit or credit, and a balance verdict.
- **Period close dialog:** range, posting count, total, and the seal warning.
- **Closed badge:** period number, close day, and the posting count at close.
- **Probe result:** refused or accepted; an accepted post-close entry is a red finding.
- **Empty state:** "No postings yet. Your first sale will open the ledger."

## Feedback and consequences

- **Before commitment:** "Closing period 1 seals 214 postings. Nothing can be posted to it afterwards."
- **After commitment:** the seal appears with the trial balance snapshot for that period.
- **Warnings:** "This posting does not balance: debits $100.00, credits $90.00."
- **Never hide:** a post-close posting, an unbalanced entry, or a period whose status is unknown.
- **Deal before commitment:** the close dialog shows the period range, posting count, debits, credits and the difference before the Seal button is enabled.
- **Receipt:** the seal stays with the period snapshot: close day, posting count, balanced total and a link to the trial balance, until dismissed.

## Progression and unlocks

- **New player:** the ledger after the first sale.
- **Mid game:** the trial balance after the first Night batch.
- **Later:** period close and the two probes, after the first full period.

## Failure and recovery

- "Posting refused: debits $100.00 do not equal credits $90.00. Nothing was posted." -> fix the lines.
- "Period 1 is closed. This posting was not accepted." -> post to the open period, or reverse in the open period.
- "The closed-period status is unavailable." -> shown as "unavailable", never "open".
- A refused posting stays in the journal with its lines and can be reopened.

## Workers and automation

None directly. The Night batch posts like any other actor, and its postings appear in the same ledger with the same balance check.

## Accessibility and comfort

- Money is tabular and right-aligned; debits and credits are labelled in words, not just columns.
- The difference is text plus icon, never colour alone.
- The posting table is keyboard navigable; the close dialog traps focus and restores it.
- Reduced motion: the seal stamps without a flourish; sound is opt-in.
- Plain words - "balanced", "closed" - before "double-entry" and "trial balance".
- Keyboard path: the ledger table is navigable by row, Enter opens a posting, the close dialog confirms with Cmd/Ctrl+Enter, and Escape closes it back to the ledger.
- 360 px: the trial balance stacks account over debit and credit with the difference pinned below, no horizontal scroll; Seal and the probes are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows every debit has a matching credit and that a period can be closed.
- **Likely misconception:** closing a period only hides it. The dialog says it seals it, and the probe shows the refusal.
- **First success:** one balanced posting that lands with equal totals.
- **Teaching order:** accounts -> posting -> trial balance -> close -> unbalanced probe -> post-close probe.
- **Safe practice:** both probes run on a practice ledger; the live books are never unbalanced.

## Usability risks

- **A closed period silently accepts a posting** - prevention: the seal and the post-close probe; recovery: reverse in the open period.
- **An unbalanced posting is accepted** - prevention: the pre-check on every posting; recovery: file the finding.
- **The trial balance does not match the postings** - prevention: every total drills down to its rows; recovery: inspect the posting list.
- **Trust risk:** a closed badge with no guard - prevention: the probe demonstrates the refusal; recovery: report the open door.
- **Seal is disabled with no visible reason** - prevention: the reason line under it ("3 postings still unbalanced"); recovery: a link to the offending posting.
- **A missing period status reads as open** - prevention: "unavailable" is its own word with a caution, never a blank; recovery: re-read the status from the ledger.

## Emotional experience and pacing

- **Before:** orderly - books are meant to balance.
- **During:** careful line-by-line attention.
- **After:** finality when the seal lands and the late posting is refused.
- **Peak and ending:** the peak is the seal plus the blocked probe; the ending is a signed trial balance.

## Juice and feedback moments

- **Posting balances** (level 1): the debit and credit rows align; reduced motion: instant; sound: none.
- **Period closed** (level 2): the seal stamps the period and day; reduced motion: static seal; sound: one soft note, opt-in.
- **Post-close probe blocked** (level 2): a firm refusal card; reduced motion: static; sound: none.

## Open questions

- How long should a period be - a season, a month, a Night?
- Should students close periods at all, or only the operator?
- After a close, what is the clearest correction path - a reversal or a new period?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every posting shows debits equal credits before it is accepted.
- [ ] The trial balance is derived from postings the player can inspect.
- [ ] A closed period refuses later postings.
- [ ] An unbalanced posting is rejected with both totals.
- [ ] A closed-period status of "unavailable" is never shown as open.
- [ ] The trial balance's difference row is labelled, and it says "balanced" or "out by $X".
- [ ] The close dialog names the period range, posting count and total before the seal.
- [ ] A post-close probe shows the refusal with the closed period named, not a silent no-op.
- [ ] A correction reaches a sealed period only by an explicit reversal in the open period.
- [ ] A test would fail if a posting reached a closed period.

## Core dependencies (out of scope)

- Ledger posting, trial balance and period close are engine authority; the UI displays them and never re-sums in secret.
- The closed-period guard belongs to the ledger; the desk shows its verdict rather than assuming a seal.
- If a period's status is not published, the badge keeps an honest unavailable state.
