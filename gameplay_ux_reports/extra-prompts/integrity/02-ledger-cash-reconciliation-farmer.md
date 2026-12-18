# Ledger-cash reconciliation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the strongest evidence in the read views rather than the Finance desk. The Integrity desk Money tab and the run-evidence Money tab both place cash on hand, ledger cash and a `reconciled`/`difference $X` badge side by side (`src/_astro/src/components/game/integrity-desk.tsx:481-500`; `src/_astro/src/islands/RunDetail.tsx:988-1013`), and a non-zero difference is pinned as a named finding (`src/_astro/src/game/integrity-plan.ts:662-672`, rendered by `src/_astro/src/components/game/integrity-desk.tsx:1153-1224`). Postings list memo, day, phase and account legs (`integrity-desk.tsx:542-563`), and the Night receipt states that cash does not change between settlements (`src/_astro/src/components/game/day-clock.tsx:90-100`). What is absent is almost everything that makes the number *trustworthy in motion*: no "checked at" timing, no per-posting cash/ledger deltas, no posting ticket, no receivable card that says cash is untouched until Night, no difference drawer, no labelled probe, no cash-evidence export, and raw ids lead both the trial balance and the posting list.

## What the prompt asks for

- Cash on hand and ledger cash side by side before and after every posting, with the difference.
- A clear statement of when cash moves: a cash sale now; a receivable only at Night settlement.
- Deferred pay and term loans followed to their Night settle point.
- A strip that states when it last checked instead of implying all-day reconciliation.
- A seeded season producing a posting-by-posting evidence table, not a green badge.
- A difference pinned with its posting until explained, never rounded away.
- A posting ticket with accounts, debits, credits, cash delta and ledger delta.
- A receivable card with principal, due day, "waiting for Night" and cash explicitly untouched.
- A Night settlement card with a final equality line and day stamp.
- A labelled unbalanced-entry probe on a practice snapshot and a cash-evidence export.
- Posting picker by plain description and day, never a raw posting id; sale price with unit and both deltas previewed before commit.
- Cents always shown, tabular figures, an "unavailable" state for unpublished balances, Escape/focus return, and 360 px stacked rows.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog` Integrity desk; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash, ledger cash and difference shown together | yes | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:481-500`; `src/_astro/src/islands/RunDetail.tsx:988-1013` |
| Difference recomputed from published values | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:1261-1264`; `src/_astro/src/islands/RunDetail.tsx:809-812` |
| Difference pinned as a named finding | yes | no | no | `src/_astro/src/game/integrity-plan.ts:662-672`; `src/_astro/src/components/game/integrity-desk.tsx:1153-1224` |
| Strip states when it last checked | no | no | no | No `checkedAt` field in `src/_elysia/app/src/protocol.ts:1836-1846` or `:810-818` |
| Trial balance with accounts and balances | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:502-535`; raw `accountId` at `:526` |
| Postings with day, phase and account legs | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:542-563`; `src/_elysia/app/src/protocol.ts:1822-1829` |
| Per-posting cash and ledger deltas before/after | no | no | no | `src/_astro/src/components/game/action-dialog.tsx:1011-1022` only when exact keys are published |
| Posting ticket with debit/credit lines | no | no | no | No ticket component; legs are printed as one mono line (`integrity-desk.tsx:554-561`) |
| Cash sale moves both numbers | partial | partial | no | `src/_astro/src/components/game/action-dialog.tsx:1086,1158` shows net/cash when published; no ledger leg |
| Receivable shown with cash untouched until Night | no | no | no | `src/_astro/src/components/game/contract-book.tsx:303-393` describes a receivable but never labels cash unchanged |
| Term loan / deferred pay tie-out | partial | no | no | Lender pledge card `src/_astro/src/components/game/integrity-desk.tsx:597-695`; no posting preview |
| Night settlement explained | partial | partial | no | `src/_astro/src/components/game/integrity-desk.tsx:566-573`; `src/_astro/src/components/game/day-clock.tsx:90-100` |
| Closed-period state on the ledger | partial | partial | partial | `closed` / `closedAtTick` badge (`integrity-desk.tsx:466-470`; `RunDetail.tsx:982-986`) |
| Labelled unbalanced-entry probe | no | no | no | Probe families are dry-run/replay/alias/phase-lock/batch/gate (`src/_astro/src/game/integrity-plan.ts:347-378`); no ledger probe |
| Cash-evidence export | no | no | no | "Report" copies a finding to the clipboard (`integrity-desk.tsx:1298-1304`); no posting table export |
| Unavailable balance shown as "unavailable" | partial | partial | no | `src/_astro/src/game/format.ts:57-58`; whole-slice "Not published" at `integrity-desk.tsx:473-476` |

## Gaps

- **Reconciliation lives in the Integrity desk, not the Finance desk.** The Money tab's `LedgerCard` is the only side-by-side pair (`src/_astro/src/components/game/integrity-desk.tsx:450-595`); Office KPIs publish only Cash, Debt and NAV (`src/_astro/src/components/game/office-dialog.tsx:317-321`). There is no Finance-desk strip.
- **No "checked at" state.** `cashDifference` is recomputed on every render (`integrity-desk.tsx:1261-1264`; `RunDetail.tsx:809-812`) from `cashOnHandCents − cashAccountCents`; neither `LedgerDeskView` (`src/_elysia/app/src/protocol.ts:1836-1846`) nor `RunLedgerView` (`:810-818`) carries a check timestamp, so the UI cannot honestly say when the equality was established.
- **No per-posting deltas or ticket.** `LedgerPostingView` carries id, memo, day, phase, tick and entries (`src/_elysia/app/src/protocol.ts:1822-1829`); the desk renders those legs as a single mono line (`integrity-desk.tsx:554-561`). Cash before → after and ledger before → after are never published together, so a difference cannot be traced to its posting.
- **The difference is pinned only as a finding, not tied to a posting.** `probeFindings` names the amount but not the posting (`src/_astro/src/game/integrity-plan.ts:662-672`); the findings card acknowledges and copies it (`integrity-desk.tsx:1287-1305`). There is no drawer with both values, the accounts and the next action.
- **A receivable is listed but not framed as "cash unchanged until Night".** The receivables tab shows amount, due day and total (`src/_astro/src/components/game/contract-book.tsx:309-393`) and explains "a receivable is cash the buyer still owes" (`:393`), but no row says when cash will move and no Settle control explains why it is disabled.
- **Night is explicitly not a per-obligation receipt.** The desk says so (`integrity-desk.tsx:566-573`); the sleep receipt shows net and posting count only (`src/_astro/src/components/game/day-clock.tsx:90-100`).
- **No probe and no export.** The "Try it" drawer's probe families (`integrity-desk.tsx:1926-1950`) are dry-run, replay, alias, phase-lock, batch and gate (`src/_astro/src/game/integrity-plan.ts:347-378`); none probes an unbalanced ledger entry, and there is no posting-by-posting cash table.
- **Raw ids lead both tables.** The trial balance uses `accountId` as the row header (`integrity-desk.tsx:522-527`) and postings lead with `posting.id` (`:548`), contrary to the prompt's plain-words-first rule.
- **The difference is derived client-side, and the engine publishes no per-boundary verdict.** `BoundaryCard` says tool commit, Night tick and reload publish no pass rows (`integrity-desk.tsx:280-319`), so a green "reconciled" badge is an identity check, not a proven posting-by-posting audit.

## Proposed UX

- **Finance-desk reconciliation strip:** three numbers — Cash on hand | Ledger cash | Difference — with a lock icon when equal and "checked at: posting #214 / Night", amber between checks. Reuse the published `LedgerDeskView`; never invent a second total.
- **Posting ticket:** click a posting to see debit and credit lines with the cash row and ledger row highlighted, cash before → after, ledger before → after, the difference and "checked at: posting". A posting checked only at Night says so on its face. A refused posting keeps its ticket in the journal.
- **Receivable card (reuse Contract book):** each receivable gets "Cash unchanged until Night — due day 40" and a Settle control that stays visible with "settles at Night" on its face; the Night card shows the clearing into cash.
- **Difference drawer:** a non-zero difference pins at the top of the Money tab with the attributed posting when known, both values, the accounts and the next action; it never rounds away and is dismissed only after an explanation is written. Reuse `FindingsCard`'s acknowledge/report flow, but attach the posting.
- **Labelled probe and export:** an "unbalanced entry" test on a practice snapshot posts a deliberately unbalanced pair and shows the refusal with account pair and difference; a cash-evidence export gives a posting-by-posting table (day, posting in words, accounts, cash delta, ledger delta, difference) as copyable text.
- **Empty state:** "No postings yet. Your first sale will open the reconciliation record."
- **AI cockpit:** brief job rows with cash delta beside ledger delta; no green badge without the published check timing.

## Data and server needs

- `LedgerDeskView` (`src/_elysia/app/src/protocol.ts:1836-1846`) and `RunLedgerView` (`:810-818`) already carry the two balances; add `checkedAt` (posting id or Night day), a difference attribution posting id, and per-posting `cashBefore/AfterCents` and `ledgerBefore/AfterCents`.
- Publish a receivable settle projection: due day, status, "cash moves at Night", linked contract, and a disabled Settle reason.
- Add Night settlement per-posting rows to `NightCloseView` (`src/_elysia/app/src/protocol.ts:4278`); today it carries counts, revenue, expenses, net, events and notices.
- Add a probe route on a practice snapshot and an export route (or a pure client export of published postings); the UI must not recompute cash.
- Publish an account-id → plain-name map; the trial balance currently prints raw ids (`integrity-desk.tsx:526`).
- Privacy: no personal data; ids live one layer down as the prompt requires.

## Accessibility

- Money is right-aligned with tabular figures, currency symbol and cents always shown (`src/_astro/src/game/format.ts:66-71`).
- The difference is text plus icon, never colour alone; positive, negative and zero each have a word.
- The posting table is keyboard navigable; Enter opens the ticket and Escape returns to the row.
- Reduced motion: the lock settles instantly; sound is opt-in and never the only channel.
- Plain words first — "cash on hand", "ledger cash" — with the field name one layer down.
- At 360 px the three numbers stack as labelled lines with the difference kept beside them and no horizontal overflow; Advance and Probe are 44 px targets; axe is clean, and the lock's accessible name is "cash equals ledger", matching the visible word.

## Player mental model and learnability

- **Prerequisites:** money can move now or later, and a ledger records every move.
- **Likely misconception:** a receivable has already raised cash. The card keeps cash unchanged and says "waiting for Night" until it settles — currently absent, so the misconception is uncorrected.
- **First success:** a cash sale where both numbers move by the same amount and the difference stays zero.
- **Teaching order:** cash sale → receivable → Night clear → term loan → probe.
- **Safe practice:** the probe runs on a practice snapshot; a real posting is never unbalanced.

## Usability risks

- **A receivable is read as cash** — prevention: separate rows and a "not yet cash" label; recovery: open the receivable card.
- **A rounding difference is dismissed** — prevention: cents always shown and the difference pinned until zero or explained; recovery: the difference drawer.
- **A Night-only check is read as reconciled all day** — prevention: a "checked at" label and amber state between checks; recovery: advance to Night.
- **Trust risk: a green strip that only checks at Night** — prevention: the check-timing label and an amber state; recovery: inspect the Night batch. Today's badge has no timing at all (`integrity-desk.tsx:489-495`).
- **A missing ledger balance read as zero** — prevention: "unavailable — not zero" (`src/_astro/src/game/format.ts:57-58`); recovery: open the account.
- **A disabled Settle with an invisible reason** — prevention: it stays visible with "settles at Night" on its face; recovery: advance to Night.
- **Dialog trap in the posting ticket** — prevention: Escape closes it, focus returns to the row, and a visible close button exists.
- **Mobile overflow in the posting table** — prevention: stack to labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** alert — money is the one thing that must never drift.
- **During:** arithmetic attention as you compare the two numbers on each ticket.
- **After:** quiet satisfaction at a zero difference, or focused concern at a named mismatch.
- **Peak and ending:** the peak is catching the first difference; the ending is a signed day-close where both numbers agree. Keep decision surfaces calm (level 1); the "difference found" card may reach level 2.

## Juice and feedback moments

- **Posting reconciles** (level 1): the ticket settles with both equal numbers; reduced motion: instant; sound: none.
- **Difference found** (level 2): an amber card holds the two numbers and the posting; reduced motion: static card; sound: one low note, opt-in.
- **Day close balanced** (level 3 — rare, earned, end-of-day): the strip locks with the day stamp; reduced motion: static seal; sound: quiet chime, opt-in.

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

- Ledger postings, account balances and the Night finance settlement are engine authority (`src/farmbench`); the UI displays them and never recomputes cash.
- The invariant hub's ledger check is engine-owned; the desk shows its verdict rather than a second opinion.
- The "checked at" stamp, per-posting deltas, the probe and the cash-evidence route need server/engine publication; until then the UI keeps honest not-published labels (`src/_astro/src/game/format.ts:57-58`).
- If the engine cannot produce a per-account balance, that row keeps an honest unavailable state.
