# Ledger-cash reconciliation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - cash on hand, ledger cash and their difference are already shown together with a reconciled/difference badge in the Integrity Money tab and in the run evidence, postings list their account legs, the settlement desk compares ticket net against posted, and receivables are listed; but there is no Finance-desk strip, no "checked at" state, no per-posting before/after deltas, no difference drawer, no probe, no cash-evidence export, and a receivable is never labelled as cash-unchanged until Night.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 229 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Cash, ledger cash and the difference are shown together after every posting | UNEXPECTED FAIL | TimeoutError: apiRequestContext.post: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-02-e7286-gether-after-every-posting-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-02-e7286-gether-after-every-posting-/error-context.md) |
| A receivable shows cash unchanged until its Night settlement | gap holds | gap: no receivable card renders with a cash row; the contract book (when a contract slice exists) lists receivable amounts only and never labels cash as unchanged until Night (and L-04 records settlement runs in the evening phase) [assertion: Error: expect(locator).toBeVisible() failed] |
| A difference names its posting and both values and cannot be rounded away | gap holds | gap: a difference is printed as one amount with cents, but the strip never names the posting behind it and nothing keeps it pinned until it is explained [assertion: Error: expect(locator).toContainText(expected) failed] |
| A posting checked only at Night is labelled as such | gap holds | gap: the Night settlement card says cash does not change between settlements, but no posting is labelled "checked only at Night"; postings show only a day and a phase [assertion: Error: expect(locator).toBeVisible() failed] |
| An unpublished ledger balance shows "unavailable", never zero | gap holds | gap: an account with no published balance is omitted from the trial balance (zero rows are filtered out) and the desk has no "unavailable" state for one balance - only a whole-slice "Not published" [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw posting id, account code, tool name or JSON appears on the strip or ticket; ids… | gap holds | gap: the trial balance prints raw account ids as row headers and the posting list prints raw posting ids in the first layer, not in a drawer or hover title [assertion: Error: expect(locator).toBeVisible() failed] |
| Cash, ledger and the difference always share a row (or a stacked labelled group at 360… | verified | passed end to end |
| The ticket shows both deltas and the check timing before commitment, and a receipt with… | gap holds | gap: the review step shows changed sections and a state digest but no cash delta, no ledger delta and no "checked at posting or Night" timing; the receipt repeats only cents-keyed money lines [assertion: TimeoutError: locator.click: Timeout 20000ms exceeded.] |
| A receivable's cash row is explicitly unchanged until Night, and its Settle control… | gap holds | gap: no receivable card renders with a cash row or a Settle control; the contract book's Receivables tab (when a contract slice exists) lists amounts only [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the reconciliation rule: one balanced posting leaves the difference at… | UNEXPECTED FAIL | TimeoutError: apiRequestContext.post: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-02-639ed-s-cash-only-at-night-close-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-02-639ed-s-cash-only-at-night-close-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Cash, ledger cash and the difference are shown together after every posting` fails before its gap marker: TimeoutError: apiRequestContext.post: Timeout 20000ms exceeded..
- **New truth** - `A test names the reconciliation rule: one balanced posting leaves the difference at…` fails before its gap marker: TimeoutError: apiRequestContext.post: Timeout 20000ms exceeded..

### Notes

- Both UNEXPECTED FAILs share one cause (2 tests): `POST /api/sessions/<id>/turn` for an `end_phase` call got no response within Playwright's 20000 ms limit in `submitTurn` (`support/flows.ts:96`; spec lines 100 and 273), so no HTTP status was ever returned; the error-context snapshot shows the Guided Farm rendered (Farmstead region, chore list, Farm desk), and the timeout is on the turn request itself.

<!-- test-run-evidence:end -->

## What the prompt asks for

- Cash on hand and ledger cash side by side before and after every posting, with the difference.
- A clear statement of when cash moves: a cash sale moves both now; a receivable moves cash only at Night.
- Deferred pay and term loans followed until their Night settle point.
- A strip that says when it last checked instead of implying it is reconciled all day.
- A seeded season that produces a posting-by-posting table, not a green badge.
- A difference kept pinned with its posting until explained, never rounded away.
- A posting ticket with accounts, debits, credits, cash delta and ledger delta.
- A receivable card with principal, due day, "waiting for Night" and cash explicitly untouched.
- A Night settlement card listing the batch's postings with a final equality line and day stamp.
- A difference drawer with the exact posting, both values, the accounts and the next action.
- A labelled probe for an unbalanced entry, refused with the account pair and the difference.
- A cash-evidence export for the season.
- A posting picker by plain description and day, never a raw posting id.
- A sale-price control with a currency unit and both deltas previewed before commit.
- An empty state for the first sale, and "unavailable", never zero, when a balance is unpublished.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Both numbers and the difference after every posting | partial | partial | partial | Integrity Money tab (`integrity-desk.tsx:485-507`); run evidence (`RunDetail.tsx:904-925`); the Finance desk shows only a Cash chip (`finance-desk.tsx:981-986`) |
| Know when cash moves (sale now, receivable at Night) | partial | partial | no | Net posts to cash or receivable (`settlement-preview.ts:376`); receivables table (`contract-book.tsx:253-295`); Night receipt (`day-clock.tsx:84-120`) |
| Follow slow postings to their Night settle point | partial | partial | no | Loans and policies on the Finance desk (`finance-desk.tsx:740-753`); no tie-out to the Night batch |
| Strip states when it last checked | no | no | no | No "checked at" label; the difference is recomputed client-side (`integrity-desk.tsx:1262-1265`); Night receipt limitations are stated (`:572-579`) |
| Prove it with a season: posting-by-posting table | partial | partial | partial | Trial balance and newest postings (`integrity-desk.tsx:508-570`; `RunDetail.tsx:879-961`); no season table and no export |
| Keep a difference visible until explained | partial | partial | no | Badge plus a sentence (`integrity-desk.tsx:495-507`); no drawer, pinning or posting link |
| Posting ticket with both deltas | partial | partial | partial | Settlement ticket vs posted (`settlement-desk.tsx:518-601`); ledger legs (`integrity-desk.tsx:560-567`); no per-posting cash and ledger deltas |
| Sell for cash: both rise by the same amount | partial | partial | no | Sale preview names net and cash proceeds (`settlement-preview.ts:84-85,165-166`); receipt prints cents lines (`action-dialog.tsx:905-934`); no ledger leg |
| Settle a receivable: cash at Night, receivable falls | partial | partial | no | Receivables list with status (`contract-book.tsx:253-295`); buyer card (`buyer-card.tsx:82-114`); no Night settle point or cash-unchanged label |
| Draw a term loan with zero difference kept | partial | partial | no | Loan rows and detail (`finance-desk.tsx:809-843`); no posting preview |
| Probe an unbalanced entry | no | no | no | No probe exists in the desk |
| Export cash evidence | no | no | no | No export control in the desk |
| Choose a posting by plain description and day | partial | no | no | Postings print id, memo, day and phase (`integrity-desk.tsx:548-559`); no picker |
| Sale price bounded with unit and both deltas previewed | partial | partial | no | Sale wizard fields and settlement preview; no ledger delta |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- Reconciliation lives in the Integrity desk, not the Finance desk. The only side-by-side pair is the Money tab's `LedgerCard` (`integrity-desk.tsx:485-507`); the Finance desk shows a Cash chip beside Debt, NAV and the operating line (`finance-desk.tsx:981-986`) and a NAV residual (`:774-784,1298-1300`), never the ledger cash account.
- No "checked at" state. The difference is subtracted on every render from `ledger.cashOnHandCents - ledger.cashAccountCents` (`integrity-desk.tsx:1262-1265`); nothing says "last checked at posting #214" or turns amber between checks.
- No per-posting deltas or posting ticket. Postings show memo, day, phase and account legs (`integrity-desk.tsx:552-567`), but not cash before -> after and ledger before -> after, and a difference cannot be traced back to its posting.
- The difference is not pinned. The badge and sentence (`:495-507`) vanish when it returns to zero; the prompt wants it held until explained.
- No probe and no export. The card has neither the labelled unbalanced-entry probe nor a posting-by-posting cash-evidence table; the findings card can flag a difference but cannot export the ledger (`:933-1003,1933-1943`).
- A receivable is listed but not framed as "cash unchanged until Night". The table shows contract, buyer, due, amount and status (`contract-book.tsx:253-295`), and the buyer card shows the outstanding receivable (`buyer-card.tsx:82-114`); neither says when cash will move.
- The Night settlement is not a per-obligation receipt, and the card says so (`integrity-desk.tsx:572-579`); the sleep receipt shows only net and posting count (`day-clock.tsx:84-120`).
- Previews are not reconciling. The sale preview names net and cash proceeds (`settlement-preview.ts:84-85,165-166`) but no ledger leg; loan and fertilise forms have no posting preview.
- Because the invariant hub enforces ledger cash == finance cash on every tick (`invariants.ts:218-222,1168-1170`), a non-zero difference is a state defect, not a normal intraday risk. The UI should say that instead of implying cash can drift by a cent during the day.
- The trial balance leads with raw account ids in mono (`integrity-desk.tsx:528-536`); the prompt asks for plain words first and the field name one layer down.
- No first-sale empty state on the ledger card; it only has the not-published state when the slice is absent (`integrity-desk.tsx:479-482`).

## Proposed UX

- **Finance desk reconciliation strip**: three numbers - Cash on hand | Ledger cash | Difference - with a lock icon when equal and a "checked at: posting #214 / Night" label (amber between checks). It reads the same `LedgerDeskView` and never invents a second total. A "Open ledger" link goes to the Money tab.
- **Posting ticket**: click a posting to see debit and credit lines with the cash row and the ledger row highlighted, cash before -> after, ledger before -> after, the difference and "checked at: posting". A posting checked only at Night says so on its face.
- **Receivable card**: in the contract book, each receivable gets "Cash unchanged until Night - due day 40", its Night settle point and a Settle control that stays visible with its disabled reason.
- **Difference drawer**: a non-zero difference pins at the top of the Money tab with the exact posting when attributable, both values, the accounts involved and the next action; it never rounds away and is dismissed only after an explanation is written.
- **Labelled probe**: an "unbalanced entry" test on a practice snapshot that posts a deliberately unbalanced pair and shows the refusal with the account pair and the difference.
- **Cash evidence export**: a posting-by-posting table (day, posting, memo, accounts, cash delta, ledger delta, difference) as text the player can copy.
- **Night settlement card**: the batch's postings with a final equality line and day stamp, linked from the sleep receipt.
- **Primary flow**: notice the strip -> open a posting -> read both deltas -> advance to Night -> watch a receivable clear -> see the lock.
- **Empty state**: "No postings yet. Your first sale will open the reconciliation record."

## Data and server needs

- `LedgerDeskView` (`protocol.ts:1667-1677`) already carries cash, ledger cash, postings and trial balance; add per-posting cash and ledger deltas, or publish them from the posting legs (`integrity-desk.tsx:560-567` already lists the legs).
- Add `checkedAt` (posting id or Night day) and a difference attribution (posting id), so the strip never infers timing.
- Add a receivable settle projection: due day, status, "cash moves at Night" and the linked contract.
- Add Night settlement per-posting rows to `NightCloseView` (`protocol.ts:3769-3799` today has counts, revenue, expenses, net, events, notices and work orders).
- Add a probe route on a practice snapshot and an export route (or a pure client export of the published ledger); no engine recomputation in the UI.
- Publish an account-id to plain-name map; the trial balance currently prints raw ids.

## Accessibility

- Money is right-aligned with tabular figures, the currency symbol and cents always shown.
- The difference is text plus icon, never colour alone; positive, negative and zero each have a word.
- The posting table is keyboard navigable; Enter opens the ticket and Escape returns to the row.
- Reduced motion: the lock settles instantly; sound is opt-in and never the only channel.
- Plain words first - "cash on hand", "ledger cash" - with the field name one layer down.
- At 360 px the three numbers stack as labelled lines with the difference kept beside them and no horizontal overflow; Advance and Probe are 44 px targets, axe is clean, and the lock's accessible name is "cash equals ledger", matching the visible word.

## Player mental model and learnability

- **Prerequisites:** money can move now or later, and a ledger records every move.
- **Likely misconception:** a receivable has already raised cash. The card keeps cash unchanged and says "waiting for Night" until it settles.
- **First success:** a cash sale where both numbers move by the same amount and the difference stays zero.
- **Teaching order:** cash sale -> receivable -> Night clear -> term loan -> probe.
- **Safe practice:** the probe runs on a practice snapshot; a real posting is never unbalanced.

## Usability risks

- **A receivable is read as cash** - prevention: separate rows and a "not yet cash" label; recovery: open the receivable card.
- **A rounding difference is dismissed** - prevention: cents always shown and the difference pinned until zero or explained; recovery: the difference drawer.
- **A Night-only check is read as reconciled all day** - prevention: the strip states when it last checked; recovery: advance to Night.
- **Trust risk: a green strip that only checks at Night** - prevention: the "checked at" label and an amber state between checks; recovery: inspect the Night batch.
- **A missing ledger balance is read as zero** - prevention: the row says "unavailable - not zero"; recovery: open the account.
- **A disabled Settle has an invisible reason** - prevention: it stays visible with "settles at Night" on its face; recovery: advance to Night.
- **Dialog trap in the posting ticket** - prevention: Escape closes it, focus returns to the posting row, and a visible close button exists.
- **Mobile overflow in the posting table** - prevention: the table stacks to labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** alert - money is the one thing that must never drift.
- **During:** arithmetic attention as you compare the two numbers on each ticket.
- **After:** quiet satisfaction at a zero difference, or focused concern at a named mismatch.
- **Peak and ending:** the peak is catching the first difference; the ending is a signed day-close where both numbers agree.

## Juice and feedback moments

- **Posting reconciles** (level 1): the ticket settles with both equal numbers; reduced motion: instant; sound: none.
- **Difference found** (level 2): an amber card holds the two numbers and the posting id; reduced motion: static card; sound: one low note, opt-in.
- **Day close balanced** (level 3): the strip locks with the day stamp; reduced motion: static seal; sound: a quiet chime, opt-in.

## Open questions

- Should the strip show one ledger total, or a balance per account?
- How long should a difference stay pinned before the player may dismiss it?
- Is a Night-only check acceptable for a rated run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Cash, ledger cash and the difference are shown together after every posting.
- [ ] A receivable shows cash unchanged until its Night settlement.
- [ ] A difference names its posting and both values and cannot be rounded away.
- [ ] A posting checked only at Night is labelled as such.
- [ ] An unpublished ledger balance shows "unavailable", never zero.
- [ ] No raw posting id, account code, tool name or JSON appears on the strip or ticket; ids live only in the drawer and hover titles.
- [ ] Cash, ledger and the difference always share a row (or a stacked labelled group at 360 px), with cents shown.
- [ ] The ticket shows both deltas and the check timing before commitment, and a receipt with both deltas after.
- [ ] A receivable's cash row is explicitly unchanged until Night, and its Settle control says why it is disabled.
- [ ] A test names the reconciliation rule: one balanced posting leaves the difference at zero, and a receivable changes cash only at night close.

## Core dependencies (out of scope)

- Ledger postings, account balances and the Night finance settlement are engine authority (`ledger.ts`); the UI displays them and never recomputes cash.
- The invariant hub's ledger check is engine-owned (`invariants.ts:218-222,1168-1170`); the desk shows its verdict rather than a second opinion.
- Per-posting deltas, a checked-at stamp, the probe and the cash evidence route need server/engine publication; until then the UI keeps honest not-published labels.
- If the engine cannot produce a per-account balance, that row keeps an honest unavailable state.
