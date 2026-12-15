# Grazing disaster aid - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-07-grazing-disaster-aid.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The pasture burned up and the herd has nothing to graze." The player learns that grazing aid is its own program with its own pool and its own evidence - not a second button on the feed-aid screen - and that recovery has to be honest: you cannot collect the same loss twice.

## Goals

- Make grazing aid visibly distinct from feed aid: different rate, different pool, different documents, different event kinds.
- Require a qualifying forage-disaster event on the loss day and pasture records from state, not a self-attested loss.
- Enforce the same discipline: 30-day notice window, 45-day payment lag, one claim per event.
- Teach the double-recovery rule: feed aid, grazing aid and insurance cannot all pay for the same loss.
- Post one state-derived payment from the grazing pool and keep it durable through the year boundary and NAV.
- Let a second season reuse nothing from the first.

## Where it appears

- **Guided Farm:** a grazing-loss notice in the inbox when a forage event hits; a comparison strip "Grazing aid vs feed aid" in the program card; a pasture-evidence chip; the claim tracker.
- **Manual:** Records → Programs → Disaster aid → Grazing; herd/pasture detail; claim form; read-only status; the ledger receipt.
- **AI cockpit:** the trace shows the model choosing the grazing program for a forage event (not feed aid), filing the pasture evidence, and handling the double-recovery check.

## Core loop

1. **Notice** - a forage event banner with its kind, loss day and 30-day window.
2. **Check the right program** - the card shows why this is grazing aid: the event kind, the rate and the pool are grazing-specific. A pointer explains when feed aid would apply instead.
3. **Gather evidence** - pasture and acreage records from the farm, plus the required documents; missing items are named.
4. **File** - review event, loss day, pasture acres, documents and the state-derived estimate, then confirm.
5. **Wait** - the pending receivable shows the due day 45 days out and the pool it will draw from.
6. **Settle** - the payment posts once; the receipt shows the grazing rate and the pool remaining.
7. **Compare** - the recovery panel shows what was already recovered from feed aid or insurance for this event, so no double count is possible.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open grazing notice | Inbox | None | Event kind, loss day, window close, documents |
| View program terms | Disaster aid → Grazing | Program | Grazing rate, pool, cap, documents |
| Review pasture evidence | Evidence panel | Herd/pasture | Acres, forage condition record, loss summary |
| File grazing claim | Claim form | Event, documents, confirmation | Unique kind/event/field/year key |
| View recovery overlap | Recovery panel | Event | Feed aid, grazing aid, insurance already claimed |
| Check claim status | Grazing page | None | Filed/pending/paid/rejected, due day, pool |
| View receipt | Ledger | None | Amount, rate, pool after, NAV effect |

- The claim form's event picker lists only qualifying forage events with kind and loss day (never an event id), pasture acres and the loss summary come read-only from state with units, and the estimate is read-only text - the inputs are document rows and the final confirm, with no amount field.

## Screens and panels

- **Grazing notice card:** event kind, loss day, window countdown, pasture affected, and "File grazing claim".
- **Program comparison strip:** two columns - Feed aid / Grazing aid - with event kinds, rate, pool, documents, so the player sees they are different programs.
- **Pasture evidence panel:** pasture acres from the farm, recorded forage condition, the qualifying event, and a warning when the evidence does not match the loss.
- **Claim form:** event restricted to qualifying forage events, read-only loss summary, document rows, state-derived estimate, confirmation.
- **Recovery overlap panel:** a small table listing each recovery source and amount for this event, with a clear "remaining eligible" figure.
- **Tracker:** notice → filed → approved → payment due → paid, with the pool bar beside it.

## Feedback and consequences

- **Before filing:** documents missing, estimate, pool remaining, and the recovery overlap warning ("Insurance already paid $X for this event; the maximum remaining aid is $Y").
- **After filing:** claim reference, receivable journal line, due date.
- **On payment:** other-income ledger line, receipt, NAV delta, pool decrement.
- **Warnings:** no active forage event, wrong program chosen, notice window closed, missing document, duplicate claim, pool exhausted, double-recovery cap reached.
- **Never:** an editable amount. The player documents a real forage loss; the program calculates.
- **The deal before the trigger:** the review step restates the event kind, loss day, pasture acres, documents, the state-calculated estimate and the remaining eligible amount after other recoveries in one block before confirm.
- **In-dialog receipt:** filing ends in a receipt stage with the claim reference, the 45-day due day and "View tracker" / "Done"; the payment receipt keeps the amount, grazing rate, pool after and NAV delta until dismissed.

## Progression and unlocks

- Appears on the first qualifying forage-disaster event, usually after the player has livestock and pasture.
- First task: choose grazing aid over feed aid with the comparison strip open.
- Later layers: stacked recovery sources, multiple fields/herds, pool timing across a season, and comparing replanting pasture versus buying feed.
- History makes the second event faster to handle.

## Failure and recovery

- **No qualifying forage event:** "Grazing aid covers forage-disaster events. There is no active forage event on the loss day." with the event list.
- **Chose feed aid for a grazing event:** the form explains the mismatch and offers the grazing program.
- **Notice window closed:** the closed date and any remaining support.
- **Missing pasture evidence:** "No pasture record supports this loss." with where to record it.
- **Duplicate claim:** "A grazing claim for this event already exists." with its status.
- **Double recovery:** the remaining eligible amount shrinks to zero and the panel explains which sources were already paid.
- **Pool exhausted:** the pool figures and what happens to the claim.
- Every rejection is specific and non-destructive.

## Workers and automation

- Pasture inspection and document gathering can involve the vet or a crew duty; the checklist links to them.
- The plan queue can stage "review pasture → gather documents → file" with a dry run.
- In the AI cockpit, the model's choice of program and its recovery check are visible; a second filing on the same event shows the rejection and no ledger change.

## Accessibility and comfort

- The comparison strip is a real table with headers, not colour-coded columns.
- Countdowns read as text ("11 days left").
- Money and acres use tabular figures with units.
- The recovery panel has a plain-language summary line above the table.
- Form errors attach to their fields.
- Reduced motion removes the pool-bar animation; the numbers remain.
- The comparison strip and claim form are keyboard-complete: the strip's two columns are read as a table with row and column headers, the claim form walks event -> document rows -> confirm, and Escape closes with a discard guard and focus returned to the grazing notice.
- At 360 px the comparison strip becomes two stacked labelled lists (not a squeezed table) with no horizontal overflow, rows and buttons are 44 px, and axe is clean on the program page, claim form and receipt; visible labels and accessible names match ("File grazing claim", "View recovery overlap").

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and pasture and has seen the feed-aid program.
- **Likely misconception:** grazing aid is feed aid under another name. The comparison strip must show different event kinds, rate, pool and documents side by side.
- **First success:** pick grazing aid for a forage event from the comparison strip and see the pasture evidence accepted.
- **Teaching order:** which program fits the event, pasture evidence, filing, then the recovery overlap.
- **Safe practice:** the comparison strip stays open during the first claim and the estimate is previewed before the confirm.

## Usability risks

- **Choosing feed aid for a forage event** - prevention: the event kind drives a program hint on the claim form; recovery: the form explains the mismatch and offers the grazing program.
- **Double recovery with insurance or feed aid** - prevention: the recovery panel lists every source before filing; recovery: "remaining eligible" shrinks to zero with an explicit explanation.
- **Missing pasture evidence** - prevention: an evidence chip on the claim names what is required; recovery: a link to where the pasture record is kept.
- **Filing a duplicate claim** - prevention: claimed events are excluded from the picker; recovery: a link to the existing claim and its status.
- **The remaining-eligible figure read as a fresh payment** - prevention: the recovery panel shows each source and amount above the remaining figure, with a sentence "after $X insurance and $Y feed aid, $Z remains"; recovery: the receipt repeats the arithmetic.
- **A missing pasture record read as no loss** - prevention: the evidence panel says "no pasture record" and "loss not measured", never 0 acres; recovery: a link to record pasture.

## Emotional experience and pacing

- **Before:** worry about the herd and the burned pasture.
- **During:** comparison and evidence gathering; a sense of doing it properly.
- **After:** relief at the payment; trust because the overlap was shown, not hidden.
- **Peak and ending:** the grazing-pool payment is the peak; the recovery-overlap panel is the ending. Remove the suspicion that insurance already ate the aid silently.

## Juice and feedback moments

- **Comparison strip opens** (level 1): two columns fill with each program's own rate, pool and documents; reduced motion: same; sound: none.
- **Claim filed** (level 2): the tracker advances with the claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Recovery overlap settles** (level 2): the remaining-eligible figure resolves in plain arithmetic beside each source; reduced motion: final number; sound: none.
- **Payment posted** (level 3): the receipt posts and the pool bar drops by the amount; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Can students reliably tell the two disaster programs apart, and does the comparison strip fix it?
- Should insurance recovery be shown before the player files, or only after the claim is assessed?
- Can a student read and trust the forage-condition record?

## Acceptance criteria

- [ ] A student can tell grazing aid apart from feed aid without reading JSON or a tool name.
- [ ] A claim requires a real forage event and pasture evidence from the farm.
- [ ] The amount is calculated, never entered.
- [ ] The 30-day notice and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The recovery overlap panel prevents double payment with feed aid or insurance.
- [ ] One payment posts from the grazing pool and survives the year boundary and NAV.
- [ ] Past claims remain inspectable after the event ends.
- [ ] No raw tool name, JSON, event id or rejection code appears on a player surface.
- [ ] The review step shows the event kind, loss day, pasture acres, documents, calculated estimate and remaining eligible amount before confirm.
- [ ] Filing and payment each end in a receipt stage with a next step, in one shell with the program page and tracker.
- [ ] The comparison strip is a real table with headers and collapses to labelled lists at 360 px with no horizontal overflow; targets are 44 px, axe is clean, and a test names the double-recovery cap.
- [ ] A missing pasture record reads "loss not measured", never 0 acres.

## Core dependencies (out of scope)

- Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned.
- Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it.
- Pasture condition is derived from the environmental systems; the UI shows what they publish.
