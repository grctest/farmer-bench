# What the day produces before it spends - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`. Focus: within one tick, the systems that produce state run before the systems that consume it, in a fixed order the player can trust.

## Player fantasy

You plan a morning around field conditions - "the ground should be dry enough by afternoon" - and you want the game to agree with itself. If the weather and the soil change during the day, the crew should act on today's ground, not yesterday's. You never want to catch the farm making a decision on stale information.

## Goals

- **Canonical order:** the farm's systems always run in one fixed order, with producers (weather, agronomy) ahead of consumers (scheduler).
- **Same-tick freshness:** when the scheduler decides what to dispatch, it reads the field state produced in that same tick, not the previous one.
- **Visible cross-system state:** trafficability and field readiness are shown before and after a tick so the player can reason about them.
- **Deterministic replay:** the same seed and the same choices produce the same day, so a surprise can be explained.
- **Honest holds:** an order paused for trafficability says so, with the enabling action.
- **No silent drift:** if the system set ever diverges, the run stops loudly rather than producing an incomparable season.

## Where it appears

- **Guided Farm:** the **Field conditions** card (trafficability, soil moisture band, readiness) on the Crops desk; the dispatch ticker's hold reasons; the replay stamp on the season summary.
- **Manual:** `get_field_status` and a **Day order** readout listing the systems that ran and in what order (collapsed by default).
- **AI cockpit:** the tick summary with systems in order and the state each one read and wrote.

## Core loop

1. **Notice** the Field conditions card before the phase: "Trafficable now - soil moisture low".
2. **Choose** a field operation and see the preview use the current condition.
3. **Confirm** and watch the dispatch ticker: if agronomy updates the field mid-tick, the order's hold reason changes with it.
4. **See** the after-tick card and the order's outcome: dispatched with today's condition or held with the reason.
5. **Plan** the next phase by comparing the before and after condition chips.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read field conditions | Crops desk | Field | Trafficability, moisture band, readiness |
| Preview an operation | Field card > Plan | Operation, field | Feasibility from current condition |
| Inspect hold reason | Dispatch ticker entry | Order | Gate, enabling action, who wrote the value |
| Replay a day | Season summary > Replay | Seed, choices | Identical day-by-day result |
| Open day order | Manual > Day order | Phase | Ordered system list with read/write notes |

## Screens and panels

- **Field conditions card:** per-field chips (trafficable / marginal / not trafficable, moisture band, frost) with a "as of" stamp for the phase.
- **Tick timeline:** a horizontal strip of the systems that ran this tick, producers left of consumers, with a producer-to-consumer arrow when the scheduler read a value written this tick.
- **Hold explanation:** "Held: field not trafficable. Clears when moisture drops below <band>. The agronomy pass updated this at afternoon."
- **Replay stamp:** seed, ruleset and a hash-style fingerprint in short form, with "Same seed, same day" wording.
- **Empty state:** "No fields yet. Buy or lease land to see field conditions."

## Feedback and consequences

- **Before commitment:** the operation preview names the exact condition it depends on and its current value.
- **After commitment:** the ticker shows whether the order read a fresh or stale value, in plain words.
- **Hold:** the reason names the gate and the enabling action, plus the system that last wrote the value.
- **Replay mismatch:** "This replay differs from the recorded day. That is a finding, not your fault." with a report action.
- **Never hide:** that a value is a forecast for the next phase rather than this tick's settled value.

- **Receipt after the tick:** the order's outcome card stays with the order - condition read (with its "as of" stamp), dispatched or held, and the before -> after chips - instead of resolving into a bare toast.
- **The deal is visible before commitment:** the operation preview states the exact condition gate, its current value and what happens to this order if the condition flips mid-tick (dispatched on the fresh value, or held with the new reason).

## Progression and unlocks

- **New player:** one field, the conditions card, and a simple "wet fields hold work" lesson.
- **Early:** the tick timeline appears when the first held order is explained.
- **Mid:** replay comparison after a surprising day.
- **Later:** the student reads the day order to reason about multi-system interactions and can compare a dry season with a wet one under the same seed.
- The Day order readout stays collapsed until the student asks "why did that happen?".

## Failure and recovery

- "Held: trafficability. The field will dry when the rain stops." -> a weather link and the cleared condition.
- "This operation was planned on yesterday's condition." -> a Refresh preview action.
- "Replay differs from the recording." -> a report card with the day, seed and the two summaries; the season is not deleted.
- "System set mismatch - the run stopped." -> a plain explanation that the season cannot be compared and a support action; the UI never pretends the run continued.

## Workers and automation

- The crew panel shows which orders are held for conditions and which hands are idle because of it, so the player can reassign.
- Night automations run after the scheduler pass, and the Day order readout shows them; an automation that proposes work for a held field appears as a proposal, not a dispatch.
- The "who wrote this value" disclosure names the producing system in player words (the weather pass, the soil pass).

## Accessibility and comfort

- Condition chips use text plus icon plus pattern, never color alone.
- The tick timeline is also available as a numbered list with the same information.
- Values carry units (mm, %, days) and are shown to a fixed precision with an "estimate" tag where relevant.
- Keyboard: timeline entries are focusable and expand to the hold explanation.
- Reduced motion: no sweeping arrow; the producer-to-consumer link is a static line.
- Plain copy: "canonical order" is presented as "the order the farm runs things".

- Keyboard path: condition chips are focusable and open their detail on Enter; the tick timeline's list view is arrow-navigable; closing the hold explanation returns focus to the entry that opened it.
- 360 px: the tick timeline becomes the numbered list by default with no horizontal overflow; timeline entries and chips meet 44 px; axe is clean for serious/critical issues on the Crops desk and the Day order readout; the producer link's accessible name is "read this tick", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows weather and soil affect field work.
- **Likely misconception:** the farm decides at the start of the day and never updates. The before/after chips and the "updated at afternoon" note must show intra-day change.
- **First success:** seeing a held order become dispatchable after a dry afternoon in the same day.
- **Teaching order:** field conditions -> hold reason -> tick timeline -> replay.
- **Safe practice:** Practice mode on a small field where a hold costs nothing but time.

## Usability risks

- **Stale state looks fresh** - prevention: an "as of" stamp on every condition and the fresh/stale word in the ticker; recovery: a refresh action.
- **The hold message blames the weather when the cause is soil** - prevention: the message names the gate and the system that wrote the value; recovery: the Day order readout.
- **Replay is trusted blindly** - prevention: the replay stamp shows the seed and a fingerprint; recovery: a diff card when it differs.
- **Trust risk: two screens show different trafficability for the same moment** - prevention: one engine value with its timestamp shown everywhere; recovery: a tooltip that links both to the same source.

- **A hold reason with no enabling action reads as a dead end** - prevention: every hold names the gate, the enabling action and the writing system; recovery: the timeline entry opens the Day order readout at the producing system.
- **A missing moisture reading is read as dry** - prevention: unknown condition shows "not reported" and blocks trafficability claims rather than defaulting to passable; recovery: a refresh action and the weather link.

## Emotional experience and pacing

- **Before:** planning calm, with a little uncertainty about the weather.
- **During:** the satisfaction of watching the farm's reasoning line up with reality.
- **After:** confidence - "the game knew, and it told me".
- **Peak and ending:** the peak is a wet morning that turns into a working afternoon with the reason visible; the ending is a replay that matches exactly. Remove the feeling that the farm acts on stale information.

## Juice and feedback moments

- **Producer-to-consumer link** (level 1): the tick timeline draws one line from the agronomy entry to the scheduler entry with "read this tick"; reduced motion: static line; sound: none.
- **Hold clears** (level 2): the field chip flips from not trafficable to trafficable and the queued order advances; reduced motion: instant flip with outline; sound: soft click, opt-in.
- **Replay matches** (level 3): the replay stamp settles with "identical" next to the recorded fingerprint; reduced motion: static stamp; sound: quiet confirmation, opt-in.

## Open questions

- How much of the system order should a student ever see - names, or just "the farm updates the ground before it plans the crew"?
- Is trafficability the best teaching case, or would a simpler same-tick dependency (daylight before dispatch) be clearer first?
- Should replay comparisons be a guided lesson or an expert tool?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field conditions shown to the player are the same values the scheduler reads in that tick.
- [ ] A held order states its gate, the enabling action and the system that last wrote the value.
- [ ] Replaying the same seed and choices produces an identical day summary, and a mismatch is reported as a finding.
- [ ] The player can see, without jargon, that the ground is updated before the crew is planned.
- [ ] The order outcome card is a receipt: the condition read with its "as of" stamp, the before -> after chips, and dispatched or held with the reason.
- [ ] Every condition value is unit-labelled (mm, %, days), marked estimate or settled, and an unreported value says so instead of reading as dry.
- [ ] The tick timeline is available as a numbered list at 360 px with no horizontal overflow; entries are 44 px and axe is clean for serious/critical issues.
- [ ] A test names the seam: with a mid-tick moisture update, the scheduler reads the value written in the same tick, and a stale read fails the test.

## Core dependencies (out of scope)

- The canonical system order and its validation are engine-owned; the UI displays the order and never reorders systems.
- Trafficability and field readiness are engine state; the UI shows them with the tick they belong to.
- Determinism and replay identity are engine guarantees; the UI only presents the stamp and diff.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
