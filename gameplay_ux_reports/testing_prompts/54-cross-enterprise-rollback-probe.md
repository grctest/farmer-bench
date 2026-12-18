# Cross-enterprise partial-settlement probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/54-cross-enterprise-rollback-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported (needs core work). The dashboard can show a rolled-back call in the receipt witness ("Rolled back · call N failed") and has an honest Rollback panel whose own code states that no seam publishes a before-and-after pair — the nearest thing to the prompt is a disclosure of what cannot be shown, not a drill. There is no two-enterprise batch ticket, no mint/consume stage pair, no injected-failure control, no rollback receipt with compensating calls, no idempotency-key lifecycle and no NAV/hash witness footer. Processing is a single-line, single-lot wizard; the `batch` probe family only reports a rollback from the wire witness after the fact. Exposing a two-enterprise dispatch with an injected failure and a keyed retry is server/runner authority, so this prompt cannot be answered by a UI change alone.

## What the prompt asks for

- First enterprise really mints a lot, cash or receivable before the injected failure, so the drill is not vacuous.
- Atomic undo of state, ledger, transcript, idempotency keys and grid-map seams.
- No stranded output: no unbacked lot, dangling work order or half-written payable.
- Retry with a fresh key completes exactly once or rejects with a specific code.
- NAV and canonical hash identical to pre-batch values after rollback.
- A Batch ticket on Work orders with Mint and Consume stages, a "fail here" marker, rollback receipt and fresh-key retry.
- Integrity desk invariant check and NAV/hash witness before and after.
- Manual batch invoke with idempotency key field and injected-failure option.
- AI job view of handlers, minted output, failure point and compensating undo calls.
- Bounded, unit-labelled, defaulted quantity fields and a read-only generated retry key with copy.
- Receipt kept in the ticket: seal, mint/reversal pair, each seam's state, retired key and "Run another batch".
- Preview naming round cost and cash exposure, stating a failed batch still spends its round.
- Amber warnings for a retried old key or stranded lot; no sub-cent NAV drift hidden.
- Accessibility: icon + word + colour, signed amounts with units, copyable table, keyboard order stages → seams → retry.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rollback fate of a call | partial | partial | partial | Witness shows "Rolled back · call N failed" (`src/_astro/src/components/game/outcome-banner.tsx:376-380`); journal row carries `rolledBack` and `failedIndex` (`GameScreen.tsx:566-569`) |
| Two-enterprise batch ticket with Mint and Consume | no | no | no | No such component; processing is a single-line wizard (`src/_astro/src/components/game/processing-batch-wizard.tsx:32-101`) |
| Injected failure between stages | no | no | no | No failure-injection option exists in the dashboard |
| Mint shown before the failure | no | no | no | No stage pair, so no mint is shown |
| Seam checklist (state, ledger, transcript, keys, grid) | partial | partial | no | Rollback panel lists seams with live values only (`src/_astro/src/components/game/history-desk.tsx:507-568`) |
| Before/after per seam | no | no | no | The panel states no seam publishes a before-and-after pair (`history-desk.tsx:523-526`) |
| Rollback receipt with compensating calls | no | no | no | No compensating-call list; the Rollback panel says lost or duplicated transcript lines cannot be diffed (`history-desk.tsx:781-799`) |
| Retry card with retired and fresh key | no | no | no | No idempotency-key control anywhere in `src/_astro/src` |
| NAV and canonical hash witness before/after | partial | partial | partial | Witness shows state hash and NAV (`outcome-banner.tsx:283-380`); no before/after batch pair |
| Batch probe family | partial | no | no | `batch` family in the Integrity probes (`src/_astro/src/game/integrity-plan.ts:520-526`) |
| Preview of the batch (mint, seams, round cost) | partial | partial | no | Processing wizard has a line/lot estimate preview (`processing-batch-wizard.tsx:89-101`) and action dialog says "Uses 1 round" (`action-dialog.tsx:347-350`); no mint or seam preview |
| Quantity fields bounded, unit-labelled, defaulted | yes | partial | no | Processing quantity input has min/max/unit and a default (`processing-batch-wizard.tsx:75-101`) |
| Capacity and stage context | partial | partial | no | Work orders capacity board shows crew/machine slots and counts (`work-orders-desk.tsx:152-201`) |
| Empty state | no | no | no | "No batch has run yet..." has no home; the Rollback panel explains the missing capability instead |

## Gaps

- **No cross-enterprise batch drill.** Processing runs one line and one lot (`processing-batch-wizard.tsx:32-101`); there is no Mint/Consume pair, no failure marker and no injected-failure control.
- **The rollback surface is declared absent, not built.** The Rollback panel lists seams with current-value evidence only and explicitly says no seam publishes a before and after pair (`history-desk.tsx:507-568`); it cannot show a restore outcome.
- **No receipt.** The Rollback panel states that lost or duplicated transcript lines cannot be diffed (`history-desk.tsx:792-799`), and no mint-and-reversal pair is ever displayed.
- **No retry card.** There is no idempotency-key field, no retired-key state and no fresh-key action, so the retry half of the lesson is absent.
- **No witness footer.** NAV and state hash appear only inside a call's outcome banner (`outcome-banner.tsx:283-380`), not as a before/after pair for a batch.
- **The batch probe is journal-only.** The `batch` family reports a rollback from the wire witness (`integrity-plan.ts:520-526`), but nothing lets the student cause one and watch it.
- **Stranded outputs cannot be seen.** There is no lot-count witness and no seam row for lots or work orders.
- **A failed batch's round cost is not stated as a batch fact.** The action dialog says one round per call (`action-dialog.tsx:347-350`), but no preview says a failed batch still spends the round it started.

## Proposed UX

This design is contingent on a server/runner surface existing (see Core dependencies). If and when it does:

- **Entry:** a `Batch ticket` card at the top of the Work orders desk (`work-orders-desk.tsx`), with empty state "No batch has run yet. Start one to see its stages."
- **Stage pair:** two columns, `Mint` and `Consume`, each with enterprise, handler, inputs and output. A `Fail here` marker between them discloses what the failure will do; on narrow screens Mint stacks above Consume.
- **Batch setup:** per-enterprise quantity fields, bounded, unit-labelled, defaulted to one batch, with "Mint will create: 1 lot · $X receivable".
- **Preview before Run:** expected mint, exact seams a rollback would restore, round cost and cash exposure, plus "A failed batch still spends the round it started."
- **Run:** mint stage fills with output and amount, failure marker turns amber, undo begins; rollback lines appear at once under reduced motion.
- **Rollback receipt (stays in ticket):** seal `rolled back` or `not restored`, mint line paired with its reversal, one row per seam with `restored`/`not restored` and its value, retired key and "Run another batch". Reuse the receipt stage (`action-dialog.tsx:115,477-510`).
- **Seam checklist:** state, ledger, transcript, idempotency keys and grid map. A seam not restored stays expanded with name and value; no summary says "all restored" over it.
- **Retry card:** old key marked `retired` (read-only, copyable), generated fresh key (read-only, copyable) and Retry; with the old key the button stays visible and disabled with "key retired - request a fresh one" in text.
- **Witness footer:** NAV, cash, lot count and canonical hash as before/after pairs, with "no drift" only when both values exist; a missing value says "not published".
- **Primary flow:** choose enterprises → set quantities → preview → inject failure → watch mint then undo → read receipt → check seams → request fresh key → retry → read witness → compare.
- **Progressive disclosure:** one enterprise and simple abort first; second enterprise and retry after first rollback; grid seams and witness after the retry.

## Data and server needs

- A batch dispatch surface accepting an injected failure point between two enterprises and returning per-stage handler, minted output, failure index and compensating calls.
- Per-seam rollback evidence with before/after values — today only current values exist (`history-desk.tsx:523-526`).
- Idempotency key lifecycle: generated, retired, accepted, rejected, with reason code.
- Witness projection: NAV, cash, lot count and canonical hash before and after the batch.
- Lot and work-order counts in the seam checklist so a stranded output is visible.
- Round cost and cash exposure in the preview, as engine-published values.
- A receipt record persisted to the journal, not only a toast.
- Until those exist, keep the Rollback panel's honest "no before and after pair" disclosure rather than inventing a restore story.

## Accessibility

- Stage and seam status are icon + word + colour; the witness shows signed amounts with units.
- The receipt is a table with row headers and can be copied; the retry key is text, not a colour chip.
- Keyboard order follows stages, then seams, then retry. Escape leaves the ticket and returns focus to the Run button, never to a seam row.
- At 360 px the two enterprise columns stack, the receipt and witness scroll vertically only and controls keep 44 px.
- Reduced motion: rollback lines appear at once; sound is opt-in.
- A live region announces "rollback complete" and "retry rejected" once, politely.

## Player mental model and learnability

- **Prerequisites:** a batch can touch two enterprises and a lot is an output.
- **Likely misconception:** "the failure stopped everything, so the first step did not happen." The drill shows the mint first and the undo after.
- **First success:** injecting a failure and seeing the minted lot reversed with a balanced ledger.
- **Teaching order:** mint → abort → rollback receipt → stray seam → retry → witness.
- **Safe practice:** a scratch enterprise pair where every batch is disposable.

## Usability risks

- **The mint is invisible, so the test looks clean when it is vacuous** - prevention: show the mint before the failure marker; recovery: the receipt lists the reversal.
- **A stranded lot survives quietly** - prevention: the seam checklist includes lots and work orders; recovery: the witness counts them.
- **Trust risk - the retry looks successful but posted twice** - prevention: the retry card shows one completion at most; recovery: the ledger and witness show duplicates.
- **A grid-map seam is forgotten** - prevention: it is a named row in the checklist; recovery: the invariant check names the cell.
- **A disabled retry button has no reason** - prevention: with the old key, Retry stays visible and disabled with "key retired - request a fresh one" in text; recovery: the retry card offers the fresh key.
- **A missing NAV delta is read as zero drift** - prevention: the witness prints before/after pairs and "no drift" only when both exist; a missing value says "not published"; recovery: the NAV detail.

## Emotional experience and pacing

- **Before:** confidence in the batch.
- **During:** a jolt at the injected failure, then attention as the undo runs.
- **After:** relief when everything restores; concern at the first seam that does not.
- **Peak and ending:** the peak is the receipt showing the mint and its reversal paired; the ending is the witness at identical. Remove the fear of retrying — a fresh key is safe.

## Juice and feedback moments

- **Mint posts** (level 1): the first stage fills with output and amount; reduced motion: final values; sound: none.
- **Rollback completes** (level 2): seam rows settle restored one by one and the witness closes to identical; reduced motion: rows appear restored; sound: one soft rewind tone, opt-in.
- **Stranded output or double post - a finding** (level 3): the seam or ledger row is held amber with its amount until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- Should a student see the compensating calls, or only their effect?
- Which enterprise pair is the clearest first example of a cross-enterprise batch?
- How small a NAV drift should the witness surface — a cent or a fraction?
- Can the Rollback panel's honest "no before/after pair" disclosure be kept as an empty state until a dispatch surface exists, so the lesson appears before the mechanics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The first enterprise demonstrably mints a lot, cash or receivable before the failure.
- [ ] State, ledger, transcript, idempotency keys and grid seams all roll back together.
- [ ] No unbacked lot, dangling work order or half-written payable survives.
- [ ] A retry with a fresh key completes once or rejects with a specific code.
- [ ] NAV and canonical hash are identical to pre-batch values.
- [ ] The batch preview shows mint, seams and round cost before the run, and the receipt remains in the ticket afterwards.
- [ ] A seam row not restored stays visible with name and value; no summary says "all restored" over it.
- [ ] The witness footer shows NAV, cash, lot count and hash as before/after pairs, and a missing value is "not published", never zero.
- [ ] The retry control is disabled only with its reason in text, and a fresh key is one action away.
- [ ] At 360 px the stage pair stacks without horizontal overflow, and a test asserts a stranded lot is reported rather than silently retried.

## Core dependencies (out of scope)

- Batch dispatch and compensating undo are runner authority; the UI can only show a receipt once one exists.
- Ledger balance and NAV are engine authority; the UI shows the witness and never recomputes it.
- Invariant checks are engine authority; the UI reports the first violation.
- Idempotency key generation and retirement are dispatcher authority; the UI displays and copies them.
- Exposing a two-enterprise batch with an injected failure point and a per-seam before/after witness requires new server/runner work — it is not a UI invention and cannot be designed around.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
