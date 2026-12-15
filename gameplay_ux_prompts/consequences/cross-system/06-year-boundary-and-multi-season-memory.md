# Year boundary and multi-season memory - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md`. Focus: how a player opens a new year and sees exactly what the last one carried forward.

## Player fantasy

You want the new year to feel like a season opening, not a save file wiping. The weeds you let seed, the compaction you caused in the wet, the block you never pruned, the debt you rolled and the buyer you disappointed should all be waiting in the New Year briefing - legible, attributed to last year, and priced into what happens next.

## Goals

- **A carried ledger, not a fresh start:** every legacy item appears with its source year and its current effect.
- **Advisory is not debt:** a projection such as the weed seedbank forecast or the compaction uplift is clearly labelled and never priced as persisted damage.
- **One NAV basis:** the year-end NAV and the new-year opening NAV use the same basis and reconcile.
- **Debt is not forgiven or doubled:** unpaid obligations carry, charge once and show their interest.
- **Standing follows you:** a buyer default or a neighbour complaint changes next year's terms.
- **Disease and holds still bind:** a carried quarantine or withdrawal still refuses a sale.
- **Nothing resets silently:** a field that clears at the boundary is reported as a gap, not hidden.

## Where it appears

- **Guided Farm:** the Year-end summary, the New Year briefing, the Journal, the Records carryover filter, the field history tab, the perennial block card and the buyer standing card.
- **Manual:** the season and finance tool groups with entity pickers, plus the `end_phase` action - brief.
- **AI cockpit:** the carried state at day 365, the notices re-issued, and any stamp that failed to carry - brief.

## Core loop

1. **Notice** the late-season preview: what is likely to carry.
2. **Choose** what to fix before the boundary - rip, prune, treat, repay - and what to accept.
3. **Confirm** the cost and the expected reduction in carried damage.
4. **See** the year-end summary and then the New Year briefing with the same items.
5. **Plan** the first week around the carryover instead of discovering it mid-season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Preview carryover | Year-end card | None | Lists expected carried items with their source year |
| Open source record | Carryover row | Record id | Jumps to the field, herd, lot or payable that caused it |
| Rip or cover crop | Field history | Field, depth | Reduces compaction over a real cost and time |
| Prune block | Perennial card | Block | Reduces the care debt; the age and history remain |
| Treat or test herd | Herd card | Service | Advances the episode; the hold remains until it clears |
| Pay obligation | Finance desk | Amount | Reduces the payable once; interest stops on the paid part |
| Renew or renegotiate | Buyer card | Contract | Updates terms from standing; no reset of the history |
| Review advisory | Field card | Projection | Shows the labelled projection without changing state |
| Filter briefing | New Year briefing | Section picker, source year, carried / advisory | Narrows the list without hiding a carried hold or payable |
| Pay toward a payable | Payable wall | Payable picker, amount in dollars bounded to the outstanding principal and defaulted to the full balance | Shows the interest saved and the remainder before confirm; posts once |

## Screens and panels

- **Year-end summary:** sections for soil, disease and quarantine, perennials, stored lots, money, standing and notices, each with a total.
- **New Year briefing:** the same sections reopened with "carried from year N" chips and a short plain sentence per item.
- **Carryover row:** name, source year, current value, what reads it this year and the enabling action.
- **Advisory row:** a "projection" chip, the model that produced it and an explicit "does not change your farm" note.
- **Payable wall:** each obligation with principal, interest marker, due day and what happens if unpaid.
- **Standing card:** buyer and neighbour standing with the event that moved it and the next-year term.
- **Perennial block card:** age, training system, crop load, yield history and payback.
- **Notices card:** this year's notices only, each with its year stamp.
- **Empty state:** "The first year has nothing to carry yet. The briefing will fill as seasons end."

## Feedback and consequences

- **Before commitment:** the late-season preview says what will carry if nothing changes, and what each fix would remove.
- **After commitment:** the year-end summary counts the carried items and the NAV effect once; the briefing repeats the same numbers.
- **Never hide:** a carried hold, a payable, a lowered grade, a perennial debt or a projection that is not a debt.
- **Prior-year notices:** a notice from last year is archived, not shown as a current deadline.
- **Duplicate postings:** "This obligation was already charged at the boundary. Paying again would only reduce principal."
- **Unavailable numbers:** a legacy with no published value shows "not reported this year" rather than a number.
- **The deal before you commit:** the rip, prune, treat, pay or renew dialog shows the carried value today, the cost now, the expected reduction and the part that will still carry - line for line against the briefing row that sent you there.
- **Receipt in the dialog:** the year-end card and the New Year briefing share one itemized ledger; after a fix is paid, the row shows what was removed, what remains and the year stamp, and the briefing repeats the same numbers.

## Progression and unlocks

- **New player:** the first year boundary with a short briefing - one field, one notice, one cash line.
- **Mid game:** carried disease, a lot hold and the first unpaid obligation.
- **Later:** perennial blocks, buyer standing and a multi-year compaction record.
- **Mastery:** the player manages the carry deliberately, trading a cost now for a cleaner opening.

## Failure and recovery

- "This field carries three years of weed seedbank. The projection is advisory; the seedbank is real." -> Open the field record.
- "Deep compaction persists from year 2. The uplift figure is a projection, not a charge." -> Rip or cover crop.
- "The block was not pruned. Age and care debt carry into this year." -> Prune.
- "A herd quarantine started last year and still applies. Livestock outlets will refuse." -> Treat or wait.
- "This payable carried with interest. It is charged once in the new year." -> Pay.
- "A buyer default from last year lowers this year's terms." -> Review the standing card.
- "This notice is from last year and is archived. The current deadline is on the Journal." -> Open the current row.

## Workers and automation

- Seasonal crew for ripping, pruning and hauling appear as work orders with their cost and their window.
- Automation does not clear a carried state; a queued task reads the same year-stamped record.
- The briefing shows which carried items have a scheduled fix and which are still unplanned.

## Accessibility and comfort

- Keyboard path: Year-end summary -> section -> carryover row -> source record -> action.
- Carried and advisory states are icon plus text plus year stamp, never color alone.
- Numbers carry units and their basis; NAV buckets are listed, not implied.
- Reduced motion: the year transition is a static summary; no sweeping animation is required.
- Plain words for "carryover", "seedbank", "compaction", "standing" and "payable" with first-use tooltips.
- The briefing reads as headed sections at 360 px, one section at a time, and the NAV bucket table never scrolls sideways.
- A carryover row's accessible name is its visible sentence ("Carried from year 2: weed seedbank - projection"), and axe reports no serious or critical violations on the briefing and the payable wall.

## Player mental model and learnability

- **Prerequisites:** a year is a long cycle, actions late in one season affect the next, and a projection is not a promise.
- **Likely misconception:** "A new year is a clean start." The correction: the briefing is the old year's ledger reopened with the same numbers.
- **First success:** finding one carried item in the briefing and clearing it with a planned action.
- **Teaching order:** notices -> soil legacy -> stored lots -> disease and holds -> debt -> standing -> perennial blocks.
- **Safe practice:** practice mode with a two-year run and a labelled projection beside its persisted field.

## Usability risks

- **A stale notice reads as a current deadline** - prevention: year-stamped notices with an archive state; recovery: the Journal shows only current rows.
- **A projection is read as a debt** - prevention: a distinct projection chip and "does not change your farm" copy; recovery: the field record separates persisted and advisory values.
- **Carried items are buried in a long briefing** - prevention: sections ranked by money and deadline with a one-line summary at the top; recovery: the Records carryover filter.
- **Trust risk: NAV changes at rollover with no explanation** - prevention: the year-end and opening NAV show the same buckets and a delta line; recovery: each delta links to its record.
- **A fixed item still shows as carried** - prevention: the row state comes from the same year-stamped record the engine reads, never a local cleared flag; recovery: reopening the briefing shows the resolved row with its receipt.
- **A partial payment is read as settled** - prevention: the payable row keeps the remaining principal and interest marker after a part payment; recovery: the finance desk shows the posting and the balance.

## Emotional experience and pacing

- **Before:** seasonal fatigue mixed with the urge to finish things.
- **During:** the weight of reading the briefing - some of it earned, some of it preventable.
- **After:** resolve when the carry is planned; relief when it is smaller than feared.
- **Peak and ending:** the peak is a briefing that is fully legible and fully attributed; the ending is the first planned action of the new year. Remove the feeling of being ambushed.

## Juice and feedback moments

- **Year wraps** (level 3, once per boundary): the summary gathers into one dated card; reduced motion: static card; sound: a low seasonal bell, opt-in.
- **Carryover row stamps** (level 1): each row gets its "from year N" chip as it is read; reduced motion: chips present immediately; sound: none.
- **Obligation paid** (level 2): the payable line settles to zero and the interest marker dims; reduced motion: final numbers; sound: one quiet ledger click, opt-in.

## Open questions

- How long can the New Year briefing be before a student stops reading it?
- Should advisory projections share a screen with persisted carryover at all?
- Which carried item should the game force the player to confront first - the most expensive or the nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every carried item names its source year, current effect and enabling action.
- [ ] Advisory projections are visually and verbally distinct from persisted damage.
- [ ] No carried field resets silently at day 365.
- [ ] The closing and opening NAV reconcile on one basis.
- [ ] A carried obligation posts once, with no duplicate charge.
- [ ] A carried hold or quarantine still refuses a sale in the new year.
- [ ] The briefing filters by section, source year and carried versus advisory without hiding a hold or a payable.
- [ ] A payment amount is bounded to the outstanding principal, defaults to the full balance and shows the interest saved before confirm.
- [ ] Every pre-boundary fix dialog shows current value, cost, expected reduction and residual carry before confirm, and its receipt repeats them.
- [ ] The New Year briefing has no horizontal overflow at 360 px and every row action is a 44 px target.
- [ ] Axe reports no serious or critical violations on the briefing and the payable wall.

## Core dependencies (out of scope)

- Rollover order, carryover durations and which stamps persist are engine rules; the briefing displays them.
- NAV, forced-liquidation and terminal payout bases are engine scoring truth.
- Standing, buyer terms and community multipliers are engine models; the card shows the result.
- Perennial profiles, rotation intervals and soil legacy factors are engine calibration; the UI reads them.
