# Closed-period ledger integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, at the state-display level. The Integrity desk Money tab and the run-evidence Money tab both show a period status badge — "open period" or "closed at tick N" — beside a `ledger balanced` badge and posting count (`src/_astro/src/components/game/integrity-desk.tsx:463-471`; `src/_astro/src/islands/RunDetail.tsx:977-986`), and postings carry entry directions (`src/_elysia/app/src/protocol.ts:1822-1829`, rendered at `integrity-desk.tsx:554-561`). The outcome banner even has calm phase-closed copy ("This phase is closed for changes…" — `src/_astro/src/components/game/outcome-banner.tsx:266-280`). But there is no Close period dialog with range/count/total preview, no trial balance with debit and credit columns plus a difference row, no unbalanced-entry or post-close probe, no reversal path into an open period, and no export. `BoundaryCard` explicitly says commit, Night tick and reload publish no pass rows (`integrity-desk.tsx:280-319`), so the current closed badge is a reported state, not a proven seal.

## What the prompt asks for

- Accounts list with name, type and current balance; a trial balance with total debits, total credits and a difference row.
- Every posting checks debits equal credits before mutating anything.
- Trial balance derived from postings the player can inspect.
- Close-period dialog naming range, posting count, total and "no postings accepted after close" before Seal.
- A sealed badge with period number, close day and posting count at close.
- Unbalanced posting refused with both totals; post-close mutation blocked with the period named.
- Labelled probes on a practice ledger for unbalanced and post-close entries.
- Reversal of a posting into an open period, linked to the original.
- Trial balance export with accounts, debits, credits and difference.
- Money tabular and right-aligned, difference icon + word, keyboard table with focus return, 360 px stacked trial balance and 44 px targets.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen` Integrity/Finance desk; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Period status shown (open/closed at tick) | yes | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:466-470`; `src/_astro/src/islands/RunDetail.tsx:982-986` |
| Ledger balanced badge and posting count | yes | partial | partial | `src/_astro/src/islands/RunDetail.tsx:977-981`; `src/_elysia/app/src/protocol.ts:814-817` |
| Accounts with name, type and balance | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:502-535` (account id, type, balance) |
| Trial balance with debits, credits and difference | no | no | no | Only per-account balances are shown (`integrity-desk.tsx:519-533`); no totals/difference row |
| Postings with debit/credit directions | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:554-561`; `src/_elysia/app/src/protocol.ts:1822-1829` |
| Close-period dialog and preview | no | no | no | No close control in `integrity-desk.tsx:1343-1919` |
| Seal receipt with day, count and total | no | no | no | Badge only (`integrity-desk.tsx:466-470`); no receipt |
| Unbalanced-entry probe with both totals | no | no | no | `PROBE_FAMILIES` has gate/phase-lock but no balance probe (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Post-close probe naming the closed period | no | no | no | No such probe; nearest copy is `src/_astro/src/components/game/outcome-banner.tsx:266-280` |
| Reversal into an open period | no | no | no | No reversal control in the posting list (`integrity-desk.tsx:542-563`) |
| Trial balance export | no | no | no | "Report" copies a finding (`integrity-desk.tsx:1298-1304`); no balance export |
| Boundary verdict published | no | no | no | `src/_astro/src/components/game/integrity-desk.tsx:280-319` says not published |
| Cash vs ledger difference shown | yes | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:481-500`; `src/_astro/src/islands/RunDetail.tsx:988-1013` |
| Unknown/unavailable period status | no | no | no | No third state; `src/_astro/src/game/format.ts:57-58` provides the vocabulary but it is unused here |

## Gaps

- **No close dialog.** The ledger card is read-only (`src/_astro/src/components/game/integrity-desk.tsx:450-595`); there is no "Close period" action, no range/count/total preview and no "no postings accepted after close" warning before a Seal button.
- **The trial balance is a balance list, not a trial balance.** It shows account id, type and balance (`integrity-desk.tsx:519-533`) with no total debits, total credits or difference row. The prompt's "difference row labelled balanced/out by $X" has no owner.
- **Postings show directions but no balance verdict per posting.** Legs print as `accountId direction money` in one mono line (`integrity-desk.tsx:554-561`); there is no "balanced" verdict on the posting detail.
- **No probes.** `PROBE_FAMILIES` offers dry-run, replay, alias, phase-lock, batch and gate (`src/_astro/src/game/integrity-plan.ts:347-378`); the "Try it" drawer builds one card per family (`integrity-desk.tsx:1931-1949`). None submits an unbalanced entry or a post-close entry, so the player cannot see the guard refuse.
- **No correction path.** There is no reversal control linked to an original posting (`integrity-desk.tsx:542-563`), so "correction reaches a sealed period only by an explicit reversal" cannot be shown.
- **No export.** The only copy action writes a finding to the clipboard (`integrity-desk.tsx:1298-1304`).
- **A closed badge is not a proven seal.** `BoundaryCard` says tool commit, Night tick and reload publish no pass rows and the invalid-order probe is unavailable (`integrity-desk.tsx:275-317`); the `BalanceCard` equivalent only prints a boolean from the wire (`src/_elysia/app/src/protocol.ts:815`).
- **Raw account ids lead.** The trial balance row header is `row.accountId` in mono (`integrity-desk.tsx:522-527`), contrary to plain-words-first.

## Proposed UX

- **Ledger and trial balance (reuse Integrity desk Money tab):** accounts list with plain names first, type and balance; add total debits, total credits and a labelled difference row ("balanced" or "out by $X"). Every total drills down to the postings it came from.
- **Posting detail (reuse the evidence drawer):** each line shows account, debit or credit in words, and a balance verdict; a refused unbalanced posting stays in the journal with its lines and can be reopened.
- **Close period dialog (reuse the action dialog's preview → receipt):** before Seal, show period range, posting count, debits, credits and difference, plus "no postings will be accepted after close". After, keep a seal receipt with close day, posting count, balanced total and a link to the trial balance.
- **Labelled probes (reuse "Try it"):** an "unbalanced entry" test on a practice ledger returns "Posting refused: debits $100.00 do not equal credits $90.00. Nothing was posted."; a "post-close entry" test returns "Period 1 is closed. This posting was not accepted." with the period named. No silent no-op.
- **Reversal action:** a posting detail can reverse into an open period (picker of open periods) with mirrored lines linked to the original; sealed periods offer no edit.
- **Empty state:** "No postings yet. Your first sale will open the ledger."
- **Export:** trial balance (accounts, debits, credits, difference) as copyable text.
- **AI cockpit:** brief posting rows with their balance check; no green badge without a published verdict.

## Data and server needs

- Extend `LedgerDeskView` / `RunLedgerView` (`src/_elysia/app/src/protocol.ts:1836-1846,810-818`) with `totalDebitsCents`, `totalCreditsCents`, `differenceCents`, `periodRange` and `postingCountAtClose`.
- Publish a per-posting balance verdict and plain account names; `LedgerPostingView` currently carries id, memo, day, phase, tick and entries with direction (`protocol.ts:1822-1829`).
- Add a close-period action with a preview and a sealed receipt, plus practice probes for unbalanced and post-close entries; the UI never re-sums in secret.
- Add a reversal route with open-period picker and a link to the original posting.
- Publish an `unavailable` period status with a reason rather than defaulting to "open".
- Privacy: no personal data; account names replace raw ids in the first layer.

## Accessibility

- Money is tabular and right-aligned; debits and credits are labelled in words, not just columns (`src/_astro/src/game/format.ts:66-71`).
- The difference is text plus icon, never colour alone; balanced and out-by each have a word.
- The posting table is keyboard navigable; Enter opens a posting, the close dialog confirms with Cmd/Ctrl+Enter, Escape closes it back to the ledger.
- Reduced motion: the seal stamps without a flourish; sound is opt-in and never the only channel.
- Plain words — "balanced", "closed" — before "double-entry" and "trial balance".
- At 360 px the trial balance stacks account over debit and credit with the difference pinned below, no horizontal scroll; Seal and the probes are 44 px targets; axe is clean.

## Player mental model and learnability

- **Prerequisites:** the student knows every debit has a matching credit and that a period can be closed.
- **Likely misconception:** closing a period only hides it. The dialog says it seals it, and the post-close probe shows the refusal; today neither exists.
- **First success:** one balanced posting that lands with equal totals.
- **Teaching order:** accounts → posting → trial balance → close → unbalanced probe → post-close probe.
- **Safe practice:** both probes run on a practice ledger; the live books are never unbalanced.

## Usability risks

- **A closed period silently accepts a posting** — prevention: seal and post-close probe; recovery: reverse in the open period.
- **An unbalanced posting is accepted** — prevention: pre-check on every posting; recovery: file the finding.
- **The trial balance does not match the postings** — prevention: every total drills down to its rows; recovery: inspect the posting list.
- **Trust risk: a closed badge with no guard** — prevention: the probe demonstrates refusal; recovery: report the open door. Today no probe exists and `BoundaryCard` admits no verdicts are published.
- **Seal is disabled with no visible reason** — prevention: reason line under it ("3 postings still unbalanced") with a link to the offending posting; recovery: fix the lines.
- **A missing period status reads as open** — prevention: "unavailable" is its own word with a caution (`src/_astro/src/game/format.ts:57-58`); recovery: re-read the status from the ledger.

## Emotional experience and pacing

- **Before:** orderly — books are meant to balance.
- **During:** careful line-by-line attention; decision surfaces stay at level 1.
- **After:** finality when the seal lands and the late posting is refused.
- **Peak and ending:** the peak is the seal plus the blocked probe; the ending is a signed trial balance.

## Juice and feedback moments

- **Posting balances** (level 1): the debit and credit rows align; reduced motion: instant; sound: none.
- **Period closed** (level 2): the seal stamps the period and day; reduced motion: static seal; sound: one soft note, opt-in.
- **Post-close probe blocked** (level 2): a firm refusal card; reduced motion: static; sound: none.

## Open questions

- How long should a period be — a season, a month, a Night?
- Should students close periods at all, or only the operator?
- After a close, what is the clearest correction path — a reversal or a new period?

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

- Ledger posting, trial balance and period close are engine authority (`src/farmbench`); the UI displays them and never re-sums in secret.
- The closed-period guard belongs to the ledger; the desk shows its verdict rather than assuming a seal.
- The close dialog, balance totals, reversal and practice probes need server publication; today the boundary path honestly says no verdicts are published (`src/_astro/src/components/game/integrity-desk.tsx:280-319`).
- If a period's status is not published, the badge keeps an honest unavailable state.
