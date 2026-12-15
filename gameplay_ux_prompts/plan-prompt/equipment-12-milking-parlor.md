# Milking parlor - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-12-milking-parlor.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The lights are on before dawn, the cows file in, and you run the parlor like a quiet, clean machine. You know every cow by her milk and her cell count, you catch a mastitis flare before it spreads, and you never let a treated cow's milk reach the tank.

## Goals

- Make milking a rhythmic daily ritual with a clear start, a readable session and a satisfying summary.
- Make herd health visible per cow: milk, SCC, components, mastitis flags and withdrawal holds.
- Protect milk quality: a treated cow is held back, a full tank stops milking, and discarded milk has a visible cost.
- Teach the trade-off between milking frequency (2 vs 3 times a day) and mastitis risk and labor time.
- Keep the parlor's condition, service, breakdown, repair and winter lay-up in the same flow.
- Every session and hold traceable in records.

## Where it appears

- **Guided Farm:** a "Morning milking" / "Evening milking" card with a cow queue, a parlor readiness chip and a one-tap Start; a session summary card; a mastitis alert card; a "Milk hold" list for treated cows.
- **Manual:** the parlor in the machinery roster; a milking work-order form with cow selection, stall count, frequency and alternative; parlor settings; repair and lay-up forms; the bulk-tank gauge.
- **AI cockpit:** a milking job view showing the model's cow selection, cadence, per-cow results, holds, tank state and any rejected attempt with its reason.

## Core loop

1. **Notice** - the card shows cows due, stalls free, tank headroom and any cows on hold.
2. **Choose** - start a session; optionally adjust the cadence (2 or 3 times today) and confirm the cow list.
3. **Confirm** - the preview shows cows milked, operator hours, expected milk, mastitis risk for the chosen cadence, and tank headroom.
4. **See** - a live session view fills stalls and meters; the summary shows litres, SCC, discarded milk and the tank temperature.
5. **Continue** - treat a flagged cow, schedule the next session, or call a repair if the vacuum dropped.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease parlor | Shop > Machinery | New, used or lease; delivery | Cash or lease posts; 28-day lead tracked |
| Start milking | Guided Farm card, or plan queue | Cow set, cadence, operator | Work order runs or queues; milk enters tank; per-cow state updates |
| Set cadence | Parlor settings | 2x or 3x per day | Persisted cadence; preview shows mastitis risk and time |
| Treat cow | Cow detail > Treat | Treatment, withdrawal period | Cow flagged; milk held; `saleBlocked` until withdrawal ends |
| Discard milk | Tank card > Dump | Volume, reason | Milk removed; loss posted |
| Service / repair | Parlor card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Parlor card > Winter | Confirm | Fee posts; parlor unavailable until reactivated |
| Sell / auction | Holdings > Parlor | Private or auction | Proceeds or receivable |

- Control specificity: the cow set is a table with row checkboxes defaulted to every cow due, cadence a 2x/3x toggle defaulted to the saved setting, and the operator a picker grouped by availability with each disabled option's reason under it; a dump's volume is bounded by tank fill with reason chips and a required confirm.

## Screens and panels

- **Parlor dashboard:** six stall tiles, the waiting herd queue, per-cow meters (litres, SCC, components), a tank gauge with temperature, and a session timer.
- **Session summary:** cows milked, total litres, average SCC, cows held, milk discarded, operator hours, tank temperature, and a "what changed" list.
- **Cow detail drawer:** stage, days in milk, last SCC, mastitis history, treatment state, withdrawal countdown, and the hold badge.
- **Herd health strip:** counts of fresh, sick, treated and dry cows, each clickable.
- **Shop compare card:** new / used / lease, lead time, and the capacity note ("6 stalls").
- **Records:** milking log, treatment log, discarded-milk log.

## Feedback and consequences

- **Before commitment:** cow count, cadence risk ("3x: more mastitis risk, more time"), operator hours, expected litres, tank headroom, and a warning if a cow is on withdrawal hold.
- **During:** stall-by-stall progress; a cow with a high SCC gets a flag, not a stall.
- **After:** litres and SCC post to the summary; the tank gauge moves; a mastitis flag creates an inbox card with a treat option.
- **Discarded milk:** shown as litres and money lost, with the reason ("withdrawal: 3 days left").
- **Full tank:** milking is blocked before it starts with "Arrange a pickup or dump milk" as the next step.
- **Condition matters:** a parlor at low condition produces a visible throughput or quality penalty in the preview, not a hidden haircut.
- **Deal before commitment:** the session preview shows expected litres, operator hours, mastitis-risk wording for the chosen cadence, tank headroom, and the value of milk at risk if the tank fills - with expected litres labelled an estimate.
- **Receipt in the dialog:** the session ends on the summary stage - litres, average SCC, held cows, discarded milk with its reason, tank temperature - with "Start next session" and a link to each flagged cow; it stays until dismissed.

## Progression and unlocks

- Unlocks with the first lactating cow; the first session is fully guided (cows preselected, cadence 2x, one Start button).
- Later unlocks: cadence choice, per-cow treatment and withdrawal management, tank coordination, repair choices, winter lay-up.
- Knowledge cards: "Why we hold treated milk", "Mastitis: the cost of a dirty stall", "2x or 3x milking?".

## Failure and recovery

- **Over-capacity:** "The queue is longer than 6 stalls - cows will wait." The order is split or queued with an estimate, never silently milked unbound.
- **Full tank:** blocked with pickup/dump actions.
- **No operator:** the order queues with "Assign a milker" and a crew shortcut.
- **Grounded or broken parlor:** out-of-service card, ETA, repair CTA.
- **Mastitis / withdrawal:** the cow is excluded from the tank with a plain reason and a treat/clear path.
- **Failed cold start:** a retry or wait choice.
- **Rejected repair / failed auction:** no cash or condition change; the next step is shown.
- **Retry:** no double-posted milk or cash; the same cow is not milked twice into the tank.

## Workers and automation

- Milking is a crew duty with a skill requirement; the crew panel shows who is assigned, hours, and the last session's result.
- A standing schedule ("2x daily") can be delegated; each session logs automatically and surfaces exceptions (a mastitis flag, a full tank).
- A robotic milker, if owned, is a separate automation with its own policy and a handoff view; the parlor dashboard shows which cows were milked robotically.
- The AI cockpit shows each automated session as a step, with exceptions highlighted for review.

## Accessibility and comfort

- Keyboard: Start is the only primary action; the cow list is a table with row checkboxes; the summary is reachable without leaving the session.
- Mastitis and hold states use icon + text + color.
- Reduced motion stops stall animations and meter tweening.
- Numbers show litres, %, days and money with clear units; SCC is explained in a tooltip ("lower is better").
- Session timer is not the only progress cue; each stall has a text status.
- Keyboard: the cow table supports row checkboxes with Space, the cadence toggle is a radio group, Tab runs cows, cadence, operator, preview, Start; Escape from the session dialog asks before aborting a running session and returns focus to the Start card.
- At 360 px the six stall tiles and the cow table stack without horizontal overflow; 44 px targets on Start and checkboxes; axe clean for serious/critical violations with the session summary open; SCC's tooltip text is also in the accessible description, not hover-only.

## Player mental model and learnability

- **Prerequisites:** the student knows cows produce milk daily, that a sick cow can be treated, and that treated milk must not go in the tank.
- **Likely misconception:** more milking is always more milk. Three times a day raises output but also mastitis risk and labor time, and the cadence preview must show both sides.
- **First success:** run the guided session (cows preselected, 2x cadence, one Start) and read the summary that reconciles litres, SCC and tank temperature.
- **Teaching order:** start a session, read the summary, understand the hold list, choose 2x vs 3x, treat a flagged cow, coordinate the tank.
- **Safe practice:** the first session is fully guided, and a retried session never milks the same cow twice into the tank.

## Usability risks

- **Milking a cow on withdrawal hold** - prevention: held cows are visibly excluded with a reason and a countdown; recovery: the treat/clear path in the cow drawer.
- **Starting with a full tank** - prevention: the session is blocked before it starts with "Arrange a pickup or dump milk"; recovery: pickup and dump actions sit in the refusal.
- **Reading a high SCC cow as a stall** - prevention: the flag is a lane flag, not a stop, with a treat link; recovery: the mastitis inbox card.
- **Trusting the session litres before they settle** - prevention: the live meter is labeled in-progress and the summary is the authoritative total; recovery: the summary's "what changed" list matches the records log.
- **A held cow looking like a cow that stalled** - prevention: held cows are grouped under "On hold" with the withdrawal countdown in the list, not mixed into the queue as a failure; recovery: the cow drawer's treat/clear path and the hold list.
- **An operator picker with disabled milkers and no reason** - prevention: each unavailable option carries its reason ("off shift", "injured") under the control; recovery: a crew shortcut assigns or the session queues with its next step.
- **Dumping milk with no sense of the loss** - prevention: the dump confirm shows litres and money lost and the reason chips; recovery: the pickup action sits beside it in the same confirm.

## Emotional experience and pacing

- **Before:** calm routine at dawn, with a check of who is due and who is held.
- **During:** a steady rhythm watching stalls fill, with a small jolt at a mastitis flag.
- **After:** quiet completion and the satisfaction of a clean summary.
- **Peak and ending:** the session summary is the peak; the tank gauge and next session are the ending. Remove the rush and the fear of contaminating the tank.

## Juice and feedback moments

- **Session starts** (level 2): stall tiles light up one by one and meters begin; reduced motion: tiles appear filled; sound: pump start, opt-in.
- **Mastitis flag** (level 1): the cow's tile gets a marker and the inbox card slides in; reduced motion: static marker; sound: none.
- **Tank gauge fills** (level 2): the gauge rises toward the pickup line; reduced motion: numeric update; sound: none.
- **Summary posted** (level 2): litres, SCC and held cows count to final values; reduced motion: final values; sound: soft chime, opt-in.

## Open questions

- Is 2x vs 3x a real decision with the current labor and mastitis numbers, or does one dominate?
- Can a student connect a mastitis flag to the likely cause (stall hygiene, cadence) from the cow drawer?
- When should the game push a tank pickup - at a fill percentage or when the session queue predicts overflow?

## Acceptance criteria

- [ ] A student can run a milking session without reading JSON or a tool name.
- [ ] Cows on withdrawal are visibly excluded from the tank with a reason and a countdown.
- [ ] The cadence choice shows its mastitis-risk and time trade-off before confirming.
- [ ] A full tank blocks the session with a pickup/dump next step.
- [ ] The session summary reconciles litres, SCC, held cows and tank temperature.
- [ ] Every session posts to the journal and the records log and can be inspected.
- [ ] A broken parlor shows downtime, repair options and never silently completes a milking.
- [ ] Retrying a failed session does not double-post milk or money.
- [ ] No raw tool name, JSON or cow id appears on the card; cows are listed by name or tag and the operator is a named picker.
- [ ] The cow set, cadence and operator are defaulted, and every disabled cow or milker states its reason.
- [ ] The session preview shows expected litres (labelled an estimate), hours, mastitis risk and tank headroom before Start.
- [ ] A dump previews litres and money lost and requires confirmation.
- [ ] The session ends in the summary receipt with a next-session action.
- [ ] At 360 px the stalls and cow table have no horizontal overflow and axe is clean with the summary open.

## Core dependencies (out of scope)

- The exact per-cow milk curve, SCC response, mastitis rates, component math and tank-cooling physics are engine-owned; the UI displays their outcomes.
- Stall count and throughput limits must come from the engine; the UI must not promise capacity the simulation does not enforce.
- Vacuum/liner calibration exists only if the engine consumes it; otherwise the settings panel shows read-only status.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
