# Feedlot finishing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/103-feedlot-finishing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a feedlot herd already opens a herd page with feed, batch, health and sell tabs (`herd-plan.ts:1089-1096`) carrying ration completeness, a ration-switch clock, withdrawal and an ordered sale gate (`animals-desk.tsx:464-563`, `:760-859`, `sale-gate-banner.tsx:35-99`), but there is no Feedlot screen with pens, no pen passport or close-out, no target-weight gauge, and the batch panel says the finish curve is not published (`animals-desk.tsx:1279-1282`).

## What the prompt asks for

- Buy feeders knowing class, head, weight, age, health and price before committing, and knowing the pen they land in.
- House safely: capacity, bunk space, water and arrival standstill are visible before the truck unloads.
- Feed for gain: a complete ration, intake, heat and bunk space, and a named cost for switching.
- Watch the pen: lame, sick, off-feed or crowded animals surface early with a reason and an action.
- Sell at weight: liveweight, grade, fees and every gate item on one ticket, with the net before and after.
- Repeat the batch: close the pen, reconcile gain and margin, and start the next batch from what was learned.
- Screen furniture: a Cattle card and Feedlot screen with Pens, Feed, Health, Sell and History tabs; a pen card with head, average weight, days on feed and gain.
- Accessibility: keyboard path, non-colour health and readiness, units on every figure, table toggles for the weight curve, reduced motion and first-use explanations of FCR, bunk, step-up, grid and carcass yield.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feedlot screen with Pens/Feed/Health/Sell/History | partial | partial | partial | One herd page with tabs home, feed, batch, grazing, health, sell, history (`animals-desk.tsx:1872-2030`, `herd-plan.ts:1089-1096`); no pen grid and no separate Feedlot screen |
| Pen card: head, weight, days on feed, gain, readiness | partial | partial | no | Herd board card shows id, species, head, welfare, care and ration flags (`animals-desk.tsx:2950-3030`); no days on feed, gain or readiness badge |
| Pen passport: arrival, purchase weight, treatments, history | partial | partial | no | Withdrawal clocks and treatments (`animals-desk.tsx:1970-1978`, `herd-plan.ts:407-458`); no arrival date, purchase weight or per-animal history |
| Buy feeders with age, weight, pen before arrival | partial | partial | no | `Buy animals` verb (`action-catalog.ts:381-386`) with starter head suggested (`:2858-2868`); housing capacity is a desk gauge (`animals-desk.tsx:2882-2892`), not a per-pen headroom preview in the form |
| Complete ration, missing component named | yes | yes | n/a | Ration completeness, missing components and forbidden list (`animals-desk.tsx:506-557`, `herd-plan.ts:1502-1655`) |
| Ration switch preview: transition days and gain dip | partial | partial | no | A post-hoc warning "production dips for N more day(s)" with the settle date (`animals-desk.tsx:544-556`); no pre-confirmation preview of the dip |
| Feed delivery and intake | partial | partial | n/a | `Feed a herd` (`action-catalog.ts:388-396`) through the generic form; bunk space is a ration line (`herd-plan.ts:1622-1626`) |
| Heat, bunk, crowding flags | partial | partial | no | Heat danger and cold-wet risk on the herd (`animals-desk.tsx:1290-1305`); bunk adequacy lives in the herd record and is only surfaced as cm/head |
| Health: lame/sick lists, treatment log, withdrawal countdown | partial | partial | no | Withdrawal clocks and mineral safety panel (`animals-desk.tsx:760-875`, `herd-plan.ts:1704-1746`); no pen-level lame/sick roster |
| Sell ticket: liveweight, dressing, grade, fees, gate, net | partial | partial | no | Ordered sale gate (`herd-plan.ts:853-916`; `sale-gate-banner.tsx:35-99`), cull quote block (`animals-desk.tsx:2008-2019`); no dressing-percentage or carcass-weight lines on one ticket |
| Close-out receipt: head, kg, grade, gross, fees, net, margin/head | partial | partial | no | The generic receipt shows up to four `*Cents` lines (`action-dialog.tsx:902-934`); no pen close-out or margin per head |
| Batch anomaly (a calving in a finishing pen) | partial | partial | no | Breeding is refused for feedlot species (`src/farmbench/engine/advanced-reproduction.ts:172`), but no anomaly card exists if an event is recorded |
| Empty state that teaches | yes | n/a | n/a | "No herds on the farm yet." (`animals-desk.tsx:2949`); the Shop is not linked from it |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The unit of work is a herd page, not a pen: there is no grid of pens, so a multi-pen feedlot is a list of herd cards (`animals-desk.tsx:2950-3030`) and the player cannot scan which pen is near target.
- No target-weight gauge or days-to-target: `avgWeightKg` is printed bare (`animals-desk.tsx:1213`, `:1244`) and the finish curve is explicitly not published (`:1279-1282`).
- Weight is silently defaulted: the herd detail carries `avgWeightKg` from a cull-weight default with `weightEstimated: true` (`src/farmbench/tools/registry/foundation.ts:488-490`), and the desk prints the number without the estimate label.
- No FCR, days on feed, daily gain or feed cost per head on the pen or batch.
- The sale gate is honest about what it cannot check (`herd-plan.ts:890-911`) but the sell dialog does not repeat the gate as a checklist; the banner sits on the tab, not in the confirm step.
- Liveweight and carcass weight are not separated anywhere; there is no dressing percentage line.
- A ration switch is warned only after the fact; the transition-days input and expected gain dip are not shown before the feed action is confirmed.
- No batch close-out: the receipt is generic (`action-dialog.tsx:883-981`) and the batch margin per head is not published as a block.
- No pen passport history that answers "what happened to this pen after arrival" beyond the journal.
- The feedlot "Cattle card" does not exist on the map; the Animals desk is the only entry.
- Bunk score, heat index and intake discount live in the engine herd detail but are not surfaced as a pen header; only the ration cm/head line appears.
- No suggestion card names a pen at target weight, a pen over capacity or a withdrawal about to clear.

## Proposed UX

- **Cattle card and Feedlot screen:** an Animals tile opens a `Feedlot` desk whose Pens tab is a grid of pen cards - pen name, head, average weight with an estimate badge when `weightEstimated`, days on feed, daily gain, bunk chip, health flags, withdrawal chip, and a readiness badge that is an icon plus the word "target" or "gaining".
- **Pen passport:** click a pen card for arrival date, purchase weight, treatments with dates, gain history as a small sparkline with a table toggle, and every anomaly (a calving event, a death loss) on the timeline.
- **Feed tab:** the current ration card plus a "Change ration" path whose dialog shows the phase, transition days and the expected gain dip before confirm; a complete ration is the only path to Review.
- **Health tab:** arrivals, lame and sick rows by ear tag with the sign and the action, a treatment log, and the withdrawal countdown with the day each animal clears.
- **Sell tab and dialog:** a target-weight gauge, live quote, grade select, fees, and the gate checklist repeated inside the dialog - each hold named with its days remaining - before the net. The confirm reads "Sell 120 head at 612 kg live".
- **Close-out receipt:** head sold, kg, grade, gross, fees, net, feed cost and margin per head, with "Start the next batch" and a link to the pen history.
- **Empty state:** "No cattle on feed. The Shop sells feeders; a pen with a full bunk and water is ready for the first batch." with a Shop button.

## Data and server needs

- Publish a pen-level close-out block (head, kg, grade, gross, fees, net, feed cost, margin per head) or print "not published" where the engine cannot produce one.
- Project `weightEstimated` with the weight on `HerdView` (`protocol.ts:3426-3458`) so the desk can label an estimate rather than showing a default as measured.
- Carry the sale gate rows into the sell action's preview details, including certificate, traceability and buyer-test status, so the confirm step can show them.
- Expose bunk adequacy, intake discount and heat index as a typed pen header instead of leaving them in the herd detail blob.
- Add the ration-switch preview (transition days, expected gain dip) as a dry-run detail before the feed action commits (`src/farmbench/engine/livestock-ration.ts:460`).
- Link the feedlot empty state and the buy action to the Shop's animal catalog (`context.livestock`, `protocol.ts:3460-3466`).

## Accessibility

- Keyboard path: Animals desk -> pen card -> tabs (arrow/Home/End, already implemented at `animals-desk.tsx:1853-1871`) -> dialog -> Review -> receipt, with focus trapped and restored.
- No colour-only readiness or health: each chip carries an icon and a word, as the withdrawal badge already does (`animals-desk.tsx:810-828`).
- Units everywhere with tabular figures: "480 head", "612 kg", "kg/day", "FCR 6.2", "$/cwt", "14 days on feed".
- The weight sparkline needs a text summary and a table toggle; a chart alone fails the no-motion/no-colour path.
- Reduced motion removes the scale count-up; the settled weight appears at once.
- 360 px: pen cards stack, the gate checklist scrolls inside itself, steppers and gate rows are 44 px targets.
- 8th-grade copy; FCR, bunk, step-up, grid and carcass yield are explained on first use.

## Player mental model and learnability

- **Prerequisites:** cattle gain weight from feed, a ration needs several components, a sick or stressed animal gains less, and sale weight and price decide the margin.
- **Likely misconception:** more feed always means more profit, and a feeder is a cow that can calve. The feed tab should show the gain response flattening and the pen card should state "finishing enterprise - no breeding" with no breeding verb.
- **First success:** receiving a pen, feeding a complete ration and watching the average weight climb.
- **Teaching order:** buy -> receive -> ration -> feed -> weigh -> health -> sell -> close the batch.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed and cancelled, and a ration switch is warned before it is confirmed.

## Usability risks

- **A ration switch is made without seeing the cost** - prevention: the switch dialog shows transition days and the expected gain dip; recovery: the pen history marks the switch and the recovery.
- **Liveweight is read as sale weight** - prevention: the sell card separates liveweight, dressing percentage and carcass weight as three lines; recovery: the ticket itemizes them.
- **A pen is sold while one animal is under withdrawal** - prevention: the gate lists every hold and blocks the whole pen; recovery: the hold list links to the treated animals and the days remaining.
- **Trust risk: the average weight looks precise with few animals weighed** - prevention: the pen card shows the sample size and labels the average an estimate until the pen is weighed; recovery: a weigh action is one click away.
- **A calving event in a finishing pen is silently absorbed** - prevention: the pen card and recap surface it with its cause; recovery: a journal line and a support link.
- **The sale button is disabled with no visible reason** - prevention: it reads "held: withdrawal 4 days" or "no movement certificate" and links to the gate row; recovery: the pen passport keeps the hold list after the dialog closes.
- **A bunk or weight reading never measured shows as zero** - prevention: "not measured - last weighed day 12" instead of 0 kg or 0% bunk; recovery: the card offers a weigh or a bunk check as the next action.

## Emotional experience and pacing

- **Before:** the optimism of a truck full of feeders and a full bunk.
- **During:** steady attention - heat, lameness, the feed bill - with a spike when a pen hits target.
- **After:** satisfaction at a clean close-out; a knot when a pen loses money.
- **Peak and ending:** the first pen sold at target is the peak; the batch close-out is the ending, showing gain, feed cost and margin per head. Remove the feeling of grinding: each batch should teach one new thing.

## Juice and feedback moments

- **Truck arrival** (level 2): the pen card fills with head and average weight, the estimate badge flips to measured after the first weigh; reduced motion: final numbers; sound: opt-in low rumble.
- **Weigh day** (level 2): the scale settles on the average and the gain chip updates; reduced motion: final weight; sound: opt-in soft tick.
- **Pen sold** (level 3): the ticket and the close-out recap appear together and the margin per head counts to its settled value; reduced motion: static recap; sound: opt-in short gavel.
- **Health flag** (level 2): a calm amber card with the ear tag, the sign and the action; reduced motion: static card; sound: opt-in low note.

## Open questions

- Should the player sell pens or individual animals first, and which teaches the weight-price tradeoff better?
- How much of grid pricing belongs in the first season?
- Is the finishing enterprise interesting without breeding, or does it need a second pen type or custom-feeding contract?
- If the engine allows a breeding action on a feedlot herd, should the UI block it, warn it, or let it happen and teach from the consequence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A purchased feeder shows its age, opening weight and pen before the truck arrives.
- [ ] An incomplete ration is rejected with the missing component named.
- [ ] A ration switch shows transition days and the expected gain dip before confirmation.
- [ ] The sale gate checks withdrawal, movement certificate and standstill, and names each hold.
- [ ] Liveweight, dressing percentage and carcass weight are separate on the ticket.
- [ ] A calving event in a finishing pen is surfaced as an anomaly, never hidden.
- [ ] Every weight carries an estimate label until the pen is weighed.
- [ ] A second batch can be started and its invariants and NAV hold.
- [ ] No tool name, JSON or raw animal id on the pen card, ration builder or sale dialog.
- [ ] 360 px has no horizontal overflow and axe is serious/critical clean on the Feedlot tabs and dialogs.
- [ ] A test names that an incomplete ration cannot reach Review.

## Core dependencies (out of scope)

- Feed conversion at weight, daily gain ceiling, purchase weight and ration evaluation are engine models; the UI displays their outputs.
- Feeder, fed-cattle and carcass prices and grid rules are catalog/engine truth.
- The sale gate, movement certificates and standstills are engine rules; the UI surfaces the reason and the next valid action.
- If the engine cannot produce a pen-level margin, the close-out shows an honest unavailable line instead of a UI estimate.
