# Seam ordering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The ingredients for causality exist as separate views: `ContextBuiltAtView` publishes the day, phase and tick the context was built at (`src/_elysia/app/src/protocol.ts:4675-4679, 4749-4750`), the Crops desk shows harvest readiness with a moisture value, an estimate tag and a safe-storage band (`src/_astro/src/components/game/crop-desk.tsx:2063-2140`), paused work orders carry a reason (`src/_elysia/app/src/protocol.ts:4310-4316`), and RunDetail has a replay panel with frame hashes and a diff (`src/_astro/src/islands/RunDetail.tsx:390-512`). What is absent is the seam itself: no Field conditions card names trafficability with an "as of" stamp, no tick timeline shows producers ahead of consumers, no dispatch line says the value was read fresh or stale this tick, no day-order readout lists the systems that ran, and no replay stamp says "same seed, same day". The player can inspect a run; they cannot watch the farm update the ground before it plans the crew.

## What the prompt asks for

- **Canonical order:** producers (weather, agronomy) run before consumers (scheduler), in a fixed order.
- **Same-tick freshness:** the scheduler reads the field value written in that tick, not the previous one.
- **Visible cross-system state:** trafficability and readiness shown before and after a tick.
- **Deterministic replay:** same seed and choices produce the same day, so a surprise can be explained.
- **Honest holds:** a trafficability hold names the gate and the enabling action.
- **No silent drift:** if the system set diverges, the run stops loudly.
- **Surfaces:** Field conditions card, tick timeline, hold explanation, replay stamp, Day order readout, receipt after the tick.
- **Feedback:** the preview names the exact condition and current value; the outcome card keeps the condition with its "as of" stamp and before -> after chips.
- **Accessibility:** chips with text + icon + pattern, numbered-list alternative to the timeline, units and estimate tags, 360 px list, 44 px chips.
- **Progression:** one field and a wet-field lesson -> timeline -> replay -> day order.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field conditions with trafficability and "as of" stamp | no | no | no | The Crops desk shows harvest readiness and moisture only (`src/_astro/src/components/game/crop-desk.tsx:2063-2140`); `builtAt` is a context-level stamp (`src/_elysia/app/src/protocol.ts:4675-4679`) |
| Moisture band with unit and estimate tag | yes | partial | partial | Readiness renders moisture %, an `(estimate)` tag, safe storage and severe gates (`src/_astro/src/components/game/crop-desk.tsx:2086-2124`) |
| Before/after condition chips across a tick | no | no | no | No chip pair exists; the day clock emits a boundary sentence (`src/_astro/src/components/game/day-clock.tsx:25-51`) |
| Tick timeline with producers left of consumers | no | no | no | The decision trace groups tool calls by domain (`src/_astro/src/components/game/decision-trace-panel.tsx:78-150, 350-410`), not by system order |
| Day order readout listing systems and read/write | no | no | no | No such view exists; RunDetail says the engine does not publish per-boundary pass rows (`src/_astro/src/islands/RunDetail.tsx:875-878`) |
| Dispatch says fresh or stale value | no | no | no | Paused orders carry `pausedReason` and `status` (`src/_elysia/app/src/protocol.ts:4310-4316`), no freshness word |
| Hold names gate, enabling action and writing system | partial | no | partial | The Crops desk lists readiness reasons (`src/_astro/src/components/game/crop-desk.tsx:2127-2140`) and the work queue explains priority holds (`src/_astro/src/components/game/work-orders-desk.tsx:328-348`), but neither names the writing system |
| Replay available with frame hashes | partial | no | partial | Frames carry index, tick, day, phase and state hash (`src/_elysia/app/src/protocol.ts:253-265`; `src/_astro/src/islands/RunDetail.tsx:390-463`) |
| Replay stamp "same seed, same day" | no | no | no | The replay panel prints index/tick/day/phase/hash badges (`src/_astro/src/islands/RunDetail.tsx:438-463`), not a match verdict |
| Replay mismatch shown as a finding | partial | no | partial | Lens verdicts have `match | mismatch | unsupported | not-replayed` (`src/_elysia/app/src/protocol.ts:468-475`); no replay-mismatch card exists |
| System-set mismatch stops the run loudly | partial | no | partial | State invariants are pass/rejected with an error (`src/_astro/src/islands/RunDetail.tsx:857-879`); no system-set verdict is published |
| Operation preview names the exact condition gate | partial | no | partial | Readiness is shown beside the field (`crop-desk.tsx:2063-2140`), but no operation preview joins gate to current value |
| Order outcome as a receipt with before -> after chips | no | no | no | Receipts are generic tool receipts (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`) |
| 360 px numbered list and 44 px chips | no | no | no | Replay is a slider and badge strip (`RunDetail.tsx:426-463`); readiness uses small badges (`crop-desk.tsx:2077-2078`) |

## Gaps

- **[Critical] No same-tick seam is visible.** `builtAt` gives day/phase/tick (`protocol.ts:4675-4679`) but no view ties a field value to the system that wrote it or the tick in which the scheduler read it. The prompt's central guarantee - producers before consumers in one tick - cannot be observed, only asserted.
- **[Critical] No tick timeline or Day order readout.** The decision trace lists humanized tool names by domain (`decision-trace-panel.tsx:78-150, 350-410`); the state-invariant note says the engine does not publish per-boundary pass rows (`RunDetail.tsx:875-878`). There is nothing to expand when a player asks "why did that happen?".
- **[High] Trafficability is absent.** The Crops desk's condition card is harvest readiness with moisture and storage bands (`crop-desk.tsx:2063-2140`), not a trafficability / readiness / frost chip set with an "as of" stamp.
- **[High] Dispatch freshness is not labelled.** Paused work orders carry a reason (`protocol.ts:4310-4316`), but no line says whether the order read a value written this tick or a stale one.
- **[Medium] Replay identity is unverified.** The replay panel shows frame hashes (`RunDetail.tsx:438-463`) and lens verdicts can express mismatch (`protocol.ts:468-475`), but no card stamps "same seed, same day" or files a mismatch as a finding.
- **[Medium] The hold message cannot name the writer.** Neither readiness reasons (`crop-desk.tsx:2127-2140`) nor queue notes (`work-orders-desk.tsx:328-348`) carry a producing system.
- **[Medium] No outcome receipt.** The generic receipt (`action-dialog.tsx:1043-1090`) does not keep the condition read, its stamp and before -> after chips.
- **[Medium] Small targets and no list alternative.** Replay uses a slider and badges (`RunDetail.tsx:426-463`); readiness badges are small (`crop-desk.tsx:2077-2078`).

## Proposed UX

- **Field conditions card on the Crops desk.** Reuse the existing readiness panel (`crop-desk.tsx:2063-2140`) and add per-field chips: trafficable / marginal / not trafficable, moisture band, frost, each with an "as of phase/tick" stamp from `builtAt` (`protocol.ts:4675-4679`). Chips are text + icon + pattern, with units and an estimate tag where applicable.
- **Operation preview with the exact gate.** In ActionDialog's Review stage (`action-dialog.tsx:474-506`), state the condition gate, its current value and what happens to the order if the condition flips mid-tick - dispatched on the fresh value or held with the new reason.
- **Tick timeline beside the dispatch ticker.** A horizontal strip of the systems that ran, producers left of consumers, with a static line labelled "read this tick" when the scheduler consumed a value written in that tick. A numbered-list alternative carries the same information at 360 px. This must be server-published; the client must not invent an order.
- **Hold explanation.** Every hold names the gate, the enabling action and the producing system in player words ("The soil pass updated this at afternoon"). Reuse the existing `<details>` pattern from the work queue (`work-orders-desk.tsx:328-349`) but add the writer and the action.
- **Order outcome receipt.** Extend the receipt stage (`action-dialog.tsx:1043-1090`) with the condition read and its stamp, before -> after chips, and dispatched/held with the reason, instead of a bare toast.
- **Replay stamp and finding.** Add a "Same seed, same day" stamp with seed, ruleset and a short fingerprint to the replay panel (`RunDetail.tsx:418-463`); a mismatch opens a card with the two summaries and a Report action through `FindingsCard` (`integrity-desk.tsx:1153-1212`).
- **Day order readout collapsed by default.** A disclosure beside the tick timeline listing the systems in order with read/write notes, opened only when the player asks "why?"; the current invariant note already teaches that only rejections are published (`RunDetail.tsx:875-878`).
- **Empty and stale states.** "No fields yet. Buy or lease land to see field conditions." and an unreported moisture value says "not reported" and blocks a trafficability claim, never reads dry.

## Data and server needs

- Keep `ContextBuiltAtView` as the freshness source (`protocol.ts:4675-4679`); every condition chip must show the tick it belongs to.
- A `FieldConditionView` is needed with `fieldId`, `trafficability`, `moistureBand`, `frost`, `asOfTick` and `writerSystem`. The current readiness view is harvest-specific (`crop-desk.tsx:2063-2140`).
- A `TickOrderView` is needed: ordered system names, each with `reads[]`, `writes[]` and a `readThisTick` link. RunDetail explicitly says per-boundary pass rows are not published (`RunDetail.tsx:875-878`), so this is new server data.
- A dispatch receipt needs `conditionRead`, `asOfTick`, `fresh: boolean`, `before[]`, `after[]` and `holdReason`; paused work orders carry only a reason today (`protocol.ts:4310-4316`).
- Replay identity needs a seed/ruleset fingerprint and a match verdict; frames carry state hashes (`protocol.ts:253-265`) and lens verdicts have a `mismatch` state (`protocol.ts:468-475`) but they are not joined.
- A system-set mismatch verdict must be published before the UI can stop loudly; today only state invariants are projected (`RunDetail.tsx:857-879`).
- Redaction: field ids and system names are internal; show a field label and a player-word system name ("the soil pass"), never an internal seam id.

## Accessibility

- Condition chips use text + icon + pattern, never colour alone; the readiness card already tags estimates in text (`crop-desk.tsx:2086-2099`) - keep that for the new chips.
- The tick timeline has a numbered-list alternative with identical information; at 360 px the list is the default, with no horizontal overflow.
- Values carry units (mm, %, days) and fixed precision with an estimate tag; readiness already prints moisture % and safe-storage bands (`crop-desk.tsx:2115-2123`).
- Keyboard: timeline entries are focusable and expand to the hold explanation; closing returns focus to the entry that opened it. Today the replay slider is the closest control (`RunDetail.tsx:426-463`).
- Reduced motion: no sweeping producer-to-consumer arrow; the link is a static line. Juice caps decision surfaces at level 1 (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "canonical order" becomes "the order the farm runs things"; "stale" is a word on the dispatch line, not an internal code.
- Chips and timeline entries meet 44 px; readiness badges are currently small (`crop-desk.tsx:2077-2078`). Axe cleanliness on the Crops desk and Day order readout is `unverified static` until run.
- Names match visible content: the producer link's accessible name is "read this tick", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows weather and soil affect field work; the readiness card teaches moisture as a gate (`crop-desk.tsx:2086-2124`).
- **Likely misconception:** the farm decides once at the start of the day and never updates. The before/after chips and an "updated at afternoon" note are the correction; neither exists today.
- **First success:** a held order becoming dispatchable after a dry afternoon in the same day, with the reason visible.
- **Teaching order:** field conditions -> hold reason -> tick timeline -> replay -> day order.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a small field where a hold costs only time.

## Usability risks

- **Stale state looks fresh** - prevention: an "as of" stamp on every condition and a fresh/stale word in the ticker; recovery: a Refresh preview action. Today only a context-level stamp exists (`protocol.ts:4675-4679`).
- **The hold blames weather when the cause is soil** - prevention: name the gate and the writing system; recovery: the Day order readout. Today neither readiness reasons nor queue notes name a writer (`crop-desk.tsx:2127-2140`; `work-orders-desk.tsx:328-348`).
- **Replay is trusted blindly** - prevention: stamp seed and fingerprint; recovery: a diff card when it differs. Today only frame hashes are shown (`RunDetail.tsx:438-463`).
- **Trust risk: two screens show different trafficability for the same moment** - prevention: one engine value with its tick shown everywhere; recovery: a tooltip linking both to the same source.
- **A hold reason with no enabling action reads as a dead end** - prevention: every hold names gate, action and writer; recovery: the timeline opens the Day order readout at the producing system.
- **A missing moisture reading is read as dry** - prevention: "not reported" blocks a trafficability claim; recovery: Refresh and the weather link.

## Emotional experience and pacing

- **Before:** planning calm, with a little weather uncertainty; the condition card makes it legible.
- **During:** the satisfaction of watching the farm's reasoning line up with reality; decision surfaces stay quiet (`juice.ts:6-16`).
- **After:** confidence - "the game knew, and it told me".
- **Peak and ending:** the peak is a wet morning turning into a working afternoon with the reason visible; the ending is a replay that matches exactly. Remove the feeling that the farm acts on stale information.
- **Today:** the invariant note ("does not publish per-boundary pass rows": `RunDetail.tsx:875-878`) is honest but leaves the player with exactly that feeling.

## Juice and feedback moments

- **Producer-to-consumer link** (level 1): the timeline draws one static line from the soil entry to the scheduler entry with "read this tick"; reduced motion: static line; sound: none.
- **Hold clears** (level 2): the field chip flips from not trafficable to trafficable and the queued order advances; reduced motion: instant flip with outline; sound: soft click, opt-in.
- **Replay matches** (level 3): the replay stamp settles with "identical" beside the fingerprint; reduced motion: static stamp; sound: quiet confirmation, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- How much of the system order should a student ever see - names, or just "the farm updates the ground before it plans the crew"? The engine does not publish per-boundary pass rows (`RunDetail.tsx:875-878`).
- Is trafficability the best teaching case, or would a simpler same-tick dependency such as daylight before dispatch be clearer first?
- Should replay comparisons be a guided lesson or an expert tool? The replay panel is already an advanced tab (`RunDetail.tsx:194-195`).
- Does an "as of" stamp on every chip reduce hesitation or add clutter at 360 px?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - tool names are humanised in the trace (`decision-trace-panel.tsx:48-50`), no seam task exists.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no condition-aware operation preview.
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no condition receipt.
- [ ] Field conditions shown to the player are the values the scheduler reads that tick. **Unmet on the surface** - no joined view.
- [ ] A held order states its gate, enabling action and writing system. **Unmet** - reasons exist (`protocol.ts:4310-4316`), writer does not.
- [ ] Replaying the same seed and choices produces an identical day summary, and a mismatch is a finding. **Unmet** - frame hashes only (`RunDetail.tsx:438-463`).
- [ ] The player sees, without jargon, that the ground is updated before the crew is planned. **Unmet** - no timeline.
- [ ] The order outcome card keeps condition, stamp, before -> after chips and dispatched/held reason. **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] Every condition value is unit-labelled, marked estimate or settled, and unreported values say so. **Partial** - readiness moisture does this (`crop-desk.tsx:2086-2124`), trafficability does not exist.
- [ ] The timeline is a numbered list at 360 px with no overflow, 44 px entries and axe clean. **Unmet**.
- [ ] No raw system name, JSON or id on a player surface. **Unmet** - frame hashes and record ids are printed (`RunDetail.tsx:445`).
- [ ] A test would fail if the scheduler read a stale moisture value. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- The canonical system order and its validation are engine-owned; the UI displays the order and never reorders systems.
- Trafficability and field readiness are engine state; the UI shows them with the tick they belong to (`protocol.ts:4675-4679`).
- Determinism and replay identity are engine guarantees; the UI presents the stamp and diff (`protocol.ts:253-278`).
- Per-boundary pass rows and a system-set mismatch verdict are not published today (`RunDetail.tsx:875-878`); the engine must publish them before the timeline can be more than a disclosure.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
