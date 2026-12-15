# Cooperative representative (Prairie Growers Co-op) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-13-cooperative-representative.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are a member-owner of the local co-op, not just a customer. You deliver grain, earn patronage, answer capital calls, build equity and keep your standing good, because the co-op is both a neighbour and your best marketing channel. The competitor up the road wants the same business, but the co-op knows your name.

## Goals

- Make membership a living relationship: equity, calls, patronage, deliveries, standing.
- Teach the commitment: a capital call has a due date and a consequence.
- Make the premium real and conditional: contracted delivery of conforming grain earns more than spot.
- Keep the co-op distinct from the competing NPC farm at every touchpoint.
- Make default and recovery understandable: missing a call or delivery is costly but not the end.

## Where it appears

- **Guided Farm:** the Co-op card in Neighbours, the Membership panel, the Delivery contract tracker, the Capital call banner and the Patronage statement.
- **Manual:** community, co-op and marketing tools in the tool browser with forms for joining, delivering and answering calls.
- **AI cockpit:** a co-op job view with equity, calls, deliveries, premium and standing over time.

## Core loop

1. **Notice.** The co-op card says "Capital call due in 14 days", "Delivery window opens Monday" or "Patronage paid".
2. **Choose.** Open the membership panel and pick an action: join, deliver, pay a call or read the statement.
3. **Confirm.** Preview the equity change, cash movement, premium versus spot, and standing effect.
4. **See.** Equity and cash update, the delivery tracker advances, and the journal records it.
5. **Next.** Keep delivering to meet the commitment, answer the next call, or repair standing after a miss.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Join the co-op | Co-op card → Join | membership share | Membership starts and equity appears |
| Deliver grain | Delivery tracker → Deliver | lot, quantity, window | Delivery recorded, premium previewed and settled |
| Pay a capital call | Banner, or Membership panel | call, funding source | Call settles and equity is preserved |
| Read patronage | Membership panel → Statement | year | Cash and retained equity shown |
| Leave the co-op | Membership panel → Leave | reason | Standing penalty and rejoin cooldown disclosed |
| Check standing | Co-op card | none | Standing band and history |
| Recover a default | Notice → Repair | payment or delivery | Penalty shown and standing path explained |
| Choose a delivery lot | Delivery tracker → Deliver | lot, quantity bounded by the bushels left on contract | Premium versus spot and grade eligibility previewed before confirm |

## Screens and panels

- **Co-op card:** name, kind badge, distance and bearing, standing band, member status, equity value and the next obligation.
- **Membership panel:** a ledger-style summary: equity, haircut note, calls outstanding, patronage earned, cash received.
- **Capital call banner:** amount, due date, days left, effect of missing it, and Pay or Plan buttons.
- **Delivery contract tracker:** bushels committed, delivered and remaining, with a progress bar and each delivery's premium.
- **Patronage statement:** volume delivered, rate, cash share and retained share, per year.
- **Competitor card:** the Prairie competitor farm is shown separately with a "Competing farm" label, never inside the co-op card.
- **Empty state:** "Not a member yet. Join to access contracted deliveries and patronage."

## Feedback and consequences

- **Before commitment:** the exact premium above spot, the standing effect, the equity change and the cash movement.
- **Warnings:** "Capital call due in 3 days." "You've delivered 60% of your contract with 2 weeks left." "Leaving costs 5 standing and a 30-day rejoin wait."
- **After commitment:** journal lines, updated equity and cash, a standing delta with a reason, and a statement entry.
- A missed call shows a penalty and an equity write-down, never a silent reset.
- **The deal, visible before commitment:** the delivery and call dialogs restate lot, bushels, premium above spot, equity change and cash after before confirm.
- **In-dialog receipt:** each delivery, call payment or patronage read ends in the panel with the settled lines and "Do another", not only a journal entry.

## Progression and unlocks

- **First sale season:** the co-op card and joining offer.
- **After joining:** patronage and delivery contracts.
- **After the first capital call:** the call workflow and equity panel.
- **After the first default:** the repair path.
- **Later:** multi-year patronage history, premium contracts and comparison with spot.

## Failure and recovery

- **Missed capital call:** "The call was missed. Standing fell and 5% of equity was written down." Buttons: Pay late if allowed, Rebuild standing.
- **Missed delivery:** "Contract shortfall. A default penalty applies." Button: Deliver what's left, Explain.
- **Standing collapse:** worse terms or exclusion, with the reasons listed.
- **Wrong entity confusion:** if a delivery was sent to the competing NPC by mistake, the UI must show it as a separate counterparty and offer a clear correction path where the engine allows.
- **Premium on failing grain:** "This lot doesn't meet the contract grade. The premium won't be paid." Button: Regrade, Deliver elsewhere.

## Workers and automation

- The co-op representative is a counterparty. The same standing band vocabulary as crew and neighbours is used everywhere.
- No automatic capital-call payment. The player can pre-fund a reserve, and the banner says whether funds are available.
- Standing rotations are irrelevant here; this is a relationship, not a crew role.
- AI mode shows the call and delivery decisions with their economic rationale and results.

## Accessibility and comfort

- Capital call amounts and due dates are shown as text plus a countdown.
- Equity and patronage are formatted consistently and broken into labelled rows.
- Standing bands pair color with words.
- Delivery progress is a bar plus "1,200 of 2,000 bu".
- Reduced motion disables bar animation; the value stays.
- Leaving the co-op is a two-step confirmation with the penalties spelled out.
- Join, deliver, pay a call and the patronage statement are reachable by keyboard, the membership panel and tracker stack at 360 px with no horizontal overflow, and Deliver, Pay and Join keep 44 px targets.
- Axe is clean of serious/critical violations on the membership panel, and the capital call banner's accessible name states the amount and due date rather than "Call #3".

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold and that a co-op is owned by its members.
- **Likely misconception:** a co-op is just another buyer. Membership brings equity, capital calls with due dates, patronage and a delivery premium that is conditional on grade.
- **First success:** join, deliver one conforming lot, and see the premium settle above spot on the statement.
- **Teaching order:** joining and equity, delivery and premium, the capital call, then the patronage statement and the repair path.
- **Safe practice:** the first capital call is small and the banner shows the penalty before it can be missed.

## Usability risks

- **Missing a capital call** - prevention: the banner shows amount, due date and the consequence; recovery: `Pay late if allowed` or `Rebuild standing`.
- **Delivering non-conforming grain for the premium** - prevention: the contract grade is on the tracker; recovery: `Regrade` or `Deliver elsewhere`.
- **Confusing the co-op with the competing farm** - prevention: the competitor card is separate with its own label; recovery: each delivery names its counterparty.
- **Reading patronage as cash** - prevention: the statement splits cash share and retained equity; recovery: the membership panel shows both.
- **Treating equity as spendable money** - prevention: the equity row carries a "not spendable" note beside the haircut; recovery: the membership panel shows what a capital call would draw from cash instead.
- **A capital call payment defaulting to a funding source the player did not choose** - prevention: the source picker shows cash and reserve with balances and defaults only when one is sufficient; recovery: the banner keeps the call unpaid and says why.

## Emotional experience and pacing

- **Before:** belonging at the membership panel.
- **During:** the commitment of deliveries and calls.
- **After:** pride at a patronage statement; accountability after a default.
- **Peak and ending:** the patronage statement is the ending. Remove the feeling that equity is abstract money.

## Juice and feedback moments

- **Delivery settled** (level 2): the tracker advances and the premium line posts above spot; reduced motion: instant numbers; sound: none.
- **Capital call paid** (level 2): the banner clears and equity stays whole; reduced motion: same; sound: none.
- **Patronage statement** (level 1): the statement rows fill with cash and retained shares; reduced motion: same; sound: none.

## Open questions

- Do students value equity when it is not spendable today?
- Is the premium over spot enough to make the co-op feel worth the commitment?
- Should leaving the co-op be available at all, or does it invite a trap?

## Acceptance criteria

- [ ] A student can join the co-op, deliver grain and see a premium without reading JSON.
- [ ] A capital call shows amount, due date and consequence before the player acts.
- [ ] The co-op and the competing NPC farm are never conflated in any screen.
- [ ] Missing a call or a delivery has a visible penalty and a recovery path.
- [ ] Equity is visible in the membership panel and reflected in the farm's value.
- [ ] A non-conforming lot cannot collect the premium.
- [ ] No raw tool name, JSON or co-op id appears on the membership panel; equity rows say what they are and whether they are spendable.
- [ ] Capital call amount, due date, funding source and consequence are all visible before Pay, and the cash after paying is previewed.
- [ ] Every delivery, call payment or patronage read ends in an in-dialog receipt with the settled lines and a "Do another" action.
- [ ] Missing values (unposted patronage, pending equity) read "not published yet", never zero.
- [ ] At 360 px the panel and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the premium-only-on-conforming-grade behaviour.

## Core dependencies (out of scope)

- Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules. The UX displays them.
- The co-op catalog entity and the NPC farm are catalog data; the UX reads them.
- No home-life or social relationship with the co-op is simulated.
