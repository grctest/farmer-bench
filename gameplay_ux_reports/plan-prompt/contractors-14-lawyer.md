# Lawyer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-14-lawyer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The lawyer consult and lien tools exist, but contracts are only a flat records list, there is no verdict card that changes what the player can do, and a blocked sale appears as a generic tool error rather than a persistent lien banner.

## What the prompt asks for

- Engage a lawyer for contract review, dispute support and negotiation help.
- Make the six-day lag a planning problem: engage before signing, not on the eve of a deadline.
- Turn returned advice into a real gate: a reviewed contract can be cleared or blocked, and a lien-release guard can stop a sale.
- Keep the no-conflict posture honest and the $300 fee posted once.
- State the lawyer's standing effect explicitly rather than faking a reputation bar.
- Provide a contracts inbox, pending-consult card, verdict card, negotiation card and sale-gate banner.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse contracts with risk and deadline | no | no | no | `RecordsDialog` is a flat id directory; contracts appear as records only if the walk finds them |
| Ask a lawyer | partial | partial | partial | Specialist `manage_consultation` action via "More tools"; `schema-form.tsx` in Manual |
| Track the six-day reply | no | no | no | No consult card; reply arrives in `inbox-card.tsx` |
| Verdict that changes the sign action | no | no | no | No contract detail view or gated sign button |
| Negotiation support | no | partial | no | Generic negotiation tools exist, but no negotiation card |
| Lien blocks a sale with a banner | partial | partial | no | Engine blocks the sale; UI shows a tool error, not a persistent banner |
| Release lien | no | partial | no | `release_lien` / `pay_off_lien` are generic forms |
| Honest standing note | no | no | no | `reputation` is skipped by `records.ts`; no note either way |

## Gaps

- `Guided Farm`: no Records -> Contracts inbox, no risk badges and no "Ask a lawyer" verb. The lawyer is hidden behind "More tools" with a generic brief form.
- `ActionDialog`: no six-day progress strip, no deadline comparison and no warning when the reply will miss signing.
- No contract detail surface: clauses, termination, lien clauses and the sign action are not grouped anywhere.
- `InboxCard`: the verdict is plain text; no headline (Cleared / Review these clauses / Do not sign), no clause flags with severity and no renegotiation link.
- `PlayScreen.tsx`: a blocked sale is an error code from `sell_product`; there is no banner naming the lien amount and holder.
- `AIScreen`: no decision line recording the timing math; transcript lists tool names.

## Proposed UX

Add a **Contracts inbox** under Records with a lawyer panel.

- **Contract card:** counterparty, value, signing deadline and a risk chip (Standard / Unusual terms / High risk) derived from visible clauses.
- **Contract detail:** parties, terms, termination, lien clauses, deadline, and a sign button that reflects the verdict.
- **Lawyer panel:** "$300 - replies in 6 days - contract specialist", a no-conflict note ("Does not sell the contracts it reviews") and the longest-lag warning.
- **Pending consult card:** six-day progress strip ("Day 3 of 6"), attached contract and "reply day X".
- **Verdict card:** headline, clause-by-clause flags with severity, confidence and "advice is not a guarantee"; `Renegotiate`, `Accept`, `Walk away`.
- **Negotiation card:** current vs proposed terms, leverage hints and a round button.
- **Sale-gate banner:** "This asset has a lien. Release it before selling." with amount, holder and `Ask a lawyer` / `Release` actions.

Primary flow: contract arrives -> read risk -> engage before deadline -> wait -> verdict -> renegotiate or sign/walk -> lien release before sale.

## Data and server needs

- Add a `contracts` projection to `TurnContext`: id, counterparty, value, clauses with severity, deadline, review verdict and sign eligibility.
- Add `liens` per asset (amount, holder, release conditions) and a `saleGate` reason so outlets can render a banner instead of an error.
- Add `consultations` with lawyer-specific fields (`contractReview`, confidence, arrival day) and consultation ids to `entity-options.ts`.
- Include counterparty standing (skipped by `records.ts`) with an explicit "no standing effect" marker where true.
- Add `ContractView` and `VerdictView` to `protocol.ts`; persist the verdict so it survives reload.

## Accessibility

- Risk chips use words plus icons; clause flags are a list with severity labels.
- The six-day strip has text ("Day 3 of 6") and is keyboard-readable.
- Money is dollars; deadlines are dates plus days remaining.
- Verdict headlines are announced in a live region when the reply lands.
- Reduced motion removes paper-shuffle animations; the clause list carries the detail.
- Long contracts collapse by section with a summary before the full text.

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
- [ ] Cancelled or failed reviews leave cash and NAV intact.

## Core dependencies (out of scope)

- The full contract/legal model, dispute adjudication and negotiation mechanics are engine-owned; the UX surfaces their state and gates.
- Whether legal advice should feed counterparty standing or a lien guard is a core rule; the UI reflects the gate that exists.
- Named law-firm identity and portraits are catalog content, not gameplay logic.
