# Closed-period ledger integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine checks every posting is double-entry balanced (`ledger.ts:436-522`), seals a period with a tick watermark (`ledger.ts:150-165`, `:604-652`) and ships `close_period` and `get_balance_sheet` tools (`finance-tax.ts:380-473`), while the dashboard shows a trial balance and a closed badge only in the Integrity desk's Money tab and the Runs verify tab - there is no close dialog, no difference row, no unbalanced or post-close probe, no reversal path, and neither close tool appears in the Guided Farm action catalog.

## What the prompt asks for

- Accounts and a trial balance whose debits and credits are visible.
- Every posting checks debits equal credits before it mutates anything.
- The trial balance reflects postings the player can inspect.
- Closing a period marks it closed with a day and a posting count.
- An unbalanced entry is rejected with both totals.
- A post-close mutation is refused and names the closed period.
- A trial balance with its difference in a row of its own, saying "balanced" or "out by $X".
- A close dialog that names the period range, posting count, debits, credits and difference before Seal is enabled.
- Labelled probes for an unbalanced entry and a post-close entry, and a reversal into the open period.
- A persistent seal receipt with a link back to the trial balance.
- Honest states: an unavailable period status is never shown as open.
- Money tabular and right-aligned; difference as text + icon; keyboard table; focus-trapped dialog; 360 px stacking; 44 px Seal and probe targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Accounts and trial balance | partial | no | partial | Integrity Money tab (`integrity-desk.tsx:456-601`); Runs Money tab (`RunDetail.tsx:879-961`) |
| Debits and credits visible | partial | no | partial | NAV buckets have Debit/Credit/Balance (`finance-desk.tsx:1297-1300`, `game-ui.tsx:499-558`); the trial balance shows balances only |
| Balanced posting pre-check | partial | partial | partial | Engine `postLedgerEntry` validates and asserts (`ledger.ts:145-165`, `:262`, `:436-522`); no UI preview |
| Trial balance derived from postings | partial | no | partial | Accounts are the journal projection (`ledger.ts:489-520`); UI does not drill down |
| Period closed with day and count | partial | no | partial | Closed badge with tick (`integrity-desk.tsx:471-477`, `RunDetail.tsx:891-895`); no posting count at close |
| Unbalanced entry rejected with totals | partial | partial | partial | Engine throws both totals (`ledger.ts:447-450`); no language mapping, no probe |
| Post-close mutation refused and named | partial | no | no | Watermark guard (`ledger.ts:150-165`); `ALREADY_CLOSED` from the tool (`finance-tax.ts:396-404`) |
| Close-period action and preview | no | no | no | `close_period` exists in the registry but is absent from `action-catalog.ts` |
| Posting detail with balance verdict | partial | no | no | Posting entries listed as text (`integrity-desk.tsx:548-569`); no verdict row |
| Reversal into the open period | no | no | no | No reverse-posting tool in the finance registry |
| Export trial balance | no | no | no | No export control or route |
| Honest unavailable period status | no | no | no | `LedgerDeskView` has only `closed` and `closedAtTick` (`protocol.ts:1667-1677`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- `close_period` is a real tool with a canonical helper, a once-per-year marker, a trial balance and a balance sheet in its result (`finance-tax.ts:380-436`), but no Guided Farm action exposes it: a search of `src/_astro/src` for `close_period` returns nothing.
- The action catalog's "View the balance sheet" opens `get_nav_breakdown`, not `get_balance_sheet` (`action-catalog.ts:1153-1158`), so the period-status readout (`finance-tax.ts:459-470`) is unreachable from the game.
- `get_balance_sheet` already publishes `periodStatus` with `closed`, `closedAtTick`, `postable` and `closedPeriods` (`finance-tax.ts:459-470`), but `LedgerDeskView` carries only `closed` and `closedAtTick` (`protocol.ts:1667-1677`), so the postable state and the closed-period list never reach the UI.
- The Integrity trial balance is Account / Type / Balance (`integrity-desk.tsx:508-541`); it has no debit and credit columns, no totals row and no difference row, so "debits equal credits" is never stated where the player reads the books. The Runs tab is the same (`RunDetail.tsx:924-958`).
- The closed badge says "closed at tick N" (`integrity-desk.tsx:473-476`) without explaining that the seal is a watermark: postings at later ticks belong to the next period (`ledger.ts:150-165`, `finance-tax.ts:461-468`). A player reading "closed" as permanent will be confused when the next period posts.
- `ALREADY_CLOSED` has no `CODE_TEXT` entry (`language.ts:1-130`), so a second close explains itself as "Already closed." with no period named.
- There is no close dialog: no period range, posting count, debits, credits, difference or seal preview; the prompt's "Seal is disabled with a visible reason" has no surface.
- A refused posting is recorded in the journal as a code and a sentence (`language.ts:440-451`); its debit and credit lines are not kept, so it cannot be reopened and fixed.
- There is no unbalanced probe and no post-close probe; the engine can reject both (`ledger.ts:436-450`, `:150-165`) but the player cannot safely see the refusal.
- No reversal action exists, so a correction to a sealed period has no path at all.
- The empty state is thin: the posting heading can read "0 of 0" with no teaching line, and an absent ledger slice says "Not published" (`integrity-desk.tsx:479-483`).

## Proposed UX

- **Books panel** at the top of the Finance desk: a period chip `Period 0 · open` or `Period 0 · closed day 90 · postable from tick 2049`, then a trial balance with columns Account | Debit | Credit | Balance, a totals row, and a difference row that says `Balanced` or `Out by $X` with an icon.
- **Posting receipt**: each posting opens to its lines with account, debit or credit, and one verdict row `Balanced - debits $100.00 = credits $100.00`; an unbalanced row is a red finding.
- **Close period** action (only when open): a dialog that names the period range, posting count, total debits, total credits and the difference, and repeats "No postings can be added to this period after the seal." Seal requires the balanced row and a typed confirmation.
- **Seal receipt** after close: period number, close day and tick, posting count, balanced total, and a link back to the trial balance; it persists until dismissed.
- **Closed badge** with a one-line explanation: "Closed at tick 2048. Later postings belong to the next period." and a `postable` word when the engine says so.
- **Two labelled probes** in a practice ledger: an unbalanced entry (`debits $100.00, credits $90.00 - refused, nothing was posted`) and a post-close entry (`Period 0 is closed - this posting was not accepted`). Both are clearly marked as tests.
- **Correction path**: Reverse this posting -> choose an open period -> preview mirrored lines -> confirm; the reversal is linked to the original.
- **Empty state:** "No postings yet. Your first sale will open the ledger."
- **Primary flow:** open Books -> read the trial balance and difference -> post one entry -> see it balance -> close the period -> attempt a post-close entry and see it refused -> reverse in the open period.

## Data and server needs

- Extend `LedgerDeskView` (`protocol.ts:1667-1677`) with `periodStatus` from `get_balance_sheet` (`finance-tax.ts:459-470`): `yearIndex`, `postable`, `closedPeriods`.
- Add trial-balance totals and difference: `debitTotalCents`, `creditTotalCents`, `differenceCents`, derived from `trialBalanceCents` (`ledger.ts:527-536`), never re-summed in the client.
- Add a per-posting `balanced` verdict from `validatePostingEntries` (`ledger.ts:436-522`).
- Register `close_period` and `get_balance_sheet` in the action catalog with inputs and confirmation; the tools already exist.
- Add a reversal tool or route: the engine has no reverse-posting helper today, so this is a core dependency, not a frontend change.
- Keep the refused posting's lines in the journal so it can be reopened (`language.ts:440-451`).
- An export route for the trial balance (accounts, debits, credits, difference).

## Accessibility

- Money is tabular and right-aligned; debits and credits are labelled in words in the header and in each row's accessible name.
- The difference is text + icon, never colour alone.
- The posting table is keyboard navigable; the close dialog traps focus and restores it to the Seal trigger.
- 360 px: the trial balance stacks account over debit and credit with the difference pinned below, no horizontal scroll; Seal and both probes are 44 px targets.
- Reduced motion: the seal stamps without a flourish; sound is opt-in.
- Plain words first: "balanced" and "closed" before "double-entry" and "trial balance".

## Player mental model and learnability

- **Prerequisites:** the student knows every debit has a matching credit and that a period can be closed.
- **Likely misconception:** "closed only hides the period" - the dialog says it seals it, the badge explains the watermark, and the probe shows the refusal.
- **First success:** one balanced posting that lands with equal totals.
- **Teaching order:** accounts -> posting -> trial balance -> close -> unbalanced probe -> post-close probe.
- **Safe practice:** both probes run on a practice ledger; the live books are never put out of balance to demonstrate.

## Usability risks

- **A closed period silently accepts a posting** - prevention: the seal receipt and the post-close probe; recovery: reverse in the open period.
- **An unbalanced posting is accepted** - prevention: the pre-check on every posting and the verdict row; recovery: file the finding with both totals.
- **The trial balance does not match the postings** - prevention: every total drills down to its rows; recovery: inspect the posting list.
- **Trust risk: a closed badge with no guard** - prevention: the probe demonstrates the refusal and the badge names the watermark; recovery: report the open door.
- **Seal is disabled with no visible reason** - prevention: the reason under the button ("3 postings still unbalanced") with a link to the offending posting; recovery: fix and retry.
- **A missing period status reads as open** - prevention: "unavailable" is its own word with a caution, never a blank; recovery: re-read the status.

## Emotional experience and pacing

- **Before:** orderly - books are meant to balance.
- **During:** careful line-by-line attention at the close.
- **After:** finality when the seal lands and the late posting is refused.
- **Peak and ending:** the peak is the seal plus the blocked probe; the ending is a trial balance you could sign.

## Juice and feedback moments

- **Posting balances** (level 1): the debit and credit rows align and the verdict settles; reduced motion: instant; sound: none.
- **Period closed** (level 2): the seal stamps the period and day; reduced motion: static seal; sound: one soft note, opt-in.
- **Post-close probe blocked** (level 2): a firm refusal card, not a silent no-op; reduced motion: static; sound: none.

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
- [ ] A closed period refuses postings at or before its watermark.
- [ ] An unbalanced posting is rejected with both totals.
- [ ] A closed-period status of "unavailable" is never shown as open.
- [ ] The difference row is labelled and says "balanced" or "out by $X".
- [ ] The close dialog names the period range, posting count and total before the seal.
- [ ] A post-close probe shows the refusal with the closed period named.
- [ ] A correction reaches a sealed period only by an explicit reversal in the open period.
- [ ] A test would fail if a posting reached a closed period's tick range.

## Core dependencies (out of scope)

- Ledger posting, trial balance and period close are engine authority (`engine/ledger.ts`); the UI displays them and never re-sums in secret.
- The closed-period guard belongs to the ledger; the desk shows its verdict rather than assuming a seal.
- A reversal tool does not exist in the engine; adding it is a tool/engine change, not a dashboard change.
- If a period's status is not published, the badge keeps an honest unavailable state.
