# Gate - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-06-gate.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A gate is a small thing with two jobs: it lets the right things in and keeps the wrong things out. You want to notice the sticky latch or the sagging post before the herd wanders or a thief finds an easy way onto the yard, fix it with a real work order, and feel the farm settle back into order.

## Goals

- Show gate condition, the 140-day inspection clock and the failed state in one card.
- Make access and security consequences concrete: blocked field access and higher theft exposure.
- Let the player repair through a construct work order and verify access returns.
- Teach the difference between "the gate looks fine" and "the gate is actually secure".
- Keep NAV and storm damage honest and single-posted.

## Where it appears

- **Guided Farm:** `Buildings & works`, `Livestock and security` group. Gate rows show condition and due day. A failed gate shows a banner on the affected field or yard. Security warnings link here.
- **Manual:** `More tools` -> `Infrastructure`; inspect/repair/construct; service panel for fields, pastures and yard access.
- **AI cockpit:** a `Boundary watchlist` with gate condition, due day, exposure and the model's calls.

## Core loop

1. The player sees a theft warning or a blocked field and a gate with `condition 34% - inspect in 2 days`.
2. They open the card and read the access list and the security chip.
3. They inspect; the gate fails or loses condition.
4. They repair via a work order, previewing cost, time and the restored access.
5. The gate closes the loop: field reachable, theft exposure back down, NAV restored.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect gate | Asset card | Asset, crew | Reveals condition and risk |
| Repair gate | Card or banner | Work order, machine, crew | Restores access and security |
| Construct improve | Asset card | Job type, crew | Adds condition |
| View access | Asset card | None | Lists fields, pastures and yard entries served |
| Lock or unlock | Gate card | Confirm | Changes access state within the game's rules |
| Protect from flood | Storm warning | Asset id | Records protection |
| Schedule inspection | Asset card | Day, worker | Queues it |

- Lock and unlock is one confirm whose button names the target state (`Lock yard gate`); the action is reversible from the same card.
- Crew, machine and site fields are pickers; the day field is bounded with the due day as default, and money clamps at cash on hand.

## Screens and panels

- **Gate card:** id, condition, due day, status, `Serves: Yard, Field 2, Pasture 1`, last inspected, security chip.
- **Access list:** each entry with `open`, `locked` or `blocked` and the reason.
- **Repair sheet:** cost, days, condition after, access restored.
- **Theft warning:** the exposure factor with `Gate contributed +X%` and a `Fix gate` link.
- **Receipts:** inspection, failure, storm, repair, NAV.
- **Empty state:** "No gates yet. Gates control who and what enters your farm."

## Feedback and consequences

- **Before repair:** access and security restored, cost, time.
- **On failure:** banner, notice, and a higher theft exposure that is explained.
- **On storm:** capped damage receipt.
- **On repair:** access restored, exposure down, cost once.
- **Warnings:** gate open at night, failed gate, storm, overdue.
- **No unexplained theft:** every loss shows the deterrence factors that multiplied it.
- **In-dialog receipt:** repair keeps condition before → after, access entries restored and exposure after on screen; inspection and storm receipts stay open until dismissed.
- **Deal visible before commitment:** the repair sheet shows cost, days, condition after and the access entries restored above the confirm; lock/unlock restates what it opens or closes.

## Progression and unlocks

- Unlocks with the first access or security tutorial.
- Later: multiple gates, automatic gates, cameras, patrols, and a `Farm security` objective.
- Mastery badge: "No theft through an open gate" and "Repaired a gate before rotating animals".

## Failure and recovery

- `Gate failed - access blocked.` Offers repair or alternate route.
- `Animals are out.` Recovery path.
- `Insufficient cash.` Gap and alternatives.
- `Overdue inspection.` Risk explanation.
- `Pledged asset.` Lien and release path.
- A rejected action changes no access, cash or security.

## Workers and automation

- Crew performs the work; a `handyman` role can repair.
- Automation can close gates at night and alert on a failed gate; it cannot hide the condition.
- The AI cockpit shows the model's repair and the security effect.

## Accessibility and comfort

- Open/locked/blocked are words plus icons.
- The access list is a real list with reasons.
- Keyboard path and focus return.
- Money and condition use units and separators.
- Reduced motion keeps the state readable.
- At 360 px the gate card and the access list stack without horizontal scroll; `Repair`, `Lock` and `Investigate` keep 44 px targets.
- Axe is clean (no serious/critical) on the gate card and the access list; each entry's state word is part of its accessible name (`Field 2 - blocked`).

## Player mental model and learnability

- **Prerequisites:** the student knows fields, pastures and the yard are entered through the gate and that access can be blocked.
- **Likely misconception:** "the gate looks closed" means secure. The gate card must separate the physical latch state from the access list entries (`open`, `locked`, `blocked`) and the security chip.
- **First success:** repair a failed gate and watch `Field 2` return from `blocked` to `open` on the access list.
- **Teaching order:** what the gate serves, condition and due day, access states, repair, theft contribution.
- **Safe practice:** an early gate failure that blocks a low-stakes field before animals or a harvest depend on it.

## Usability risks

- **Leaving a gate open at night without noticing** - prevention: a night warning and a gate row that shows the open state; recovery: the warning links to the gate card and a one-confirm lock action.
- **Confusing `locked` with `blocked`** - prevention: each access entry carries a word plus the reason; recovery: the entry expands to show what is blocked and the `Fix gate` action.
- **Doubting a theft line** - prevention: the theft warning names `Gate contributed +X%`; recovery: the receipt lists every deterrence factor so the gate's share can be checked.
- **Lock pressed by mistake at night** - prevention: the confirm names the gate and the consequence (`locks Field 2 access`); recovery: unlock is one action from the same card and the banner says what reopened.
- **A missing exposure figure read as zero risk** - prevention: `Not published` plus a `security unknown` state, never `0%`; recovery: the theft receipt lists the factors that were known.

## Emotional experience and pacing

- **Before:** mild unease from a theft warning or a field that cannot be reached.
- **During:** purposeful checking - condition, access list, repair cost - with the security chip visible.
- **After:** order restored; the yard feels closed again.
- **Peak and ending:** the gate closing on the repaired access list is the peak; the next quiet night with no theft is the ending.

## Juice and feedback moments

- **Gate repair completes** (level 2): the access list entries flip to `open` one by one and the security chip improves; reduced motion: instant list update; sound: a latch click, opt-in.
- **Night gate warning** (level 1): an Inbox item and a card state, not a siren; reduced motion: same; sound: none.
- **Theft receipt with gate contribution** (level 2): the gate's share highlights within the breakdown; reduced motion: static highlight; sound: none.

## Open questions

- Can one gate serve both the yard and a pasture, and how should the card show the shared risk?
- Is `locked` ever the right state for daily work, or does it only confuse students?
- What access state should the map show when two gates serve the same field?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a gate affects access and theft risk.
- [ ] The gate card shows condition, due day and what it serves.
- [ ] Repair restores access and reduces exposure visibly.
- [ ] Theft losses show the gate's contribution rather than a bare number.
- [ ] NAV reflects condition once and recovers.
- [ ] A rejected action changes nothing.
- [ ] The repair sheet shows cost, days, condition after and the access entries restored before confirm.
- [ ] Every access entry carries a state word (`open`, `locked`, `blocked`) and a reason.
- [ ] A missing exposure or condition reads `Not published`, never zero or `0%`.
- [ ] Lock and unlock each require one confirm that names the gate and the affected access.
- [ ] A test names the behaviour: a failed gate blocks the named field and the repair reopens it.

## Core dependencies (out of scope)

- Access gating and theft uplift from gate condition are engine-owned.
- The asset list must be exposed in the observation projection.
- Theft-night loss and its deterrence breakdown must be readable.
- Storm damage and NAV pricing come from the engine.
- The 140-day clock and inspection risk are engine rules.
