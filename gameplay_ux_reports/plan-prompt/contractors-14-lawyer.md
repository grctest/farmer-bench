# Lawyer - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-14-lawyer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the lawyer consult, a state-derived contract-review verdict that really gates market settlements, and a lien release path all exist. But no dashboard surface shows the verdict, the contract inbox, the six-day deadline math or an honest "standing-neutral" note; the review is discovered only when a sale is refused, and the reply card still reduces the verdict to a generic suggestion with an "Act on this" button.

## What the prompt asks for

- Engage a lawyer for contract review, dispute support and negotiation help.
- Make the six-day lag a planning problem: engage before signing, not on the eve of the deadline.
- Turn the returned advice into a real gate: a reviewed contract can be cleared or blocked, and a lien-release guard can stop a sale.
- Keep the no-conflict posture honest and the $300 fee posted once.
- Make the lawyer's standing effect explicit: standing-neutral unless a real caller exists.
- Guided Farm: a Contracts inbox with risk badges, "Ask a lawyer", a lawyer panel, a six-day pending card, a verdict card with clause flags, negotiation support and a lien sale-gate banner.
- Manual: the consultation form, contract detail, negotiation panel, lien release flow and professional-fee ledger line.
- AI cockpit: the contract read, deadline check, engagement, wait and verdict applied, with a timing decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contracts inbox with risk badges | no | partial | no | `ContractBook` lists signed forward/HTA contracts with status, quantity and price (`contract-book.tsx:100-179`); there is no risk chip or review state, and no inbox of unsigned offers. |
| Ask a lawyer from a contract card | no | partial | partial | No contract-card verb; booking is the generic specialist form (`action-catalog.ts:2694-2716`). |
| $300 fee, six-day reply, no-conflict note | partial | partial | partial | `SPECIALISTS.lawyer` is $300/6 days, no conflict (`consultation.ts:69-76`), described in `registry/consultation.ts:165`; the reply card shows the fee only after booking (`info-desk.tsx:305-310`) and never says the lawyer does not sell what she reviews. |
| Six-day pending card with countdown | partial | partial | partial | The countdown and reply state exist on the generic reply card (`info-desk.tsx:268-303`), with no contract attachment or signing-date comparison. |
| Verdict card with clause flags | no | no | no | The engine derives a `clear` / `downgraded` / `blocked` verdict (`consultation.ts:117-135,708-710`) and `contractReviewFor` exposes it (`:1321-1347`), but nothing in the dashboard consumes it. |
| Sale gate for an unreleased lien | partial | partial | partial | The lender shelf shows each pledged lot's lien state and a payoff action (`finance-desk.tsx:281-330`), `release_lien` / `pay_off_lien` are curated market actions (`action-catalog.ts:1374-1391`), and the shared `SaleGateBanner` renders animal, milk, flower and grain gate blocks (`sale-gate-banner.tsx:41-135`). The sale gate does not include the contract-review block. |
| Signing gated by the verdict | no | partial | no | `contractReviewBlock` refuses market settlements (`markets.ts:178,775,1034`; `market-channels.ts:502`), but the sign/settle button does not show the verdict or its remedy. |
| Timing warning before paying | no | no | no | No surface compares the reply day with a signing or delivery date; the contract book shows a delivery day (`contract-book.tsx:164-170`) but the review is not linked to it. |
| Negotiation support | partial | partial | no | The Contract book has a Negotiation tab with offers and responses (`contract-book.tsx:410-845`, tab at `:851-905`), but nothing links the lawyer's advice to a round. |
| Duplicate request deduped | partial | partial | partial | The engine rejects a repeated `requestKey` or an identical brief (`consultation.ts:417-448`); `requestKey` is under More arguments in the form (`registry/consultation.ts:83`; `action-dialog.tsx:672-680`). |
| Standing stated honestly | no | no | no | `lawyer` is not a `COUNTERPARTY` key (`reputation.ts:16-40`), so she is effectively standing-neutral, but no panel says so. |
| Professional-fee ledger line | partial | yes | partial | The $300 posts to `professional_fees` (`consultation.ts:523-540`), visible only in the generic journal/ledger (`journal-panel.tsx`). |
| AI decision line for timing | no | no | no | `domainOfTool` has no `manage_consultation` mapping (`decision-trace.ts:94-103`); the panel groups tool calls by domain only (`decision-trace-panel.tsx:351-381`). |

## Gaps

- The contract-review verdict is a real gate with no face: `contractReviewFor` and `contractReviewBlock` (`consultation.ts:1321-1377`) are consumed only by the engine (`markets.ts:178,775,1034`; `market-channels.ts:502`), never by a component.
- A refused settlement shows the generic error path; nothing explains that a stale or blocked review is the cause or how to rebook.
- There is no contract inbox of unsigned offers with counterparty, value and deadline; the existing book is signed contracts only (`contract-book.tsx:100-179`), and the only offers live inside negotiation sessions (`:528-739`).
- The six-day lag is never compared with a signing date, so the prompt's central planning lesson cannot be practised.
- The no-conflict note and standing-neutral note do not exist anywhere, and no counterparty record can imply them (`reputation.ts:16-40`).
- The lien flow is a lender-shelf table plus curated market actions (`finance-desk.tsx:281-330`; `action-catalog.ts:1374-1391`); the sale-gate banner does not name the lien holder or the release path for market sales (`sale-gate-banner.tsx:41-135`).
- The lawyer has no information-source entry, unlike the vet or agronomist, so there is no second surface to reconcile.
- The verdict is a single word with no clause-by-clause flags or severity, even though the record carries confidence and a suggestion (`consultation.ts:117-135`).
- No review receipt persists on a contract; the state lives in the consultation record only.
- The brief is a raw string field with no examples or contract picker (`registry/consultation.ts:77`).
- (new) The reply card now shows second-opinion state and the stale day (`info-desk.tsx:323-338`), but it still shows the suggestion chip, not the contract verdict, so a "blocked" review is indistinguishable from any other low-confidence reply.

## Proposed UX

- **Records -> Contracts inbox.** Cards with counterparty, value, signing deadline and a risk chip (Standard / Unusual terms / High risk) derived from visible clauses; a "Review with a lawyer" verb on each.
- **Lawyer panel.** "$300 · replies in 6 days · contract specialist", the no-conflict line "Does not sell the contracts it reviews", "Standing-neutral: advice does not change buyer or lender standing", and the warning that six days is the longest wait.
- **Review composer.** Contract picker by counterparty, value and deadline - never a typed id - a brief with a counter and examples, and the deal as one block before Confirm: fee, reply day, signing date, "arrives in time: yes/no".
- **Pending card.** A six-day progress strip as text ("Day 3 of 6"), the attached contract and the reply day; the contract shows "Under review - do not sign yet" while it waits.
- **Verdict card.** A headline (Cleared / Review these clauses / Do not sign), clause flags with severity, confidence, an "advice is not a guarantee" note and buttons "Renegotiate", "Accept with risk", "Walk away".
- **Sign gate.** The sign button changes state after a verdict: blocked shows the reason and the renegotiation path; cleared shows the review id and its day.
- **Lien banner.** "This asset has a lien of $X held by Y. Release it before selling." with "Release lien" and "Ask a lawyer" actions; the banner persists until the release posts.
- **Receipt.** The consult receipt states the fee, reply day and "under review - do not sign yet"; a lien release ends with its own receipt (asset, amount, holder, cleared).

## Data and server needs

- Publish `contractReviewFor` and `contractReviewBlock` (`consultation.ts:1321-1377`) in the market/contracts desk projection and in the sale-gate view so the gate can name its remedy.
- Add a contract-review row to the sale gate builders in `herd-plan.ts`, `sale-estimate.ts` and the market sale surfaces, alongside the existing blocks (`sale-gate-banner.tsx:41-135`).
- Project the lien holder, amount and release state from the lender and credit projections into the sale-gate banner (`finance-desk.tsx:281-330`).
- Extend `ConsultationAlert` (`consultation.ts:1380-1419`) with `contractReview`, `adviceOnly` and `replyKind` (confidence and second opinion are already published).
- Expose unsigned contract offers with counterparty, value and signing day, or state that the engine only has signed contracts (`contract-book.tsx:100-179`).
- Surface the review's expiry (`consultationIsFresh`, `consultation.ts:1207-1224`) on the contract card so a stale review is visible before a sale.
- Add an honest standing line from a lawyer-specific projection; if no key exists, say "standing-neutral" rather than inventing a bar.

## Accessibility

- Risk chips use words plus icons; clause flags are a list with severity labels.
- The six-day strip has text ("Day 3 of 6") and is keyboard-readable.
- Money in dollars; deadlines as dates and days remaining.
- Verdict headlines are announced in a live region when the reply lands.
- Reduced motion removes paper-shuffle animations; the clause list carries the detail.
- Long contracts collapse by section with a summary before the full text.
- At 360 px the clause list, negotiation table and sale-gate banner stack with no horizontal overflow, and "Ask a lawyer"/"Release" keep 44 px targets.
- Axe is clean for serious/critical; risk chips are named by their visible words ("High risk") and the verdict headline is the reply card's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student has a contract card with terms and a signing deadline, and knows a lien can block a sale.
- **Likely misconception:** "a lawyer's review is a guarantee." The verdict card says advice is not a guarantee, and the do-not-sign state changes what the player can do next.
- **First success:** send one contract for review, read the clause flags, and act on the verdict - renegotiate, accept or walk away.
- **Teaching order:** read the risk chip, compare the deadline with the six-day lag, engage, then act on the verdict.
- **Safe practice:** the contract inbox and clause list are readable at any time; only the sign action is gated.

## Usability risks

- **Engaging with too little time before signing** - prevention: the panel compares reply day to the signing date and warns; recovery: the options are sign with the risk or ask for an extension, both one click away.
- **Ignoring a do-not-sign verdict** - prevention: the sign button changes state after the verdict; recovery: the verdict explains the risk and opens renegotiation (`consultation.ts:1321-1377`).
- **Selling a pledged asset without releasing the lien** - prevention: the sale-gate banner shows the lien amount and holder; recovery: the release flow is linked from the banner and persists until released.
- **Assuming the lawyer changes reputation** - prevention: the panel states there is no standing effect; recovery: no fake reputation bar is shown (`reputation.ts:16-40`).
- **An unclassified clause read as standard** - prevention: unreviewed clauses show "not assessed", never a green Standard chip; recovery: the verdict lists what was and was not reviewed.
- **A disabled "Release lien" with no reason** - prevention: the button states the missing proof ("needs the release document") beside it; recovery: the flow links to requesting it from the lien holder.

## Emotional experience and pacing

- **Before:** mild dread - fine print, a deadline and an expensive professional.
- **During:** patience during six days that feel long against the signing date.
- **After:** clarity when the verdict is plain-language and actionable.
- **Peak and ending:** the verdict card's headline is the peak; the renegotiated or signed contract is the ending. Remove the feeling that legal help is only for experts.

## Juice and feedback moments

- **Pending consult strip** (Guided Farm 1 / Manual 1 / AI 0): the six-day progress strip shows "Day 3 of 6" as text; reduced motion: same; sound: none.
- **Verdict arrives** (Guided Farm 2 / Manual 1 / AI 0): the headline is announced and the clause flags list expands by severity; reduced motion: static list; sound: gavel tap, opt-in.
- **Renegotiation round** (Guided Farm 2 / Manual 1 / AI 0): the terms table shows current versus proposed with leverage hints; reduced motion: same; sound: paper rustle, opt-in.
- **Lien sale gate** (Guided Farm 1 / Manual 1 / AI 0): the banner holds the sale with the lien amount and release action; reduced motion: same; sound: none.

## Open questions

- Do students read the clause flags, or only the headline verdict?
- Is the six-day lag teachable without a visible deadline countdown on the contract card?
- Should the do-not-sign verdict block signing entirely, or merely require an extra confirmation?

## Acceptance criteria

- [ ] A student can send a contract for review and understand the verdict without legal training.
- [ ] The six-day lag and the contract deadline are compared before paying.
- [ ] A do-not-sign verdict actually changes what the player can do next.
- [ ] A lien blocks a sale until released, with a clear path.
- [ ] The $300 fee posts once and appears in the journal.
- [ ] A duplicate request does not double-charge.
- [ ] The lawyer's standing effect is stated honestly, not faked.
- [ ] Cancelled or failed reviews leave cash and NAV intact.
- [ ] The review receipt stays in-dialog and the verdict persists on the contract card; signing is gated by the verdict state.
- [ ] The reply day and signing date are compared before paying, and a too-late engagement warns with both actions.
- [ ] The contract is chosen from an inbox picker named by counterparty and deadline - no id is ever typed.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the inbox-to-verdict path is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical, an unassessed clause reads "not assessed", and a test names the lien-blocks-sale and no-double-charge rules.

## Core dependencies (out of scope)

- The full contract/legal model, dispute adjudication and negotiation mechanics are engine-owned. The UX surfaces their state and gates.
- Whether legal advice should feed `counterpartyKind` or a lien guard is a core rule; the UI reflects the gate that exists.
- Named law-firm identity and portraits are catalog content, not gameplay logic.
