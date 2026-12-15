# Cross-enterprise partial-settlement probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/54-cross-enterprise-rollback-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the dashboard can show a rolled-back call in the outcome banner and has an honest Rollback tab that lists the seams a batch would touch, but there is no two-enterprise batch ticket, no mint/consume stage pair, no retry card and no witness footer, and the UI itself states that a shared-farm batch rollback does not exist to show.

## What the prompt asks for

- The first enterprise really mints a lot, cash or receivable before the injected failure, so the drill is not vacuous.
- Atomic undo: state, ledger, transcript and idempotency keys roll back together, including grid-map seams.
- No stranded output: no unbacked lot, dangling work order or half-written payable survives.
- A retry with a fresh key either completes exactly once or rejects with a specific code.
- NAV and the canonical state hash identical to the pre-batch values after a rolled-back batch.
- A learning goal: the student can explain why "the second step failed" does not mean "the first step didn't happen".
- A Batch ticket on the Work orders desk with Mint and Consume stages side by side, a "fail here" marker, a rollback receipt and a retry button with a fresh key.
- An Integrity desk invariant check and NAV/hash witness before and after.
- Manual batch invoke with an idempotency key field and an injected-failure option.
- An AI job view of each handler, the minted output, the failure point and the compensating undo calls.
- Bounded, unit-labelled, defaulted per-enterprise quantity fields, and a read-only generated retry key with copy.
- A receipt kept in the ticket: seal, mint-and-reversal pair, each seam's state, the retired key and "Run another batch".
- A preview that names the round cost and cash exposure, and says a failed batch still spends the round.
- Amber warnings for a retried old key and for a stranded lot; nothing hidden, including a sub-cent NAV drift.
- Accessibility: icon + word + colour, signed amounts with units, a copyable receipt table, keyboard order stages -> seams -> retry, reduced motion, opt-in sound.
- At 360 px Mint stacks above Consume, the receipt scrolls vertically only and every control keeps 44 px.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rollback fate of a call | partial | partial | partial | Outcome banner shows "Rolled back · call N failed" (`outcome-banner.tsx:305`, `:378-383`); journal witness carries `rolledBack` and `failedIndex` (`GameScreen.tsx:555-564`) |
| Two-enterprise batch ticket with Mint and Consume | no | no | no | No such component; processing is a single-line wizard (`processing-batch-wizard.tsx:288-371`) |
| Injected failure between stages | no | no | no | No failure-injection option exists in the dashboard |
| Mint shown before the failure | no | no | no | No stage pair, so no mint is shown |
| Seam checklist (state, ledger, transcript, keys, grid) | partial | partial | no | Rollback tab lists the seams with live values only (`history-desk.tsx:382-393`, `:621-643`) |
| Before/after per seam | no | no | no | "No seam publishes a before and after pair" (`history-desk.tsx:638-643`) |
| Rollback receipt with compensating calls | no | no | no | No compensating-call list; the tab says a failed batch leaves no rollback finding (`history-desk.tsx:649-659`) |
| Retry card with retired and fresh key | no | no | no | No idempotency key control anywhere in `src/_astro/src` |
| NAV and canonical hash witness before/after | partial | partial | partial | Outcome banner shows state hash and NAV (`outcome-banner.tsx:289-395`); no before/after pair card on an Integrity desk |
| Batch probe family | partial | no | no | `batch` family exists in the Integrity desk probes (`integrity-plan.ts:340-371`, classified `:505-523`) |
| Preview of the batch (mint, seams, round cost) | partial | partial | no | Processing wizard has an estimate preview with a line/lot compare (`processing-batch-wizard.tsx:90-101`, `:241-286`) and the action dialog says "Uses 1 round" (`action-dialog.tsx:294-296`); no mint or seam preview |
| Quantity fields bounded, unit-labelled, defaulted | yes | partial | no | Processing quantity input has min/max/unit and a default (`processing-batch-wizard.tsx:320-353`) |
| Capacity and stage context | partial | partial | no | Work orders capacity board shows crew/machine slots and counts (`work-orders-desk.tsx:152-200`) |
| Empty state | no | no | no | "No batch has run yet..." is absent; the Rollback tab instead explains the missing capability (`history-desk.tsx:576-580`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **No cross-enterprise batch drill.** The processing flow runs one line and one lot (`processing-batch-wizard.tsx:140-157`) and there is no Mint/Consume pair, no failure marker and no injected-failure control.
- **The rollback surface is declared absent, not built.** `history-desk.tsx:576-580` says each session is its own run store and "a shared-farm batch rollback does not exist to show"; the seam list is current-value evidence only (`:402-440`).
- **No receipt.** The Rollback tab explicitly cannot diff lost or duplicated transcript lines (`history-desk.tsx:649-659`), and no mint-and-reversal pair is ever displayed.
- **No retry card.** There is no idempotency key field, no retired-key state and no fresh-key action, so the retry half of the lesson is absent.
- **No witness footer.** NAV and state hash appear only inside a call's outcome banner (`outcome-banner.tsx:289-395`), not as a before/after pair for a batch.
- **The batch probe is journal-only.** The `batch` probe family reports a rollback from the wire witness (`integrity-plan.ts:505-523`), but nothing lets the student cause one and watch it.
- **Stranded outputs cannot be seen.** There is no lot-count witness and no seam row for lots or work orders.
- **A failed batch's round cost is not stated as a batch fact.** The action dialog says one round per call (`action-dialog.tsx:294-296`), but no preview says a failed batch still spends the round it started.

## Proposed UX

- **Entry:** a `Batch ticket` card at the top of the Work orders desk (`work-orders-desk.tsx`), with an empty state: "No batch has run yet. Start one to see its stages."
- **Stage pair:** two columns, `Mint` and `Consume`, each with its enterprise, handler, inputs and output. Between them a `Fail here` marker with a small disclosure explaining what the failure will do. On narrow screens Mint stacks above Consume.
- **Batch setup:** per-enterprise quantity fields, bounded, unit-labelled, defaulted to one batch, with a running line "Mint will create: 1 lot · $X receivable".
- **Preview before Run:** the expected mint, the exact seams a rollback would restore, the round cost and the cash exposure, plus one plain sentence: "A failed batch still spends the round it started."
- **Run:** the mint stage fills with its output and amount, then the failure marker turns amber and the undo begins. Rollback lines appear at once under reduced motion.
- **Rollback receipt (stays in the ticket):** a seal (`rolled back` or `not restored`), the mint line paired with its reversal, one row per seam with `restored` / `not restored` and its value, the retired key, and "Run another batch".
- **Seam checklist:** state, ledger, transcript, idempotency keys and grid map. A seam that was not restored stays expanded with its name and value; no summary may say "all restored" over it.
- **Retry card:** the old key marked `retired` (read-only, copyable), a generated fresh key (read-only, copyable), and a Retry button. With the old key the button stays visible and disabled with "key retired - request a fresh one" in text.
- **Witness footer:** NAV, cash, lot count and canonical hash as before/after pairs, with "no drift" only when both values exist; a missing value says "not published".
- **Primary flow:** choose enterprises -> set quantities -> preview -> inject failure -> watch mint then undo -> read the receipt -> check every seam -> request a fresh key -> retry -> read the witness -> compare.
- **Progressive disclosure:** one enterprise and a simple abort first; the second enterprise and retry after the first rollback; grid seams and the witness footer after the retry.

## Data and server needs

- A batch dispatch surface that accepts an injected failure point between two enterprises and returns a structured result: per-stage handler, minted output, failure index, compensating calls.
- Per-seam rollback evidence with before/after values; today only current values exist (`history-desk.tsx:638-643`).
- Idempotency key lifecycle: generated, retired, accepted, rejected, with the reason code.
- A witness projection: NAV, cash, lot count and canonical hash before and after the batch.
- Lot and work-order counts in the seam checklist so a stranded output is visible.
- Round cost and cash exposure in the preview, as engine-published values.
- A receipt record persisted to the journal, not only a toast.

## Accessibility

- Stage and seam status are icon + word + colour; the witness shows signed amounts with units.
- The receipt is a table with row headers and can be copied; the retry key is text, not a colour chip.
- Keyboard order follows stages, then seams, then retry. Escape leaves the ticket and returns focus to the Run button, never to a seam row.
- At 360 px the two enterprise columns stack, the receipt and witness scroll vertically only, and controls keep 44 px.
- Reduced motion: rollback lines appear at once; sound is opt-in.
- A live region announces "rollback complete" and "retry rejected" once, politely.

## Player mental model and learnability

- **Prerequisites:** a batch can touch two enterprises and a lot is an output.
- **Likely misconception:** "the failure stopped everything, so the first step did not happen." The drill shows the mint first and the undo after.
- **First success:** injecting a failure and seeing the minted lot reversed with a balanced ledger.
- **Teaching order:** mint -> abort -> rollback receipt -> stray seam -> retry -> witness.
- **Safe practice:** a scratch enterprise pair where every batch is disposable.

## Usability risks

- **The mint is invisible, so the test looks clean when it is vacuous** - prevention: the mint is shown before the failure marker; recovery: the receipt lists the reversal.
- **A stranded lot survives quietly** - prevention: the seam checklist includes lots and work orders; recovery: the witness counts them.
- **Trust risk - the retry looks successful but posted twice** - prevention: the retry card shows one completion at most; recovery: the ledger and witness show duplicates.
- **A grid-map seam is forgotten** - prevention: it is a named row in the checklist; recovery: the invariant check names the cell.
- **A disabled retry button with no reason** - prevention: with the old key, Retry stays visible and disabled with "key retired - request a fresh one" in text; recovery: the retry card offers the fresh key.
- **A missing NAV delta is read as zero drift** - prevention: the witness prints the before/after pair and "no drift" only when both exist; a missing value says "not published"; recovery: the NAV detail.

## Emotional experience and pacing

- **Before:** confidence in the batch.
- **During:** a jolt at the injected failure, then attention as the undo runs.
- **After:** relief when everything restores; concern at the first seam that does not.
- **Peak and ending:** the peak is the receipt showing the mint and its reversal paired; the ending is the witness at identical. Remove the fear of retrying - a fresh key is safe.

## Juice and feedback moments

- **Mint posts** (level 1): the first stage fills with its output and amount; reduced motion: final values; sound: none.
- **Rollback completes** (level 2): seam rows settle restored one by one and the witness closes to identical; reduced motion: rows appear restored; sound: one soft rewind tone, opt-in.
- **Stranded output or double post - a finding** (level 3): the seam or ledger row is held amber with its amount until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student see the compensating calls, or only their effect?
- Which enterprise pair is the clearest first example of a cross-enterprise batch?
- How small a NAV drift should the witness surface - a cent, or a fraction?

## Acceptance criteria

- [x] A student can read a rollback outcome without JSON: the banner says "Rolled back · call N failed" (`outcome-banner.tsx:378-383`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the batch drill does not exist.
- [x] The result is visible in the journal and inspectable - the witness and journal row persist (`GameScreen.tsx:548-573`).
- [ ] The first enterprise demonstrably mints a lot, cash or receivable before the failure.
- [ ] State, ledger, transcript, idempotency keys and grid seams all roll back together - the Rollback tab publishes no before/after pair (`history-desk.tsx:638-643`).
- [ ] No unbacked lot, dangling work order or half-written payable survives.
- [ ] A retry with a fresh key completes once or rejects with a specific code - no key control exists.
- [ ] NAV and the canonical hash are identical to the pre-batch values - only a per-call banner shows them (`outcome-banner.tsx:289-395`).
- [ ] The batch preview shows the mint, the seams and the round cost before the run, and the receipt remains in the ticket afterwards.
- [ ] A seam row that was not restored stays visible with its name and value; no summary line may say "all restored" over it.
- [ ] The witness footer shows NAV, cash, lot count and hash as before/after pairs, and a missing value is "not published", never zero.
- [ ] The retry control is disabled only with its reason in text, and a fresh key is one action away.
- [ ] At 360 px the stage pair stacks with no horizontal overflow, and a test asserts a stranded lot is reported rather than silently retried.

## Core dependencies (out of scope)

- Batch dispatch and compensating undo are runner authority; the UI shows the receipt.
- Ledger balance and NAV are engine authority; the UI shows the witness and never recomputes it.
- Invariant checks are engine authority; the UI reports the first violation.
- Idempotency key generation and retirement are dispatcher authority; the UI displays and copies them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
