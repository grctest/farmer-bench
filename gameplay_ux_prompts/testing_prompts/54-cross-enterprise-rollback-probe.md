# Cross-enterprise partial-settlement probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`. Focus: the Guided Farm batch drill where a two-enterprise job mints something in the first enterprise, fails before the second consumes it, and must undo everything.

## Player fantasy

You are the farmer running two enterprises in one batch: the dairy mints a lot and the creamery is supposed to consume it. Halfway through, the batch fails. The fantasy is *nothing half-done survives*: the lot, the receivable, the ledger line, the work order and the idempotency key all roll back together, and the retry either completes once or refuses with a reason - never a stranded output.

## Goals

- **Mint observed:** the first enterprise really creates a lot, cash or receivable before the injected failure, so the drill is not vacuous.
- **Atomic undo:** state, ledger, transcript and idempotency keys roll back together, including grid-map seams.
- **No stranded output:** no unbacked lot, dangling work order or half-written payable survives.
- **Guaranteed retry:** a second attempt with a fresh idempotency key either completes exactly once or rejects with a specific code.
- **NAV unchanged:** a rolled-back batch leaves NAV and the canonical state hash identical to the pre-batch value.
- **Learning goal:** the student can explain why "the second step failed" does not mean "the first step didn't happen".

## Where it appears

- **Guided Farm:** a **Batch ticket** on the Work orders desk. It shows two enterprise stages side by side (Mint and Consume), a "fail here" marker between them, a rollback receipt with every touched seam, and a retry button with a fresh key. The Integrity desk shows the invariant check and the NAV/hash witness before and after.
- **Manual:** the batch invoke form with the idempotency key field and an injected-failure option.
- **AI cockpit:** the job view shows each handler, the minted output, the failure point and the compensating undo calls.

## Core loop

1. **Notice** the two-stage batch and the seam list it will touch.
2. **Choose** the failure point after the mint but before the consume.
3. **Confirm** the batch; the preview shows what the first stage will create and what the undo must remove.
4. **Read** the rollback receipt: each seam restored, the ledger balanced, the retry key retired.
5. **Retry** with a fresh key; a completion that posts twice or a leftover lot is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Run a two-enterprise batch | Batch ticket | enterprises, quantities | Mint stage executes |
| Inject a failure | Batch ticket | failure point | Batch aborts after the mint |
| Inspect the mint | Ticket stage | - | Lot, cash or receivable created before failure |
| Roll back | Automatic | - | Every seam restored; receipt written |
| Retry with a fresh key | Retry card | new idempotency key | One completion or a specific refusal |
| Verify invariants | Integrity desk | - | State valid or the first violation |
| Compare NAV and hash | Footer witness | - | Identical to pre-batch or drifted |
| Enter batch quantities | Batch ticket | per-enterprise quantity fields, bounded, unit-labelled and defaulted to one batch | The preview shows what the mint will create |
| Request a retry key | Retry card | generated key, read-only with a copy control | The old key is marked retired |

## Screens and panels

- **Stage pair:** Mint and Consume as two columns with their handler, inputs and output, and the failure marker between them.
- **Seam checklist:** state, ledger, transcript, idempotency keys and grid-map seams, each restored or not.
- **Rollback receipt:** the compensating calls in order, with the minted lot and its reversal line.
- **Retry card:** the old key marked retired, the new key, and the outcome.
- **Witness footer:** NAV, cash, lot count and canonical hash before and after.
- **Empty state:** "No batch has run yet. Start one to see its stages."

## Feedback and consequences

- **Before commitment:** the ticket shows the expected mint and the exact seams the rollback would restore.
- **After commitment:** a rollback receipt with "all seams restored" or the first one that was not, plus the unchanged witness.
- **Warnings:** a retry with the old key is amber and disabled; a leftover lot is amber with "stranded output".
- **Never hide:** a partially restored seam, a retried key, or a NAV drift smaller than a cent.
- **The deal before commitment, priced:** the preview also names the round cost and the cash exposure of the batch, and says plainly that a failed batch still spends the round it started.
- **Receipt in place:** the rollback receipt stays in the ticket with its seal, the mint-and-reversal pair, each seam's state, the retired key and a "Run another batch" action; the witness footer is part of the receipt, not a toast.

## Progression and unlocks

- **New player:** one enterprise and a simple abort, with the mint and its reversal shown.
- **Mid game:** the second enterprise and the retry card unlock.
- **Later:** grid-map seams and the witness footer, where the student must find the one seam that did not restore.

## Failure and recovery

- "The batch failed after the mint. The lot, receivable and ledger line were reversed." -> receipt.
- "This seam was not restored: the grid map still holds the minted cell." -> seam checklist.
- "The retry used a retired idempotency key. Request a fresh one." -> retry card.
- "The retry completed twice. That is a finding, not a second success." -> witness footer.
- "NAV differs from the pre-batch value by X." -> NAV detail.
- Every failure keeps the receipt and the witness visible with the next valid action.

## Workers and automation

Crew and automation can run a batch, but the same rollback and retry rules apply. The job view shows who dispatched each handler, the autonomy label, and which calls were compensating undo rather than new work.

## Accessibility and comfort

- Stage and seam status are icon + word + color, and the witness shows signed amounts with units.
- The receipt is a table with row headers and can be copied; the retry key is text, not a color chip.
- Keyboard order follows the stages, then the seams, then the retry.
- Reduced motion: the rollback lines appear at once; sound is opt-in.
- **Keyboard path:** stage pair -> failure marker -> Run -> receipt -> seam rows -> retry card -> witness; Escape leaves the batch ticket and focus returns to the Run button, never to a seam row.
- **Small screen and names:** at 360 px the two enterprise columns stack Mint above Consume and the receipt and witness scroll vertically only; every control keeps 44 px, signed amounts keep their unit in the accessible name, and axe stays serious/critical clean with the rollback receipt open.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can touch two enterprises and that a lot is an output.
- **Likely misconception:** "the failure stopped everything, so the first step did not happen". The drill shows the mint first and the undo after.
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
- **Rollback completes** (level 2): the seam rows settle restored one by one and the witness closes to identical; reduced motion: rows appear restored; sound: one soft rewind tone, opt-in.
- **Stranded output or double post - a finding** (level 3): the seam or ledger row is held amber with its amount until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student see the compensating calls, or only their effect?
- Which enterprise pair is the clearest first example of a cross-enterprise batch?
- How small a NAV drift should the witness surface - a cent, or a fraction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The first enterprise demonstrably mints a lot, cash or receivable before the failure.
- [ ] State, ledger, transcript, idempotency keys and grid seams all roll back together.
- [ ] No unbacked lot, dangling work order or half-written payable survives.
- [ ] A retry with a fresh key completes once or rejects with a specific code.
- [ ] NAV and the canonical hash are identical to the pre-batch values.
- [ ] The batch preview shows the mint, the seams and the round cost before the run, and the rollback receipt remains in the ticket afterwards.
- [ ] A seam row that was not restored stays visible with its name and value; no summary line may say "all restored" over it.
- [ ] The witness footer shows NAV, cash, lot count and hash as before/after pairs, and a missing value is "not published", never zero.
- [ ] The retry control is disabled only with its reason in text, and a fresh key is one action away.
- [ ] At 360 px the stage pair stacks with no horizontal overflow, and a test asserts a stranded lot is reported rather than silently retried.

## Core dependencies (out of scope)

- Batch dispatch and compensating undo are runner authority; the UI shows the receipt.
- Ledger balance and NAV are engine authority; the UI shows the witness and never recomputes it.
- Invariant checks are engine authority; the UI reports the first violation.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
