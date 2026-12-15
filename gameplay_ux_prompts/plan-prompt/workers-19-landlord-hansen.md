# Landlord Hansen (named lessor) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-19-landlord-hansen.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Hansen is not an abstract landlord key: he is the named person behind forty acres you farm. You know his standing, his renewal dates and his terms, and you treat the lease like the long-term relationship it is.

## Goals

- Give the named lessor a face in the UI: a named card, a standing band and a lease history.
- Make the lease-to-lessor link visible: this field, this lease, this landlord.
- Make standing move real terms and appear in the farm's value.
- Keep deadlines and conservation terms impossible to miss.
- Keep it professional: a working relationship, not a social life.

## Where it appears

- **Guided Farm:** the Landlord directory, the Hansen lease card, the Renewals calendar and the standing panel.
- **Manual:** negotiation, rent and lease tools with the named lessor selected.
- **AI cockpit:** a lease job view with the lessor, terms, rounds, deadlines and standing.

## Core loop

1. **Notice.** A lease card says "Hansen lease renews in 30 days".
2. **Choose.** Open the lessor and review terms, standing and history.
3. **Negotiate or renew.** Compare forms and make a counter if the window allows.
4. **Confirm.** Preview rent, restrictions, standing and the next deadline.
5. **Live with it.** Rent posts, conservation terms show on the fields, and the next renewal starts from standing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View the lessor | Landlord directory | card | Detail with standing, leases and history |
| Compare lease forms | Lease card → Compare | fixed / flex / share / grazing | Side-by-side estimates |
| Negotiate | Lease card → Negotiate | counteroffer | A round is consumed and terms respond |
| Renew | Lease card → Renew | term | Lease extended and deadlines reset |
| View conservation terms | Lease card → Restrictions | none | Plain-language terms and clawback risk |
| Pay rent | Rent ledger | amount | Rent obligation settled once |
| Choose a renewal term | Renew | term length from the allowed list | The next deadline and rent are shown before signing |

## Screens and panels

- **Lessor card:** "Hansen, named lessor", standing band, acres leased, active leases and next deadline.
- **Lease card:** field, terms, rent, start and end dates, restrictions and a link to the lessor.
- **Standing panel:** score, band, recent changes with reasons.
- **Renewals calendar:** all deadlines for this lessor, with an "act by" date.
- **Rent ledger:** due, paid, late.
- **Empty state:** "No leases with Hansen yet."

## Feedback and consequences

- **Before commitment:** rent, worst case, standing effect and the deadline.
- **Warnings:** "Renewal notice is due in 5 days." "A conservation breach can trigger a clawback."
- **After commitment:** a signed lease, a rent obligation and a calendar entry.
- Deadlines never silently pass; a missed one is recorded with its consequence.
- **The deal, visible before commitment:** the renewal preview restates term, rent, restrictions and the next act-by date before the signature.
- **In-dialog receipt:** a signed renewal or paid rent line stays in the card with the amount and date and a link to the ledger, never only a toast.

## Progression and unlocks

- **First leased field:** the named lessor appears with a simple renewal.
- **First negotiation:** the rounds view.
- **After a good year:** more lease forms and options.
- **Later:** conservation terms, clawbacks and multi-lease management.

## Failure and recovery

- **Missed notice:** "The renewal window closed. Contact the lessor to see if a late offer is possible." Button: Request new offer.
- **Failed negotiation:** terms stay as they were and the offer closes with a reason.
- **Conservation breach:** a clawback line appears with a payment plan.
- **Rent short:** "Cash is short for rent." Buttons: Sell grain, Borrow, Contact lessor.

## Workers and automation

- Counterparty, not a worker; standing bands match crew and neighbours.
- Reminders are automatic; signatures are not.
- AI mode can propose terms, but the player confirms each round.

## Accessibility and comfort

- Deadlines as text plus countdown, not only color.
- Lease comparison as a labelled table that stacks on narrow screens.
- Standing as number plus band.
- Currency formatting consistent across the ledger and the card.
- Reduced motion disables the negotiation meter animation.
- Focus is trapped in the signing dialog and destructive actions are separated.
- The lease card, comparison table and renew action are keyboard-complete, the card stacks at 360 px with no horizontal overflow, and Renew and Pay rent keep 44 px targets.
- Axe is clean of serious/critical violations in the signing dialog, and the act-by date's accessible name states the date and the days left as visible text does.

## Player mental model and learnability

- **Prerequisites:** the student has leased or rented a field and understands rent as a recurring cash obligation.
- **Likely misconception:** the landlord is automated and a missed renewal is harmless. The lease card must show the act-by date and what a missed window costs.
- **First success:** open the Hansen lease card, compare two lease forms, and renew with rent and the next deadline visible.
- **Teaching order:** who Hansen is behind the field, the lease terms, renewing on time, negotiating a counter, then conservation terms and clawbacks.
- **Safe practice:** lease-form comparison is read-only until signing, and a counter previews its standing and terms effect before any round is consumed.

## Usability risks

- **Missing the renewal notice** - prevention: the Renewals calendar shows the act-by date with a countdown and an alert; recovery: Request new offer explains that the window closed and what a late offer may cost.
- **Signing without seeing the conservation restriction** - prevention: Restrictions sits on the lease card beside the terms with the clawback in dollars; recovery: a signed lease keeps the clause visible and offers a payment plan.
- **Treating a negotiation as a guaranteed win** - prevention: each round shows standing and rounds remaining; recovery: a failed negotiation keeps the old terms and explains why.
- **Renewing without seeing the next act-by date** - prevention: the renew dialog shows the new deadline before the signature; recovery: the calendar keeps both the old and new dates until the lease posts.
- **A rent line counted twice** - prevention: the ledger marks a payment settled once with its date; recovery: a repeated attempt is refused with the original receipt shown.

## Emotional experience and pacing

- **Before:** respect and a little pressure - a real person holds this land.
- **During:** the negotiation should feel like a business conversation, with standing and rounds visible.
- **After:** security when a renewal lands; a clear plan when rent is short.
- **Peak and ending:** signing a renewed lease at a fair rent is the peak; the calendar clearing for another year is the ending. Remove the feeling that Hansen is a faceless toll booth.

## Juice and feedback moments

- **Lease signed** (level 2): the signature line draws and the calendar entry appears; reduced motion: instant entry; sound: pen scratch, opt-in.
- **Negotiation round** (level 1): the terms table updates with the counter and rounds left; reduced motion: same; sound: none.
- **Renewal countdown** (level 1): the deadline row moves from calm to urgent in words as well as color; reduced motion: same; sound: one reminder ping, opt-in.

## Open questions

- Does naming the lessor make students treat the lease more seriously, or just add flavour to the same form?
- How harsh should a missed renewal be - a lost field, a higher rent, or only a late fee?
- Are conservation terms understood before the first clawback, or does only the clawback teach it?

## Acceptance criteria

- [ ] A student can identify Hansen as the lessor behind a field and see the lease terms.
- [ ] A renewal deadline is visible with an act-by date and an alert.
- [ ] Standing changes with a reason and affects terms.
- [ ] Conservation restrictions and clawback risk are explained before signing.
- [ ] Rent posts once and appears in the farm's finances.
- [ ] A missed deadline has a visible consequence and a recovery path.
- [ ] No raw tool name, JSON or lessor id appears on the lease card; it reads "Hansen, named lessor" and links the field to the lease.
- [ ] Renewal term and rent fields are bounded with defaults, and the comparison table labels every figure as an estimate or a settled term.
- [ ] The renewal preview shows rent, restrictions and the next act-by date, and signing or paying ends in an in-dialog receipt linked to the ledger.
- [ ] A rent payment settles once; a repeat attempt shows the original receipt and is refused.
- [ ] At 360 px the card and comparison stack without horizontal overflow, axe is clean of serious/critical violations, and a test names the act-by alert.

## Core dependencies (out of scope)

- Negotiation profiles, rent settlement, clawback and standing math are engine rules. The UX visualizes them.
- The named lessor catalog entry is catalog data; the UX reads it.
- No social or home-life relationship with the lessor is simulated.
