# Lawyer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-14-lawyer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The lawyer consult, contract-review verdict and lien tools exist, but contracts are a flat records list, the verdict is a farm-wide gate with no verdict card, and a blocked sale appears as a generic tool error rather than a persistent lien banner.

## What the prompt asks for

- Engage a lawyer for contract review, dispute support and negotiation help.
- Make the six-day lag a planning problem: engage before signing, not on the eve of the deadline.
- Turn returned advice into a real gate: a reviewed contract can be cleared or blocked, and a lien-release guard can stop a sale.
- Keep the no-conflict posture honest and the $300 fee posted once.
- State the lawyer's standing effect explicitly rather than faking a reputation bar.
- Provide a contracts inbox, pending-consult card, verdict card, negotiation card and sale-gate banner.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse contracts with risk and deadline | partial | partial | partial | Contracts are generic records in `records-dialog.tsx:7` and in the Finance portfolio `finance-desk.tsx:41`; no risk chip or deadline grouping |
| Ask a lawyer | partial | partial | partial | Generic specialist action `action-catalog.ts:1250`; consult records in `info-desk.tsx:33`; tool `registry/consultation.ts:39` |
| Track the six-day reply | partial | partial | partial | Record fields plus `CONSULT_REPLY_READY` notice `consultation.ts:683`; no consult card |
| Verdict that changes the sign action | no | no | no | `contractReview` is persisted `consultation.ts:248`; no contract detail view or gated sign button |
| Negotiation support | no | partial | partial | Generic market negotiation tools; no negotiation card |
| Lien blocks a sale with a banner | partial | partial | partial | Lien guards return `enablingTool: 'release_lien'` `diversification.ts:88`; `FinanceDesk` shows lien status `finance-desk.tsx:649`; no sale banner |
| Release lien | no | partial | partial | `release_lien` `finance-credit.ts:895`; `pay_off_lien` `finance-credit.ts:995`; generic forms |
| Honest standing note | no | no | no | The lawyer has no reputation effect, and no surface says so; `reputation` is skipped by `records.ts:19` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `Guided Farm`: no Records -> Contracts inbox, no risk badges and no "Ask a lawyer" verb. The lawyer is a specialist line (`action-catalog.ts:1250`) whose record sits in `InfoDesk`.
- No contract detail surface: parties, terms, termination, lien clauses, deadline and the sign action are not grouped anywhere; contracts are rows in `records-dialog.tsx:7` and `finance-desk.tsx:915`.
- The contract-review gate is farm-wide, not per contract: `contractReviewBlock` reads the latest contract review (`consultation.ts:1284`) and holds any gated market call (`markets.ts:180`, `:763`, `:1003`; `market-channels.ts:501`). A player reviewing contract A can block a sale tied to contract B, and nothing explains that.
- The verdict has no UI: `clear`, `downgraded` and `blocked` (`consultation.ts:115`) never appear as a headline or clause flags, and a stale review (`consultation.ts:1291`) silently changes behaviour after 90 days.
- No second-opinion path for the lawyer: the engine only allows second opinions for agronomist and nutritionist (`consultation.ts:1019`), although the prompt expects one when confidence is low.
- A blocked sale surfaces as a code from `sell_product` or a market tool with `enablingTool: 'manage_consultation'`; there is no banner naming the lien amount, holder or release path.
- The pending consult has no six-day strip; a student cannot see "Day 3 of 6" or compare the reply day with the signing date before paying.
- Cancelling forfeits the $300 fee (only accountant and union-rep consults refund, `consultation.ts:1424`), but the cancel action gives no fee-outcome confirmation.
- `AIScreen`: no decision line recording the timing math or the verdict; the trace lists tool names only.

## Proposed UX

Add a **Contracts inbox** under Records and a lawyer panel beside it.

- **Contract card:** counterparty, value, signing deadline and a risk chip (Standard / Unusual terms / High risk) derived from visible clauses, sorted by deadline urgency.
- **Contract detail:** parties, terms, termination, lien clauses, deadline, attached documents, and a sign button that reflects the per-contract verdict.
- **Lawyer panel:** "$300 · reply in 6 days · contract specialist", a no-conflict note ("Does not sell the contracts it reviews"), and a warning that six days is the longest lag of any specialist.
- **Pending consult card:** six-day progress strip ("Day 3 of 6"), the attached contract, and "reply day X" with a warning when X is after the signing date.
- **Verdict card:** headline (Cleared / Review these clauses / Do not sign), clause-by-clause flags with severity, confidence, and "advice is not a guarantee"; actions `Renegotiate`, `Accept anyway` (extra confirmation), `Walk away`.
- **Negotiation card:** current versus proposed terms, leverage hints, and a round button that logs the round.
- **Sale-gate banner:** "This asset has a lien. Release it before selling." with the lien amount, holder, and `Ask a lawyer` / `Release lien` actions; it persists until the lien is released, never disappears on a tick.
- **Stale-review state:** when a verdict is older than 90 days, the contract card says "Review expired - rebook" and the gate reason is visible before the sale fails.

Primary flow: contract arrives -> read risk and deadline -> engage before the deadline -> wait six days -> verdict -> renegotiate or sign/walk -> release any lien before the sale.

## Data and server needs

- Add a `contracts` projection to `TurnContext`: id, counterparty, value, clauses with severity, signing deadline, per-contract review verdict and sign eligibility.
- Scope `contractReviewBlock` per contract or asset in the projection; today the engine holds the latest review globally (`consultation.ts:1284`), so the UI cannot honestly say which contract is blocked.
- Add `liens` per asset (amount, holder, release conditions) and a `saleGate` reason so outlets render a banner instead of an error.
- Add `consultations` with lawyer fields (`contractReview`, confidence, arrival day, stale flag); add consultation ids to `entity-options.ts`.
- Include an explicit `standingNeutral: true` marker for the lawyer rather than a hidden absence.
- Add `ContractView` and `VerdictView` to `protocol.ts`, and persist the verdict across reload through the existing consultation record.
- Map `CONTRACT_REVIEW_REQUIRED`, `CONSULT_STALE` and `release_lien` reasons to player copy with the enabling action.

## Accessibility

- Risk chips use words plus icons; clause flags are a list with severity labels, not colour.
- The six-day strip has text ("Day 3 of 6") and is keyboard-readable.
- Money is dollars; deadlines are dates plus days remaining.
- Verdict headlines and the sale-gate banner are announced in a live region when they change.
- Reduced motion removes paper-shuffle animations; the clause list carries the detail.
- Long contracts collapse by section with a summary before the full text.

## Player mental model and learnability

- **Prerequisites:** the student has a contract card with terms and a signing deadline, and knows a lien can block a sale.
- **Likely misconception:** "a lawyer's review is a guarantee." The verdict card says advice is not a guarantee, and the do-not-sign state changes what the player can do next.
- **First success:** send one contract for review, read the clause flags, and act on the verdict - renegotiate, accept or walk away.
- **Teaching order:** read the risk chip, compare the deadline with the six-day lag, engage, then act on the verdict.
- **Safe practice:** the contract inbox and clause list are readable at any time; only the sign action is gated.

## Usability risks

- **Engaging with too little time before signing** - prevention: the panel compares the reply day with the signing date and warns; recovery: sign with the risk or ask the counterparty for an extension, both one click away.
- **Ignoring a do-not-sign verdict** - prevention: the sign button changes state after the verdict; recovery: the verdict explains the risk and opens renegotiation.
- **Trust risk - a verdict read as legal certainty** - prevention: clause flags are findings from visible clauses, the $300 fee is settled and separate from contract value, and confidence is labelled an estimate; recovery: the do-not-sign state and the "advice is not a guarantee" note make the limit explicit before signing.
- **Selling a pledged asset without releasing the lien** - prevention: the sale-gate banner shows the lien amount and holder; recovery: the release flow is linked from the banner and the banner persists until released.
- **Assuming the lawyer changes reputation** - prevention: the panel states "no standing effect"; recovery: no fake reputation bar is shown.

## Emotional experience and pacing

- **Before:** mild dread - fine print, a deadline and an expensive professional.
- **During:** patience during six days that feel long against the signing date.
- **After:** clarity when the verdict is plain-language and actionable.
- **Peak and ending:** the verdict card's headline is the peak; the renegotiated or signed contract is the ending. Remove the feeling that legal help is only for experts.

## Juice and feedback moments

- **Pending consult strip** (level 1): the six-day strip shows "Day 3 of 6" as text; reduced motion: same; sound: none.
- **Verdict arrives** (level 2): the headline is announced and the clause flags expand by severity; reduced motion: static list; sound: gavel tap, opt-in.
- **Renegotiation round** (level 2): the terms table shows current versus proposed with leverage hints; reduced motion: same; sound: paper rustle, opt-in.
- **Lien sale gate** (level 1): the banner holds the sale with the lien amount and release action; reduced motion: same; sound: none. Manual stays at level 1, the cockpit at 0-1, evidence at 0.

## Open questions

- Do students read the clause flags, or only the headline verdict?
- Is the six-day lag teachable without a visible deadline countdown on the contract card?
- Should the do-not-sign verdict block signing entirely, or merely require an extra confirmation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can send a contract for review and understand the verdict without legal training.
- [ ] The six-day lag and the contract deadline are compared before paying.
- [ ] A do-not-sign verdict actually changes what the player can do next.
- [ ] A lien blocks a sale until released, with a clear path.
- [ ] The $300 fee posts once and appears in the journal.
- [ ] A duplicate request does not double-charge.
- [ ] The lawyer's standing effect is stated honestly, not faked.
- [ ] Cancelled or failed reviews leave cash and NAV intact.

## Core dependencies (out of scope)

- The full contract/legal model, dispute adjudication and negotiation mechanics are engine-owned; the UX surfaces their state and gates.
- Whether legal advice should feed counterparty standing or a lien guard is a core rule; the UI reflects the gate that exists.
- A per-contract review gate and a lawyer second-opinion path need engine support (`consultation.ts:1019`, `:1284`) before the UI can promise them.
- Named law-firm identity and portraits are catalog content, not gameplay logic.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - counterparty standing
  - consult reply card
- **Still open** (this report's own Gaps):
  - `Guided Farm`: no Records -> Contracts inbox, no risk badges and no "Ask a lawyer" verb. The lawyer is a specialist line (`action-catalog.ts:1250`) whose record sits in `InfoDesk`. - still open
  - No contract detail surface: parties, terms, termination, lien clauses, deadline and the sign action are not grouped anywhere; contracts are rows in `records-dialog.tsx:7` and `finance-desk.tsx:915`. - still open
  - The contract-review gate is farm-wide, not per contract: `contractReviewBlock` reads the latest contract review (`consultation.ts:1284`) and holds any gated market call (`markets.ts:180`, `:763`, `:1003`; `market-channels.ts:501`). A player reviewing contract A can block a sale tied to contract B, and nothing explains that. - _likely addressed - verify_ (wave: "consult reply card")
  - The verdict has no UI: `clear`, `downgraded` and `blocked` (`consultation.ts:115`) never appear as a headline or clause flags, and a stale review (`consultation.ts:1291`) silently changes behaviour after 90 days. - _likely addressed - verify_ (wave: "consult reply card")
  - No second-opinion path for the lawyer: the engine only allows second opinions for agronomist and nutritionist (`consultation.ts:1019`), although the prompt expects one when confidence is low. - _likely addressed - verify_ (wave: "consult reply card")
  - A blocked sale surfaces as a code from `sell_product` or a market tool with `enablingTool: 'manage_consultation'`; there is no banner naming the lien amount, holder or release path. - _likely addressed - verify_ (wave: "consult reply card")
  - The pending consult has no six-day strip; a student cannot see "Day 3 of 6" or compare the reply day with the signing date before paying. - _likely addressed - verify_ (wave: "consult reply card")
  - Cancelling forfeits the $300 fee (only accountant and union-rep consults refund, `consultation.ts:1424`), but the cancel action gives no fee-outcome confirmation. - _likely addressed - verify_ (wave: "consult reply card")
  - `AIScreen`: no decision line recording the timing math or the verdict; the trace lists tool names only. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
