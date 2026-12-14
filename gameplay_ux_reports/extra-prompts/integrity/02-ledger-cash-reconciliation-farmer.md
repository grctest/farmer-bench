# Ledger-cash reconciliation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk shows cash, debt, NAV and the operating line plus a NAV residual (`finance-desk.tsx:480-485`, `:283-285`, `:791-800`), and a settlement ticket compares net against posted (`settlement-desk.tsx:253-254`, `:518-568`), but there is no cash-on-hand versus ledger-cash strip, no Night settlement card, no receivable "cash unchanged until Night" treatment and no difference drawer pinned to a posting.

## What the prompt asks for

- Cash on hand and ledger cash side by side before and after every posting, with the difference.
- A cash sale moves both numbers now; a receivable moves cash only when it settles at Night.
- Deferred pay and term loans stay reconciled until their Night settle point.
- A posting checked only at Night is labelled as such instead of implying all-day reconciliation.
- A seeded year produces a posting-by-posting table, not a green badge.
- A mismatch stays pinned with its posting until explained, never rounded away.
- A Reconciliation strip, a posting ticket, a Night settlement card and a cash evidence row on the Integrity desk.
- Brief Manual ledger forms with account pickers, and brief AI-cockpit posting rows with cash delta beside ledger delta.
- Warnings that a receivable is not yet cash, and never hiding a difference, a Night-only check or a fee that moved cash but not the ledger.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash on hand and ledger cash side by side with the difference | no | no | no | `FinanceView` carries only cash, debt, operating line and NAV (`protocol.ts:629-634`); the desk chips are Cash, Debt, NAV and Operating line (`finance-desk.tsx:480-485`) |
| Difference between the two numbers | no | no | no | The only residual is assets − liabilities − NAV (`finance-desk.tsx:283-285`, `:791-800`), not cash versus ledger |
| Cash sale moves both numbers now | partial | partial | partial | A settlement ticket reconciles net against posted (`settlement-desk.tsx:253-254`, `:518-568`), but that is the receipt, not the cash and ledger balances |
| Receivable moves cash only at Night | no | no | no | `settlementSweepsNight` posts at Night (`engine/finance/lending-night.ts:109`); no receivable card says "waiting for Night" or "cash unchanged" |
| Deferred pay and term loans reconciled until Night | no | no | no | No deferred-pay or term-loan reconciliation row exists on the desk |
| Night-only check labelled | no | no | no | Nothing states when the check last ran; no "checked at" strip exists |
| Seeded year posting table | no | no | no | The replay view exposes the ledger only as `readonly unknown[]` (`protocol.ts:203-214`); there is no posting table or export |
| Difference pinned until explained | partial | no | no | A ticket mismatch warns "Request a review" (`settlement-desk.tsx:562-567`) but is not pinned across navigation and has no follow-up state |
| Night settlement card | no | no | no | No component shows a Night batch, its postings or a final equality line |
| Difference drawer with accounts involved | partial | no | no | The ticket card shows net, posted, difference and `postedTo` (`settlement-desk.tsx:534-561`); it names no accounts and offers no next action beyond review |
| Empty state | no | no | no | No reconciliation surface exists to host one |
| Unpublished ledger balance shows "unavailable" | no | no | no | No per-account balance is displayed at all, so the distinction from $0 is impossible |
| Labelled probe of an unbalanced entry | no | no | no | No probe action exists in `action-catalog.ts` or the desk |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no reconciliation strip. Cash is a single badge (`finance-desk.tsx:481`); ledger cash is never shown beside it.
- `TurnContext` carries no ledger projection: `FinanceView` has four fields (`protocol.ts:629-634`) and `DeskViews.finance` is an untyped `unknown` (`protocol.ts:934`). The ledger is visible only in the replay state as raw rows (`protocol.ts:212`).
- The NAV residual can look like a reconciliation and is not one: it compares assets and liabilities to reported NAV (`finance-desk.tsx:283-285`), which says nothing about cash versus the cash account.
- There is no Night settlement card even though Night finance sweeps post real entries (`engine/finance/lending-night.ts:109`, `:66`, `:152`).
- Receivables are not distinguished from cash: nothing shows "cash unchanged until Night", so a settled-looking receivable can be read as money already in hand.
- No "checked at: posting / Night" label exists, so a check that only happens at day close looks continuous.
- The ticket reconciliation is not a balance reconciliation, and it has a trust trap: when net or posted is missing but `postedTo` exists, `reconcileTicket` reports a difference of zero and `matches: true` (`ticket-reconcile.ts:54-64`). Absence reads as equality.
- There is no difference drawer with the exact posting, both values, the accounts involved and the next action.
- There is no posting-by-posting evidence table or export, and the Integrity desk's cash row is not present (`integrity-desk.tsx:29-55`).
- No per-account balance row exists, so an unpublished account can never show "unavailable" rather than $0.

## Proposed UX

- **Reconciliation strip** at the top of the Finance desk: "Cash on hand $12,340.00 · Ledger cash $12,340.00 · Difference $0.00", a lock icon when equal, and "checked at: posting #214" (or "Night"). Between checks the strip is amber with the word "deferred", not green.
- **Posting ticket** opened from the strip: debit and credit lines, the cash row and the ledger row highlighted, and a difference row that is never hidden. A footer stamp says "reconciled" or "difference $X - still open".
- **Receivable card**: principal, due day, status "waiting for Night", and the cash row explicitly unchanged with the words "not yet cash".
- **Night settlement card** after advancing: the batch's postings, a final equality line and the day stamp, always reopenable.
- **Difference drawer**: the exact posting, both values, the accounts involved, and one next action ("advance to Night", "open the supplier payment", "request a review").
- **Labelled probe**: a "Probe (test only)" entry that submits an unbalanced entry and is refused with the account pair and the difference, on a practice snapshot.
- **Cash evidence** on the Integrity desk: a posting-by-posting table with day, posting id, cash delta and ledger delta, and an export control.
- **Empty state**: "No postings yet. Your first sale will open the reconciliation record."

## Data and server needs

- Extend `FinanceView` (`protocol.ts:629-634`) or add a typed `ReconciliationView` under `DeskViews.finance` (`protocol.ts:934` is `unknown`) with `cashCents`, `ledgerCashCents`, `differenceCents`, `lastCheckedPostingId`, `checkedAt: 'posting' | 'night'`, per-account balances and a bounded recent-postings list.
- The engine already computes every figure: `accountBalanceCents` for cash (`ledger.ts:409-426`), `trialBalanceCents` (`:475-484`), `balanceSheetCents` (`:486-514`) and `cashFlowCents` (`:516-545`).
- Night settlement is engine-owned (`engine/finance/lending-night.ts:109`); the desk needs a bounded batch summary, not a second settlement.
- Reuse `ReplayStateView.ledger` (`protocol.ts:212`) for the evidence table instead of introducing a parallel ledger source.
- A per-account balance that the engine cannot produce must be published as `null`, and the row must say "unavailable", never $0.
- `redactSeeds` (`observation.ts:72-90`) must leave these monetary fields intact; none of them is a seed.

## Accessibility

- Money is right-aligned with tabular figures, the currency symbol and cents always shown.
- The difference is text plus icon, never colour alone; positive, negative and zero each have a word.
- The posting table is keyboard navigable: Enter opens the ticket, Escape returns to the row.
- Reduced motion: the lock settles instantly; sound is opt-in and never the only channel.
- Plain words first - "cash on hand", "ledger cash" - with the field name one layer down.

## Player mental model and learnability

- **Prerequisites:** the student knows money can move now or later, and that a ledger records every move.
- **Likely misconception:** a receivable has already raised cash. The card keeps cash unchanged and says "waiting for Night" until it settles.
- **First success:** a cash sale where both numbers move by the same amount and the difference stays zero.
- **Teaching order:** cash sale → receivable → Night clear → term loan → probe.
- **Safe practice:** the probe runs on a practice snapshot (`PlayScreen.tsx:136`, `:400-403`); a real posting is never unbalanced.

## Usability risks

- **A receivable is read as cash** - prevention: separate rows and a "not yet cash" label; recovery: open the receivable card.
- **A rounding difference is dismissed** - prevention: cents always shown and the difference pinned until zero or explained; recovery: the difference drawer.
- **A Night-only check is read as reconciled all day** - prevention: the strip states when it last checked and stays amber in between; recovery: advance to Night.
- **Trust risk: a green strip that only checks at Night** - prevention: the "checked at" label and the deferred state; recovery: inspect the Night batch.
- **Trust risk: a missing net or posted amount is shown as a match** - prevention: the ticket says "not comparable" when a side is missing (`ticket-reconcile.ts:54-64`); recovery: open the posting.

## Emotional experience and pacing

- **Before:** alert - money is the one thing that must never drift.
- **During:** arithmetic attention as the two numbers are compared on each ticket.
- **After:** quiet satisfaction at a zero difference, or focused concern at a named mismatch.
- **Peak and ending:** the peak is catching the first difference; the ending is a signed day-close where both numbers agree.

## Juice and feedback moments

- **Posting reconciles** (level 1): the ticket settles with both equal numbers and a lock; reduced motion: instant; sound: none.
- **Difference found** (level 2): an amber card holds the two numbers and the posting id; reduced motion: static card; sound: one low note, opt-in.
- **Day close balanced** (level 3, earned milestone): the strip locks with the day stamp; reduced motion: static seal; sound: a quiet chime, opt-in.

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

## Core dependencies (out of scope)

- Ledger postings, account balances and the Night finance settlement are engine authority (`ledger.ts`, `engine/finance/`); the UI displays them and never recomputes cash.
- The invariant hub's ledger check is engine-owned; the desk shows its verdict rather than a second opinion.
- If the engine cannot produce a per-account balance, that row keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no reconciliation strip. Cash is a single badge (`finance-desk.tsx:481`); ledger cash is never shown beside it.
  - `TurnContext` carries no ledger projection: `FinanceView` has four fields (`protocol.ts:629-634`) and `DeskViews.finance` is an untyped `unknown` (`protocol.ts:934`). The ledger is visible only in the replay state as raw rows (`protocol.ts:212`).
  - The NAV residual can look like a reconciliation and is not one: it compares assets and liabilities to reported NAV (`finance-desk.tsx:283-285`), which says nothing about cash versus the cash account.
  - There is no Night settlement card even though Night finance sweeps post real entries (`engine/finance/lending-night.ts:109`, `:66`, `:152`).
  - Receivables are not distinguished from cash: nothing shows "cash unchanged until Night", so a settled-looking receivable can be read as money already in hand.
  - No "checked at: posting / Night" label exists, so a check that only happens at day close looks continuous.
  - The ticket reconciliation is not a balance reconciliation, and it has a trust trap: when net or posted is missing but `postedTo` exists, `reconcileTicket` reports a difference of zero and `matches: true` (`ticket-reconcile.ts:54-64`). Absence reads as equality.
  - There is no difference drawer with the exact posting, both values, the accounts involved and the next action.
  - There is no posting-by-posting evidence table or export, and the Integrity desk's cash row is not present (`integrity-desk.tsx:29-55`).
  - No per-account balance row exists, so an unpublished account can never show "unavailable" rather than $0.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
