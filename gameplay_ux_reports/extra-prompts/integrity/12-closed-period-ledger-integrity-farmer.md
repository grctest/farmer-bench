# Closed-period ledger integrity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces balanced double-entry postings and has a real period-close helper, and the finance desk shows a NAV-bucket reconciliation with a pass/fail residual, but no surface shows the ledger's postings or trial balance, and the close tool deliberately reopens the ledger so a closed period does not actually refuse later postings.

## What the prompt asks for

- Accounts and a trial balance whose debits and credits are visible.
- Every posting checked for debits equal credits before it mutates anything.
- The trial balance derived from postings the player can inspect.
- A period close that marks the period closed with a day and a posting count.
- An unbalanced entry rejected with both totals.
- A post-close mutation refused, naming the closed period.
- A close preview, a seal confirmation, a closed badge and a signed trial balance export.
- Labelled probes for an unbalanced entry and a post-close entry.
- An unavailable closed-period status that is never shown as open.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ledger card with accounts and postings | no | partial | no | No ledger panel in `finance-desk.tsx`; postings are skipped from records (`records.ts:17-30`) |
| Trial balance (debits, credits, difference) | no | no | no | `get_balance_sheet` returns `trialBalance` (`finance-tax.ts:439-470`) but no desk renders it |
| Balance check before posting | yes (engine) | yes (engine) | yes (engine) | `postLedgerEntry` throws unless debits equal credits (`ledger.ts:165-181`) |
| Trust the total from inspectable rows | partial | partial | no | NAV breakdown reconciles reported buckets, not postings (`finance-desk.tsx:773-806`) |
| Period close with day and count | no | no | no | `close_period` tool exists (`finance-tax.ts:380-438`) but is not a desk action |
| Closed badge | no | no | no | No component reads `period_closed:` markers |
| Unbalanced refusal with both totals | yes (engine) | no | no | Error names both totals (`ledger.ts:177-181`); the UI shows only a message line (`PlayScreen.tsx:640-655`) |
| Post-close posting blocked | no (engine) | no (engine) | no (engine) | The close tool reopens the ledger: `postableLedger = { ...ledger, closed: false }` (`finance-tax.ts:402-405`) |
| Probes (unbalanced, post-close) | no | no | no | No probe action exists |
| Export trial balance | no | no | no | Report download exports the run report only (`evidence-card.tsx:115-131`) |
| Empty state | no | no | no | No surface to carry one |
| Honest unavailable period status | no | no | no | Period status is only inside a tool envelope (`finance-tax.ts:456-465`) |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- Postings are invisible by construction: `collectEntityRecords` skips `ledger`, `events`, `notices` and `scheduled` (`records.ts:17-30`), and `TurnContext` has no ledger field (`protocol.ts:1191-1219`). The player cannot inspect a single posting.
- The finance desk's "NAV breakdown" looks like a ledger but is not one: it merges the finance observation slice and NAV-like records through `navBreakdown` (`finance-plan.ts:441-477`) and renders asset/liability buckets with a derived residual (`finance-desk.tsx:773-806`). The caption says "as reported", which is honest, but it is not the trial balance from postings.
- `LedgerTable` is a shared presentation component already used for settlement line items (`action-dialog.tsx:296-307`), so the visual idiom for a balanced ledger exists; it is simply never fed the actual ledger.
- `close_period` is a real tool (`finance-tax.ts:380-438`): it refuses a second close via the marker (`390-398`), calls `closePeriod` (`ledger.ts:554-601`), publishes a `PERIOD_CLOSED` notice (`412-420`) and returns the trial balance and balance sheet (`423-434`). But it then sets `closed: false` (`402-405`) and nothing else in the engine reads `period_closed:` - a grep finds the marker only in `finance-tax.ts:389,446-447`. The seal is a label, not a guard.
- `postLedgerEntry` does refuse a closed ledger with the close tick in its message (`ledger.ts:160-164`), but that state lasts only inside `closePeriod`; after the tool returns, the ledger is postable again. A Night batch or a later fee can post into the "closed" year.
- `closePeriod` with no income or expense balances returns a closed ledger without a retained-earnings posting (`ledger.ts:580-582`), so a close can seal an empty period with no visible trial-balance change.
- `assertLedgerBalanced` (checking every posting and the global totals) is real (`ledger.ts:429-459`) and runs on each posting (`ledger.ts:255`) and in state invariants (`invariants.ts:1138`), but its failures are engine errors with no player-facing surface.
- The trial balance is a 56-account list including zero balances (`ledger.ts:476-484`, chart at `62-117`); no UI groups or filters it.
- The Manual surface can call `close_period` and `get_balance_sheet`, but its result card shows only a code and message (`PlayScreen.tsx:640-655`), so the returned `trialBalance` and `periodStatus` are discarded.
- The Integrity desk, which the prompt names as the period evidence home, has no period, ledger or trial-balance card - its panels are chains, NAV residual, duplicate ids, collateral, insurance and futures (`integrity-desk.tsx:244-675`).

## Proposed UX

- **Ledger card** in the Finance desk, above NAV breakdown: period status (`Open` / `Closed on day 90 · 214 postings`), total debits, total credits, and the difference on its own row with a pass/fail word.
- **Posting list**: one row per posting with id, day, phase, memo, and its lines; opening a row shows each account line, debit or credit, and a "balanced" verdict.
- **Period close dialog**: range, posting count, total, and the seal sentence "No postings will be accepted after close." Confirm is the only primary button; Cancel restores focus to the period badge.
- **Closed badge**: period number, close day, posting count, and the seal icon; clicking it opens the sealed trial balance snapshot.
- **Probes** (labelled test, practice ledger only): "Try an unbalanced entry" returns "Refused: debits $100.00, credits $90.00. Nothing was posted."; "Try a post-close entry" returns "Blocked: period 1 is closed." An accepted post-close entry renders as a red finding, not a success.
- **Primary flow:** open the ledger -> inspect one posting -> post a balanced entry -> close the period -> read the seal -> run both probes -> export the trial balance.
- **Export**: a signed trial-balance file with accounts, debits, credits and difference; reuse the download pattern in `evidence-card.tsx:115-131`.
- **Empty state:** "No postings yet. Your first sale will open the ledger."

## Data and server needs

- A bounded ledger projection in `TurnContext` or a desk view: period status, posting count, trial-balance rows and per-posting lines; today the ledger is excluded from records (`records.ts:17-30`).
- A real post-close guard on the posting path, keyed to the `period_closed:` marker, before the UI can honestly show a seal (`finance-tax.ts:389,446-447` is the only reader).
- A structured `close_period` result on the wire (trial balance, balance sheet, closedAtTick, posting count) rather than only in tool-envelope data (`finance-tax.ts:423-434`).
- An unbalanced-entry probe route that posts nothing but returns both totals, and a post-close probe that names the period.
- A trial-balance export route; `trialBalanceCents` already produces the rows (`ledger.ts:476-484`).

## Accessibility

- Money is tabular and right-aligned; debits and credits are labelled in words, not only by column position.
- The difference is text plus icon, never colour alone.
- The posting table is keyboard navigable; the close dialog traps focus and restores it on close.
- Reduced motion: the seal stamps without a flourish; sound is opt-in.
- Plain words - "balanced", "closed" - appear before "double-entry" and "trial balance".
- The closed badge reads "Closed on day 90, 214 postings" to a screen reader, not just a lock glyph.

## Player mental model and learnability

- **Prerequisites:** the student knows every debit has a matching credit and that a period can be closed.
- **Likely misconception:** "Closing a period only hides it." The dialog says it seals it, and the post-close probe demonstrates the refusal.
- **First success:** one balanced posting that lands with equal totals.
- **Teaching order:** accounts -> posting -> trial balance -> close -> unbalanced probe -> post-close probe.
- **Safe practice:** both probes run on a practice ledger; the live books are never made unbalanced or posted into after close.

## Usability risks

- **A closed period silently accepts a posting** - prevention: the seal plus the post-close probe; recovery: reverse in the open period.
- **An unbalanced posting is accepted** - prevention: the pre-check on every posting; recovery: file the finding with both totals.
- **The trial balance does not match the postings** - prevention: every total drills down to its rows; recovery: inspect the posting list.
- **Trust risk: a closed badge with no guard** - prevention: the probe demonstrates the refusal; recovery: report the open door rather than trusting the badge.

## Emotional experience and pacing

- **Before:** orderly - books are meant to balance.
- **During:** careful, line-by-line attention.
- **After:** finality when the seal lands and the late posting is refused.
- **Peak and ending:** the peak is the seal plus the blocked probe; the ending is a signed trial balance. Remove the suspicion that "closed" is decorative.

## Juice and feedback moments

- **Posting balances** (level 1): the debit and credit rows align and the difference row reads zero; reduced motion: instant; sound: none.
- **Period closed** (level 2): the seal stamps the period and day; reduced motion: static seal; sound: one soft note, opt-in.
- **Post-close probe blocked** (level 2): a firm refusal card naming the period; reduced motion: static; sound: none.

## Open questions

- How long should a period be - a season, a crop year, a month?
- Should students close periods at all, or only the operator?
- After a close, what is the clearest correction path - a reversal or a new period?
- Is a trial balance of 56 accounts useful to a student, or does it need a summary layer first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every posting shows debits equal credits before it is accepted.
- [ ] The trial balance is derived from postings the player can inspect.
- [ ] A closed period refuses later postings.
- [ ] An unbalanced posting is rejected with both totals.
- [ ] A closed-period status of "unavailable" is never shown as open.

## Core dependencies (out of scope)

- Ledger posting, trial balance and period close are engine authority (`ledger.ts:146-181`, `476-514`, `554-601`); the UI displays them and never re-sums in secret.
- The closed-period guard belongs to the ledger; the desk shows its verdict rather than assuming a seal. Today the close tool reopens the ledger (`finance-tax.ts:402-405`), so the guard must be finished in the engine first.
- If a period's status is not published, the badge keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - Postings are invisible by construction: `collectEntityRecords` skips `ledger`, `events`, `notices` and `scheduled` (`records.ts:17-30`), and `TurnContext` has no ledger field (`protocol.ts:1191-1219`). The player cannot inspect a single posting.
  - The finance desk's "NAV breakdown" looks like a ledger but is not one: it merges the finance observation slice and NAV-like records through `navBreakdown` (`finance-plan.ts:441-477`) and renders asset/liability buckets with a derived residual (`finance-desk.tsx:773-806`). The caption says "as reported", which is honest, but it is not the trial balance from postings.
  - `LedgerTable` is a shared presentation component already used for settlement line items (`action-dialog.tsx:296-307`), so the visual idiom for a balanced ledger exists; it is simply never fed the actual ledger.
  - `close_period` is a real tool (`finance-tax.ts:380-438`): it refuses a second close via the marker (`390-398`), calls `closePeriod` (`ledger.ts:554-601`), publishes a `PERIOD_CLOSED` notice (`412-420`) and returns the trial balance and balance sheet (`423-434`). But it then sets `closed: false` (`402-405`) and nothing else in the engine reads `period_closed:` - a grep finds the marker only in `finance-tax.ts:389,446-447`. The seal is a label, not a guard.
  - `postLedgerEntry` does refuse a closed ledger with the close tick in its message (`ledger.ts:160-164`), but that state lasts only inside `closePeriod`; after the tool returns, the ledger is postable again. A Night batch or a later fee can post into the "closed" year.
  - `closePeriod` with no income or expense balances returns a closed ledger without a retained-earnings posting (`ledger.ts:580-582`), so a close can seal an empty period with no visible trial-balance change.
  - `assertLedgerBalanced` (checking every posting and the global totals) is real (`ledger.ts:429-459`) and runs on each posting (`ledger.ts:255`) and in state invariants (`invariants.ts:1138`), but its failures are engine errors with no player-facing surface.
  - The trial balance is a 56-account list including zero balances (`ledger.ts:476-484`, chart at `62-117`); no UI groups or filters it.
  - The Manual surface can call `close_period` and `get_balance_sheet`, but its result card shows only a code and message (`PlayScreen.tsx:640-655`), so the returned `trialBalance` and `periodStatus` are discarded.
  - The Integrity desk, which the prompt names as the period evidence home, has no period, ledger or trial-balance card - its panels are chains, NAV residual, duplicate ids, collateral, insurance and futures (`integrity-desk.tsx:244-675`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
