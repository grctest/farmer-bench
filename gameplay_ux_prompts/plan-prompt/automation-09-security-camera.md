# Security camera - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-09-security-camera.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I can protect what I built." The player invests in a camera, wires it into a night security routine and watches theft losses shrink, while understanding that one camera is part of a larger defence, not a magic shield.

## Goals

- Let a player buy, place, power, bind and maintain a security camera as a real capital asset with a visible upkeep cost.
- Make the value legible: compare theft losses before and after, show the deterrence contribution of the camera alongside patrols and other controls, and never promise more than the simulation delivers.
- Teach the trade-off: 400,000¢ capital, 30,000¢/yr service and 0.5 kW of load versus 0.1 h/day of saved labour and reduced theft.
- Keep condition and power honest: wear, service due and outages must be visible before they silently stop protection.
- Give a student a complete loop they can finish in one sitting: notice a risk, buy, bind, verify a night, service, repeat.

## Where it appears

- **Guided Farm:** a "Protect the farm" task card in the plan queue when the farm holds valuable inventory or the journal reports a theft; a four-step security checklist (camera → power → rule → patrol); a night report entry; a follow-up card when condition is low.
- **Manual:** Shop listing under automation assets; Holdings table of automation assets; More Tools index entries for automation status, power status and the buy/service/bind forms; the Night report panel; the farm map building badge.
- **AI cockpit:** the model's purchase, rule-binding and service calls in the transcript, a condition-over-time sparkline, a power-load row and a theft-loss chart with the model's decisions marked.

## Core loop

1. The player notices a theft-loss line in the journal or a "security" suggestion card.
2. They open the camera card and read what it costs, what it draws, what it deters, and what it does not do.
3. They buy the camera, bind it to the night security rule and confirm it has power.
4. That night they see a plain-language result: the camera ran, or why it did not, and how deterrence was applied.
5. They service it when worn, add patrols or cameras when losses continue, or sell it if the farm no longer needs it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy security camera | Shop → Automation, or Guided Farm checklist | Quantity (respecting the asset cap) | Equipment purchase posted; camera appears in Holdings and on the map |
| Bind security rule | Holdings → camera row → "Set rule", or More Tools | Rule: security; optional patrol pairing | Camera is assigned to the night security routine |
| Service camera | Holdings row → "Service", or service-due alert | None | Condition restored to 100%; service expense posted |
| Toggle night rule | Camera detail panel | On/off | Rule is active or paused for future nights |
| View status | Holdings row, or status panel | None | Condition, power, bound rule, last night result and next action |
| Sell camera | Camera detail → "Sell" | None | Resale value preview; asset removed; rule unbound cleanly |
| Report grid outage | Power panel | None | Outage recorded; camera shows unpowered until restored |

- Buy quantity is a bounded stepper (1 to the remaining asset cap, whole units, default 1) with the cap count beside it; Bind rule is a picker of the security rule plus an optional patrol, never a typed rule id; the on/off toggle is labelled with its consequence ("paused - no protection tonight"), and every disabled action names its reason on its face.

## Screens and panels

- **Camera detail card:** name, condition bar with percentage and a text status, service-due chip, power badge (grid / generator / none), bound rule, last-night outcome, one primary next-action button.
- **Purchase dialog:** capital price, yearly service, kW load, "0.1 h/day of labour saved", a short honest note that deterrence is shared with other controls, and the effect on generator reserve.
- **Security overview:** theft losses over the last 30 days, a deterrence breakdown (camera, other controls, patrol freshness) shown as labelled contributions rather than a single mystery multiplier, and the clamped outcome range.
- **Night report:** one row per automation asset. For the camera: "Ran" / "Skipped: no power" / "Skipped: worn out" / "Skipped: no rule bound", plus what deterrence was applied.
- **Holdings empty state:** "No security cameras yet. A camera deters theft at night, but it needs power and a bound rule."
- **Power panel cross-link:** camera load listed with total automation load and backup reserve.

## Feedback and consequences

- **Before commitment:** full first-year cost (capital + service), power load and the impact on backup hours, the current asset count against the cap, and what the camera will and will not do.
- **After commitment:** ledger lines for equipment and service, a map badge, and a journal entry. Theft-avoided events should be paired with the counterfactual comparison, not a vague "you feel safer".
- Condition drops by one step per executed night; at 10% a service-due warning appears with a one-click service action; at 0 the camera stops executing and the night report says so.
- If the grid fails and backup cannot carry the load, show "Camera offline: power unavailable" with the next actions: reduce load, start the generator, or report the outage.
- Selling shows the resale value and the rule that will be unbound before confirmation.
- **In-dialog receipt:** purchase, service and sale end with a receipt in the dialog - cash settled once, the condition restored, or the resale line plus the rule that was unbound - and the night report row is the receipt for each executed night.
- **Deal visible before commitment:** the purchase preview reads "400,000¢ + 30,000¢/yr service + 0.5 kW - protects against theft, shared with patrols", and the sale preview reads "resale X¢ - unbinds: night security", so cost and consequence are on screen before the button.

## Progression and unlocks

- Appears once the farm owns something worth stealing or after the first theft event, whichever comes first. Early copies are cheap to understand; later complexity comes from multiple cameras, generator reserve and patrol scheduling.
- The Guided Farm checklist is complete at first purchase and grows into a "security review" card each season, with the camera cap and power budget as the long-term constraints.

## Failure and recovery

- **Insufficient cash:** show the shortfall and two earn options; nothing is posted.
- **Asset cap reached:** explain the cap and point to selling a worn asset.
- **No rule bound:** the camera is listed as "Intent: security" with an explicit "Bind rule" button.
- **No power:** show load, backup reserve and the exact enabling action; the attempt changes nothing.
- **Worn out:** offer service in place; the camera stays visible as "needs service", never silently disappears.
- **Duplicate purchase:** point to the existing asset instead of taking money twice.
- Every rejection is specific, reversible and leaves the farm state untouched.

## Workers and automation

- The camera is an automation asset, not a crew member. Show it in the automation list beside other night assets with a rule chip and an on/off toggle.
- The crew panel can show a "night security" duty when a patrol is paired; the camera card links to it so the player sees both halves of the defence.
- In AI mode, the model's buys, binds and services appear as ordinary tool calls with the same costs and the same confirmation record.

## Accessibility and comfort

- Full keyboard path: checklist card → camera row → dialog fields → confirm; focus lands on the dialog title and returns to the row on close.
- Condition is conveyed by text and a labelled progress bar, never colour alone.
- Numbers carry units and use tabular figures: ¢, kW, %, h/day.
- The night report is a readable table with a text summary; the deterrence breakdown has a plain sentence for screen readers.
- Reduced motion removes the map pulse and night animation; nothing essential is conveyed only by animation.
- Escape closes every camera dialog with a discard guard, and focus returns to the row that opened it.
- At 360 px the camera card, night report table and checklist stack without horizontal overflow (the table becomes labelled rows); every row action and dialog control keeps 44 px targets, and axe is clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows valuable inventory can be stolen and that protection usually takes several measures.
- **Likely misconception:** one camera guarantees no theft. Deterrence is shared across cameras, other controls and patrol freshness and is clamped, so the security overview must show labelled contributions rather than one mystery multiplier.
- **First success:** complete the four-step checklist - camera, power, rule, patrol - and read a night report that says "Ran" with the deterrence applied.
- **Teaching order:** the theft-loss line, the purchase and its costs, the rule binding, power and the night report, then service and patrol pairing.
- **Safe practice:** it appears after the first theft or when the farm holds valuable inventory, and the checklist walks the loop once.

## Usability risks

- **Buying without power or rule** - prevention: the checklist shows the four steps and the card always shows condition, power, rule and next action; recovery: each missing step has an explicit button.
- **Reading deterrence as a guarantee** - prevention: copy states it is shared and clamped; recovery: the 30-day loss chart shows the actual outcome.
- **Ignoring condition decay** - prevention: a service-due chip at the documented threshold; recovery: one-click service keeps the camera in place.
- **Selling leaves a dangling duty** - prevention: the sale preview lists the rule that will be unbound; recovery: unbinding is done cleanly in the same action.
- **A disabled Buy with no visible reason** - prevention: at the asset cap, short cash or duplicate, the button states which and the alternative ("Sell a worn camera first"); recovery: the message links to the existing asset or the finance screen.
- **Deterrence read as a settled number** - prevention: each contribution is labelled with its source and the outcome is a clamped range, never a single multiplier; recovery: the 30-day loss chart shows what actually happened.
- **A missing condition or power value read as fine** - prevention: an unpublished condition says "not available" and an unpowered camera is a named state, not a green badge; recovery: the next-action button covers power, service and rule.

## Emotional experience and pacing

- **Before:** a sting - something was taken, or something valuable is unguarded.
- **During:** purposeful setup - a short checklist with clear costs.
- **After:** guarded calm, backed by a night report rather than a vague feeling.
- **Peak and ending:** the first night report with "Ran" is the peak; the 30-day theft-loss comparison is the ending. Remove false safety - never "you feel safer".

## Juice and feedback moments

- **Night report** (level 1): one row per asset, with the camera's status and deterrence applied; reduced motion: same table; sound: none.
- **Checklist completion** (level 2): the four steps check off and the map badge appears; reduced motion: instant checks; sound: none.
- **Theft comparison** (level 2): the before/after loss chart settles with a plain sentence; reduced motion: data table; sound: none.

## Open questions

- Can a student tell what patrol freshness contributes without a patrol system explanation?
- Is a single camera ever worth its 400,000¢ capital against typical theft losses?
- Should the deterrence clamp be explained in numbers to the player or kept as a range?

## Acceptance criteria

- [ ] A student can buy, bind and power a camera without reading JSON or a tool name.
- [ ] The camera card always shows condition, power, bound rule and the single best next action.
- [ ] The purchase preview includes capital, yearly service and power load before confirmation.
- [ ] Deterrence is explained as shared across camera, other controls and patrol freshness; copy never implies a guarantee.
- [ ] A service-due warning appears at the documented threshold with a one-click service action.
- [ ] The night report explains every skipped execution and never silently drops protection.
- [ ] Selling previews the resale value and unbinds the rule without leaving a dangling duty.
- [ ] The theft-loss comparison is visible in the journal and can be reopened later.
- [ ] The purchase dialog shows capital, yearly service, the 0.5 kW load and the asset count against the cap, and the receipt settles them once.
- [ ] The camera card always names condition, power source, bound rule and one next action, and a disabled action carries its reason in text.
- [ ] Deterrence contributions are labelled by source and the outcome is a range, never a settled multiplier or a guarantee.
- [ ] A missing condition, power or reserve reading says "not available", never 0 or a full bar.
- [ ] At 360 px the card, night report and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.

## Core dependencies (out of scope)

- Theft-event generation, the final deterrence clamp and the exact condition-decay arithmetic live in the core. The camera's Night effect is notice-only; making the camera itself directly reduce theft would require an engine change, so the UI can only present the disclosed deterrence factor and history honestly.
- Power availability and generator reserve are engine-owned; the UI reads and explains them rather than recomputing them.
