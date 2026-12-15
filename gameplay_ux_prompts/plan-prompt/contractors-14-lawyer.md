# Lawyer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-14-lawyer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A contract lands on your desk with clauses you skim and a deadline you almost miss. You hire a lawyer - the most expensive professional on the farm, with the longest wait - to read the fine print, flag the trap and back you in a dispute. Six days is a long time when the signing date is close.

## Goals

- Let the player engage a lawyer for contract review, dispute support and negotiation help.
- Make the six-day lag a planning problem: engage before signing, not on the eve of the deadline.
- Turn the returned advice into a real gate: a reviewed contract can be cleared or blocked, and a lien-release guard can stop a sale.
- Keep the no-conflict posture honest and the $300 fee posted once.
- Make the lawyer's standing effect explicit: standing-neutral unless a real caller exists.

## Where it appears

- **Guided Farm:** Records -> Contracts inbox with risk badges and "Ask a lawyer"; lawyer panel; pending-consult card with a six-day countdown; review verdict card with clause flags; negotiation support card; sale gate banner when a lien is unreleased.
- **Manual:** request_consultation form (specialist: lawyer, topic: contract); contract detail; negotiation panel; lien release flow; professional-fee ledger line.
- **AI cockpit:** the trace shows the agent reading a contract, checking the deadline, engaging the lawyer, waiting six days, then applying the verdict to a sale or negotiation. A decision line records the timing math.

## Core loop

1. **Notice** - a contract card appears with a risk badge and a signing deadline.
2. **Read** - open the contract: parties, terms, termination, lien clauses and the deadline.
3. **Engage** - request a review with the contract attached; pay $300 and see the reply day.
4. **Receive** - after six nights, read the verdict: cleared, flagged clauses, or do-not-sign, with confidence and a plain-language explanation.
5. **Act** - renegotiate, accept, or walk away; in a dispute, use the negotiation support. Next: record the outcome and revisit if terms change.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open contract | Contracts inbox | Contract | Terms, risk badge, deadline |
| Ask a lawyer | Contract card | Brief, contract ID | Charges $300; queues a 6-day reply |
| Track reply | Consult card | - | Reply day and status |
| Read verdict | Reply card | - | Cleared / flagged / do-not-sign |
| Renegotiate | Negotiation card | Terms, counterparty | Opens a negotiation round |
| Accept contract | Contract card | Confirm | Signs only if the verdict allows |
| Dispute help | Negotiation card | Dispute details | Advice for the negotiation path |
| Release lien | Sale gate | Asset, proof | Clears the lien before a sale |
| Cancel consult | Consult card | Confirmation | Standing and fee outcome stated |
| Send a contract for review | Contract card | Contract from an inbox picker (counterparty, value, deadline - never a typed id); brief with examples; fee $300 fixed | The reply day is computed against the signing date, and a miss shows "replies after the signing date" before Submit |

## Screens and panels

- **Lawyer panel:** "$300 - replies in 6 days - contract specialist", a no-conflict note ("Does not sell the contracts it reviews"), and a warning that the six-day lag is the longest of any specialist.
- **Contract inbox:** cards with counterparty, value, deadline and a risk chip (Standard / Unusual terms / High risk) derived from visible clauses.
- **Pending consult card:** a six-day progress strip, the attached contract, and "reply day X".
- **Verdict card:** a headline (Cleared / Review these clauses / Do not sign), clause-by-clause flags with severity, confidence and a note that advice is not a guarantee.
- **Negotiation card:** current terms, proposed terms, leverage hints, and a round button.
- **Sale-gate banner:** "This asset has a lien. Release it before selling." with the lien amount, holder and "Ask a lawyer / Release" actions.

## Feedback and consequences

- **Before engaging:** fee, six-day reply, deadline and a warning if the reply would miss it.
- **After engaging:** fee posts; the contract shows "Under review - do not sign yet" if the deadline allows.
- **At verdict:** the contract's sign button changes state; a do-not-sign verdict explains the risk and offers renegotiation.
- **At a sale with a lien:** the sale is blocked with the reason and the release path; no silent netting.
- **Standing:** the panel says "The lawyer does not affect buyer or lender standing" unless a real caller proves otherwise; never a fake reputation bar.
- A second opinion is available if the confidence is low.
- **In-dialog receipt:** the consult receipt states the $300 fee, reply day and "under review - do not sign yet"; the verdict persists on the contract card as a state (cleared / flagged / do-not-sign), never a toast; a lien release ends with its own receipt (asset, lien amount, holder, cleared). Each stays until dismissed.
- Before paying, the panel shows the deal as one block (fee, reply day, signing date, whether the reply arrives in time), so the timing decision is made with both dates on screen.

## Progression and unlocks

- Unlocks with the first contract or the first dispute.
- First task: review one contract and act on the verdict.
- Later layers: recurring contracts, negotiation rounds, lien releases before big sales, and planning the six-day lag across a busy season.
- Complexity grows with contract value and deadline pressure, not with legal jargon.

## Failure and recovery

- **Deadline too close:** "The lawyer replies in 6 days, after this contract's signing date. Sign with the risk or ask the counterparty for an extension." with both actions.
- **Insufficient cash / duplicate request:** specific copy; the duplicate is deduped.
- **Out-of-scope brief:** point to the accountant for tax or the union rep for wages; no charge.
- **Expired or failed reply:** fee outcome is stated and the review can be retried.
- **Blocked sale:** the banner persists until the lien is released; it never disappears on a tick.
- Cancellation states consequences first and never mints cash back.

## Workers and automation

- The lawyer is a counterparty; standing appears in the panel and Records directory, with an explicit "no standing effect" note when true.
- No crew, field or machine is bound; the panel says the only effects are the consult record and the fee.
- The plan queue can chain "review -> negotiate -> sign" with a preview of the reply day.
- In AI mode the agent may engage and act on the verdict; the cockpit shows the contract risk and deadline reasoning.

## Accessibility and comfort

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
- **Ignoring a do-not-sign verdict** - prevention: the sign button changes state after the verdict; recovery: the verdict explains the risk and opens renegotiation.
- **Selling a pledged asset without releasing the lien** - prevention: the sale-gate banner shows the lien amount and holder; recovery: the release flow is linked from the banner and the banner persists until released.
- **Assuming the lawyer changes reputation** - prevention: the panel states there is no standing effect unless a real caller exists; recovery: no fake reputation bar is shown.
- **An unclassified clause read as standard** - prevention: unreviewed clauses show "not assessed", never a green Standard chip; recovery: the verdict lists what was and was not reviewed.
- **A disabled "Release lien" with no reason** - prevention: the button states the missing proof ("needs the release document") beside it; recovery: the flow links to requesting it from the lien holder.

## Emotional experience and pacing

- **Before:** mild dread - fine print, a deadline and an expensive professional.
- **During:** patience during six days that feel long against the signing date.
- **After:** clarity when the verdict is plain-language and actionable.
- **Peak and ending:** the verdict card's headline is the peak; the renegotiated or signed contract is the ending. Remove the feeling that legal help is only for experts.

## Juice and feedback moments

- **Pending consult strip** (level 1): the six-day progress strip shows "Day 3 of 6" as text; reduced motion: same; sound: none.
- **Verdict arrives** (level 2): the headline is announced and the clause flags list expands by severity; reduced motion: static list; sound: gavel tap, opt-in.
- **Renegotiation round** (level 2): the terms table shows current versus proposed with leverage hints; reduced motion: same; sound: paper rustle, opt-in.
- **Lien sale gate** (level 1): the banner holds the sale with the lien amount and release action; reduced motion: same; sound: none.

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
