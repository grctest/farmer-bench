# Juice Theory for FarmBench

> **Status:** working theory, meant to be revised.
> **Audience:** frontend and UX designers, gameplay engineers, learning researchers, and anyone who touches the farming game surfaces.
> **Scope:** presentation only. Nothing in this document changes the simulation, scoring, catalog, engine, or the AI evaluation path. It describes how the farming game mode should *feel*, how the benchmark cockpit should stay honest, and how to build and measure the difference.

---

## Table of contents

- [0. How to use this document](#0-how-to-use-this-document)
- [1. Executive summary](#1-executive-summary)
- [2. Definitions and sources](#2-definitions-and-sources)
- [3. The FarmBench context](#3-the-farmbench-context)
- [4. Principles](#4-principles)
- [5. The emotional model](#5-the-emotional-model)
- [6. The juice model](#6-the-juice-model)
- [7. Juice across time](#7-juice-across-time)
- [8. Surface-by-surface](#8-surface-by-surface)
- [9. Swink's six layers](#9-swinks-six-layers)
- [10. Worked recipes](#10-worked-recipes)
- [11. Anti-patterns](#11-anti-patterns)
- [12. Architecture](#12-architecture)
- [13. Motion](#13-motion)
- [14. Sound](#14-sound)
- [15. Accessibility and comfort](#15-accessibility-and-comfort)
- [16. Performance](#16-performance)
- [17. Testing](#17-testing)
- [18. Instrumentation and research](#18-instrumentation-and-research)
- [19. Roadmap](#19-roadmap)
- [20. Risks](#20-risks)
- [21. Open questions](#21-open-questions)
- [Appendices](#appendices)

---

## 0. How to use this document

This is a design theory plus an implementation brief. Use it in three ways:

1. **As a decision filter.** Before adding an effect, check it against [§4 Principles](#4-principles), the [juice review checklist](#appendix-c-juice-review-checklist), and the intensity policy in [§6.6](#66-mode-policies). If it fails the checklist, it is decoration, not juice.
2. **As a specification.** [§10 Worked recipes](#10-worked-recipes) and [Appendix B](#appendix-b-feedback-lexicon) define the expected treatment for common events, including reduced-motion and sound fallbacks.
3. **As a research plan.** [§18](#18-instrumentation-and-research) describes how to test whether any of this actually helps, using the same four-condition logic as the juiciness literature.

The document deliberately distinguishes **what must be true** (information, honesty, accessibility, parity) from **what should feel true** (warmth, impact, delight). The first category is non-negotiable; the second is taste, tuned by evidence.

---

## 1. Executive summary

1. **Juice is redundant, non-essential feedback that makes an interaction feel acknowledged, understandable, alive, and emotionally proportionate.** It is not the same as game feel, though the two overlap. Mario's coin chime is juice; the "+1 life" text is information.

2. **The best evidence available describes an inverted U.** Kao's N=3018 action-RPG study compared none, medium, high, and extreme juiciness and found both extremes worse than the middle on player experience, intrinsic motivation, time played, and performance. The effect sizes are small (partial η² ≈ 0.003-0.01), so juice is a seasoning, not the meal.

3. **FarmBench is a management game, not an action game.** The most frequent actions are reading, comparing, staging, confirming, and advancing time. Juice should target that mundane loop, not rare fireworks. This is the "juice the moment-to-moment" principle, and it is also the best return on effort.

4. **The most valuable juice here is explanatory, not celebratory.** A game for students should make every flourish encode a fact: a coin that travels from buyer to cash meter teaches where money came from; confetti teaches nothing and can distract. Call this **explanatory juice** and contrast it with **decorative juice**.

5. **FarmBench has a dual identity.** It is a farming game for students and a benchmark for AI. Juice belongs on the game surface, sobriety in the AI cockpit, and nothing decorative over evidence. The human board is separate from the AI board, and juice must never blur that.

6. **The current baseline is near "no juiciness".** The motion vocabulary is a rise animation, a pulse dot, and hover opacity (`src/_astro/src/styles/global.css:150`). That is an opportunity, but it also means we must not skip the boring foundation: latency, pending states, inline validation, and semantic journal entries.

7. **Sequence matters: legibility first, then feel.** The gameplay UX reports repeatedly document missing semantics: no named causes, no typed previews, herd tiles collapsed to species and head count, generic forms. Animating an unclear event produces confusion with better production values.

8. **Juice should be a system, not sprinkles.** A small event vocabulary fed by real `FarmDelta`/`TurnResult`/SSE events, a declarative recipe registry, a budgeted runtime, and persistent intensity settings. This matches the codebase's pattern of pure, unit-tested modules (`feedback.ts`, `language.ts`, `plan.ts`, `suggestions.ts`).

9. **Sound is the largest untapped channel and the largest social risk.** In classrooms and shared offices, sound must be opt-in, mixable, and always paired with a visual equivalent. Haptics are a gamepad bonus, not a plan.

10. **The Game-of-the-Year target is won by place, ritual, tactility, and mastery, not particle count.** The genre's best games feel like a world you inhabit. FarmBench already has the world's depth; juice should make it feel inhabited, responsive, and owned.

---

## 2. Definitions and sources

### 2.1 What "juice" means

There is no single agreed definition. The useful ones cluster:

- **Practice:** "the non-essential visual, audio and haptic effects that enhance the player's experience" (the *Juice* essay). Jonasson and Purho's *Juice it or lose it* is the canonical demo: same Breakout rules, but color, tweening, screen shake, particles, and sound. Whitkin calls it "an emotional lens on design", about tiny actions rather than scoring.
- **Design theory:** Schell's "continuous feedback" and "rewarding the player many ways at once"; Gray's "a juicy game feels alive"; Juul's "excessive positive feedback"; Deterding's "excessive, varied sensual positive feedback".
- **Research:** Kao operationalizes juiciness as audio and visual effects plus menu feedback, and measures its effects empirically.

The disagreement is about scope (effects only? all feedback? an aesthetic?), but the convergence is the important part: **juice is the part of feedback that exceeds the informational minimum in order to make the interaction feel like something.**

### 2.2 What "game feel" means

Swink's definition is "real-time control of virtual objects in a simulated space, with interactions emphasized by polish." His six areas are input, response, context, polish, metaphor, and rules. Polish has five types: animation, visual effects, sound effects, cinematic effects, and tactile effects. Later work groups game feel into physicality, amplification, and support (Pichlmair and Johansen), and notes that game feel can be designed for negative emotions too (Bhatnagar et al., on the blizzard in *Journey* and the wind in *Celeste*).

The practical distinction:

- **Game feel** is whether control feels good: tight, responsive, deep, physical.
- **Juice** is whether the interaction feels expressive, alive, and satisfying beyond the strict information.

A game can have tight feel and no juice (chess). A game can be juicy and feel awful (input lag plus confetti). FarmBench needs both, in that order.

### 2.3 The empirical evidence

The most relevant study is Kao's action-RPG experiment:

- **Design:** four identical game versions differing only in juiciness (none, medium, high, extreme), between-subjects, N=3018 recruited via Amazon Mechanical Turk.
- **Conditions:** a professional effects artist created 120+ visual and 120+ audio effects; frame rates were normalized; separate validation confirmed that conditions did not differ in perceived "fit" of effects.
- **Measures:** Player Experience of Need Satisfaction (PENS), Intrinsic Motivation Inventory (IMI), time played, and in-game performance (character level, attacks, monsters defeated, actions).
- **Findings:** none and extreme both underperformed medium and high across most measures. Extreme specifically hurt intrinsic motivation and performance. The paper interprets none as dry/disengaging and extreme as irritating/distracting.
- **Mechanism:** the paper connects extreme juiciness to the seductive-details literature: distraction from task-relevant information, disruption of schema construction, and diversion toward unhelpful prior knowledge.
- **Caveats:** one genre, one game, one population, self-report plus behavioral measures, and small effect sizes. The *shape* of the curve is the transferable finding; the exact optimum is not.

The POOP-SNOOP thesis adds a qualitative caution from a citizen-science puzzle game: juicy feedback may help learning, but player confusion can confound enjoyment ratings; too much polish can make it hard to grasp the underlying physical sensation; and a clean interface can itself feel professional. Its sound channel was left unexplored, and long-term engagement was out of scope.

### 2.4 What we take from each source

| Source | Take |
|---|---|
| Kao (2020) | Aim for the middle; never default to extreme; measure, don't assume; watch for seductive details |
| Swink (2008) | Feel comes first; polish is a layer; metaphor and rules matter as much as effects |
| Whitkin (2014) | Juice is contextual and emotional; tacked-on effects fail; don't juice a serious surface the same way as a casual one |
| *Juice* essay | Redundancy compensates for the pane of glass; juice the mundane; emotional requirements; "soul" |
| *Making Games Juicy* | The concrete vocabulary: color, easing, scale, sound, particles, shake, characters, music reactivity, hit-stop |
| POOP-SNOOP thesis | Playability fundamentals first; confusion can masquerade as low enjoyment; sound is under-studied; clean can be a feature |

---

## 3. The FarmBench context

### 3.1 The product surfaces

FarmBench currently exposes three ways to stand in the same simulation:

- **Guided Farm** (`/game`, `GameScreen`): intent-level chores, journal, map, plan queue, shop, records, crew. The primary game surface and the main home for juice.
- **Manual** (`/play`, `PlayScreen`): the expert workspace. Tool browser, schema forms, staged batch, phase advance, history. Juice should be quiet and precise.
- **AI cockpit** (`/ai`, `AIScreen`): watching models run. A control room. Juice should be near-zero and honest.

Around them sit **Runs**, **Compare**, **Settings**, and the evidence views (replay, timeline, report, transcript). Those are inspection surfaces and deserve austerity.

### 3.2 The dual identity

FarmBench is two products sharing one engine:

- **A farming game** for students, where feelings, learning, and retention matter.
- **A benchmark**, where the same world measures models, and evidence must be honest, reproducible, and inspectable.

This produces hard rules:

- Juice is **client-side presentation derived from real events**. It never mutates state, tool arguments, or settled numbers, and never invents an outcome.
- The **AI cockpit stays sober**. It is an instrument panel, not a carnival, and the model is not anthropomorphized.
- **Evidence surfaces** get functional emphasis only, never decorative motion.
- **Autonomy labels** (`AI`, `AI-assisted`, `Human + advisor`, `Human`, `Hybrid`, `Practice, unranked`) stay legible through any effect.

### 3.3 The audience

The reports describe a game for students, built on a scored session. That adds a learning constraint:

- Feedback should be immediate, specific, and tied to the mechanic being learned.
- Extraneous detail should be minimized where it competes with the lesson (the coherence principle).
- The interface should support prediction, then reveal, then explanation: a mini learning cycle inside each interaction.
- Accessibility is not optional: motion, sound, color, and cognitive load all need alternatives.

The audience also includes benchmark operators and researchers. They want the opposite of delight: clarity, density, and trust. Progressive disclosure and mode-specific juice policy reconcile the two.

---

## 4. Principles

Twelve principles, in priority order. When they conflict, the lower number wins.

1. **Information before delight.** Never animate away a number, a cause, or a consequence. The juice is an envelope; the letter must remain readable.
2. **Truthful juice.** Every effect encodes a real event from the session. No fake thoughts, fake progress, fake prices, or fake randomness.
3. **Redundancy is accessibility.** One event, several channels (text, icon, color, motion, sound). Removing any one channel must not remove meaning.
4. **Calm where the player thinks; expressive where the player feels.** Decision surfaces get level 1. Outcomes can get 2-3. Evidence gets 0.
5. **Moderation is structural.** Not a matter of taste: frequency budgets, attention budgets, and intensity settings enforce the inverted U.
6. **Juice the mundane.** The most frequent interactions deserve the most polish: selection, staging, confirming, advancing, reading the journal.
7. **Earned celebrations only.** Celebrate when the event is rare, uncertain, player-caused, and numerically shown. Otherwise it is noise.
8. **The numbers are sacred.** Count-ups end exactly on the settled value and can be skipped. Estimates are labeled. Units are always shown.
9. **Presentation never touches the simulation.** Juice is read-only with respect to state, scoring, and the tool contract. Parity is tested.
10. **The farm is a place, not a dashboard.** Prefer diegetic feedback (the field changes, the bin fills, the animal grows) over floating confetti.
11. **Sound is opt-in.** Motion is optional. Meaning is not.
12. **Consistency is a contract.** The same event always gets the same treatment. A feedback lexicon is a promise to the player.

---

## 5. The emotional model

Before choosing effects, decide what the player should feel. This table is the brief for every effect; if an effect serves no row, it is decoration.

| Moment | Target feeling | Feeling to remove |
|---|---|---|
| Launch / mode choice | Invitation, ownership | Confusion about which mode |
| Planning the season | Agency, foresight, curiosity | Overwhelm |
| Committing an action | Confidence, healthy tension | Uncertainty about cost |
| Waiting for a phase | Anticipation, rhythm | Dead time, boredom |
| Good outcome | Pride, relief, delight | Flatness |
| Bad outcome | Honest setback, resolve, learning | Shame, confusion |
| Milestones | Accomplishment, nostalgia | Noise |
| Season end | Reflection, closure, wanting more | Anti-climax |
| Returning to a save | Familiarity, warmth | "Where was I?" |

Two notes:

- **Tension is a legitimate target.** A farm game about risk should make the moment before a big loan or a forward contract feel weighty. This is anticipation juice, not anxiety manufacturing: the player has the information and the choice.
- **Relief is a target too.** After a hard decision, the interface should exhale. The beat after a settlement or a phase advance is part of the design.

---

## 6. The juice model

### 6.1 The juice hierarchy of needs

Do not skip levels:

1. **Functional feedback** - my input registered (button press, pending, disabled reason).
2. **Semantic feedback** - what happened, why, how much, and what to do next.
3. **Emotional amplification** - how to feel, proportional to significance.
4. **Ambient life** - the farm feels inhabited between events.
5. **Ceremony** - rare, earned, memorable milestones.
6. **Expression** - the farm feels like *theirs* (naming, layout, choices, history).

The reports suggest FarmBench is still fighting for levels 1-2 on many surfaces. Adding level 3 before level 2 is what produces the "extreme juiciness" failure mode: lots of feeling, no understanding.

### 6.2 The intent taxonomy

| Intent | Question it answers | Example |
|---|---|---|
| Acknowledge | Did it register? | Button compress, field highlight |
| Explain | What caused this? | Moisture gauge drains into the bin card |
| Amplify | How big was this? | Heavier easing for a bigger sale |
| Anticipate | Something is coming | Drumroll before an auction result |
| Celebrate | Mark this | First harvest ceremony |
| Warn | Careful | Frost chip with a breath of cold |
| Teach | Learn this | Chip expands into a "why" card |
| Ambient | Is the world alive? | Birds, weather tint, machinery hum |
| Orient | Where/when am I? | Phase transition, day stamp |

Rule: every event gets exactly **one primary intent**. If an event wants to be both a warning and a celebration, it is two events or it is badly designed.

### 6.3 The channel taxonomy

| Channel | Cost | Accessibility | Best for |
|---|---|---|---|
| Motion (transform/opacity) | Low | Reduced-motion needed | Acknowledge, explain, orient |
| Color/light | Low | Never color-only | Warn, orient, celebrate |
| Typography/numbers | Low | Tabular, readable | Explain, amplify |
| Iconography | Low | Always paired with text | Explain, teach |
| Particles (SVG/canvas) | Medium-high | Cap, reduced-motion | Celebrate, ambient |
| Camera/screen | High | Motion-sickness risk | Amplify, ceremony (rare) |
| Sound | Medium-high | Opt-in, visual equivalent | Acknowledge, amplify, ambient |
| Haptics | Medium | Opt-in, gamepad only | Acknowledge, impact |
| Copy/voice | Low | Localizable | Explain, teach, warn |
| Timing (stagger, pause, silence) | Low | Reduced-motion variant | Anticipate, amplify |

The matrix rule: every event gets one primary channel and any number of redundant secondary channels. Redundancy is the point: with motion off, sound and text carry it; with sound off, motion and text carry it; with both off, text carries it.

### 6.4 Intensity levels

Five levels, mapped to Kao's conditions so research and product speak the same language:

| Level | Name | What it adds | Where it is the default |
|---|---|---|---|
| 0 | Ledger | Instant state change, static emphasis | Evidence surfaces |
| 1 | Instrument | Micro-transitions, focus, number change, inline validation | Manual, AI cockpit |
| 2 | Farm | Easing, soft particles, map life, journal rise, phase beat, soft sound | Guided Farm default |
| 3 | Festival | Milestone ceremonies, richer sound, animal delight | Earned moments only |
| 4 | Extreme | Screen shake, full confetti, loud stingers | Research condition only, never default |

### 6.5 Budgets

Two budgets sit on top of the level:

- **Frequency budget.** No more than one "loud" event per 8-10 seconds, and never two loud events overlapping. Routine actions are capped at level 1-2 regardless of the global setting.
- **Attention budget.** During a form, a preview, or a market decision, the ceiling drops to level 1. The screen is calm where the player must think.

This is the practical response to the inverted U: the global setting is a preference, but the local budget is context-sensitive.

A third budget is worth adding:

- **Novelty budget.** The same effect shown every time becomes wallpaper. Reserve the richest variants for the first N occurrences of an event, then settle into a quieter version. This is the opposite of slot-machine novelty, which is deliberately unpredictable; here the *unpredictability is removed* and only the intensity decays.

### 6.6 Mode policies

| Surface | Default intensity | Character | Allowed | Not allowed |
|---|---|---|---|---|
| Launch / mode chooser | 2 | Inviting | Hero scene motion, card hover, remembered choice | Autoplay sound, noise |
| Guided Farm | 2, with 3 at milestones | Warm, tactile, explanatory | Map life, journal rise, number rolls, soft sounds, earned celebrations | Screen shake, confetti on routine actions, blocking animation |
| Manual | 1 | Precise, quiet, fast | Focus, inline validation, number change, subtle transitions | Ambient animation, stingers, celebration |
| AI cockpit | 0-1 | Calm control room | Progress shimmer, honest status, log transitions, diff highlights | Mascots, celebration, fake thinking, anthropomorphic flourishes |
| Replay / Compare / Reports / Transcript | 0 | Ledger | Static emphasis, diff highlights | Any decorative motion or sound |
| Settings / Records / tool index | 0-1 | Utility | Search feedback, focus | Decoration |

The asymmetry is the point: the more a surface is about evidence, the less juice it gets.

---

## 7. Juice across time

Farming is slow. A decision made in spring pays off in autumn, and a model of the player that only handles immediate feedback will fail to teach. This is the management-sim version of the game-feel problem, and it deserves its own concept:

> **Temporal juice** is the set of techniques that keep cause and effect perceptible across long delays.

Mechanisms worth building:

- **Cause tags.** Every journal entry names the decision or condition that caused it: "stand thinned because you planted 9 days late", "N short at flowering", "bin got hot after 3 days without aeration".
- **Persistent projections.** The field card keeps an estimate with a band ("expected harvest 182 bu/ac ± 14") that is updated as conditions change, so the player can watch reality diverge from expectation.
- **Ghost comparisons.** At harvest or sale, show the estimate the player saw when they made the decision beside the actual result. This is the feedback loop closing, and it is the single best learning device in a slow game.
- **History timelines.** Field, herd, lot, and finance history views that accumulate the farm's story.
- **Season recap.** A replay of decision → outcome chains, not just a score.
- **Delayed acknowledgments.** When a decision's consequence finally lands, re-surface the original choice ("you booked this combine in June"). This costs almost nothing and makes the world feel causal.

Temporal juice is mostly *semantic*, not decorative. That is fine: the point is that juice in a slow game is often a visualization of causality rather than a burst of particles. A sparkline that shows the nitrogen curve crossing the uptake curve is juice in the most meaningful sense: non-essential feedback that makes the mechanic feel real.

---

## 8. Surface-by-surface

The current components and the gaps already documented in `gameplay_ux_reports/` ground this table.

| Surface | Current state | Juice opportunity | Level | Guardrail |
|---|---|---|---|---|
| Farm map (`farm-board.tsx`) | Static SVG treemap, hover opacity, selection ring | Tile state transitions (growing, harvested, flooded), selection bloom, adjacency highlights (hives, waterways), acre labels that settle, ambient shimmer | 2 | No parallax; no motion under labels; reduced-motion crossfade |
| Selected entity (`selected-entity.tsx`) | One summary line + generic buttons | Stage timeline that fills, chip reveals, "next best action" pulse, herd portrait | 2 | Chips keep text + icon |
| Action catalog | Grouped chores filtered by selection | Category micro-icons, availability fade, "new" marker, staged count badge | 2 | Don't hide unavailable actions without a reason |
| Schema forms / action dialog | Generic controls, dry-run preview | Field focus glow, inline validation nudge (2px), unit suffixes, variant switch crossfade | 1 | No shaking the whole dialog; no animation while typing |
| Dry-run preview | Envelope summary | Stacked cost bar, before → after numbers, yield band widening, risk chips | 2 | Skippable and exact |
| Plan tray (`plan-tray.tsx`) | List with reorder/remove | FLIP reorder, add/remove, batch total, submit pulse | 2 | Never reorder without user input |
| Batch submit | Round consumed | Short commit beat: compress, settle, budget ticks down, result strip | 2 | Under 400ms; never blocks |
| Round budget | Bar | Segments that spend, a soft tick, a warning at one remaining | 1-2 | No fake urgency |
| Journal (`journal-panel.tsx`) | Grouped entries, rise animation | Cause → magnitude → next step, iconography, unread marker, day summary, before/after mini-visuals | 2 | Stays readable and copyable |
| Inbox | Informational tool output | Structured cards, extracted details, raw expander | 1-2 | No celebration for information |
| Alerts / deadlines | Lists and chips | Severity language (a knock, not a jackpot), grouped due windows, a calm critical interrupt | 2 | No red flashing; no sound for routine |
| Weather | Today + 7-day outlook | Gentle HUD tint, frost breath, rain streak confined to the card, optional sound | 2 | No full-screen weather effects |
| Holdings / herds | Aggregated lots, letter chips | Species portraits, condition expressions, product-collection moment, growth ring | 2 | Animals are characters; the model is not |
| Shop | Product list | Category cards, price comparison, "what this unlocks", receipt | 2 | Real prices, no fake discounts |
| Records / More tools | Flat id list, tool browser | Search feedback, empty states, breadcrumb transitions | 1 | Utility surfaces stay quiet |
| Workforce | Crew list | Roster cards, role icons, coverage chips, hire handshake | 2 | Don't gamify labor exploitation |
| Market desk | Generic sell action | Bid ticker (static under reduced motion), net comparison, settlement ticket reveal | 2-3 | Stale bids must look stale |
| Phase advance | Button | The heartbeat: light shift, day stamp, weather breath, journal day group | 2 | < 250ms; instant setting |
| Harvest | Generic action | Field to stubble, yield count-up, grain to bin, moisture gauge | 3 | Count ends exactly on the real value |
| Sale | Generic action | Settlement ticket, line items, net count, cash meter | 3 | Losses get a quieter treatment |
| Animal birth / hatch / product | Generic | A gentler, longer beat with portrait and name, skippable | 3 | Sensitive to death and slaughter tone |
| Season end | Score view | NAV curve draws, key moments, best/worst decisions, next-year seed | 3 | Data-honest; skippable |
| AI cockpit (`AIScreen.tsx`) | Raw log stream | Honest status, turn summary, tool-call chips, cost/token meter | 1 | No fake thoughts, no celebration |
| Compare / Replay | Tables and diffs | Static emphasis only | 0 | No motion |

---

## 9. Swink's six layers

The six-layer audit is useful because it forces us to stop treating "juice" as a synonym for "particles".

### 9.1 Input

- Natural mappings matter. Dragging a chore from the catalog onto a field is more natural than select-then-form; a plan tray reorder should be a drag with a physical settle.
- Input sensitivity is contextual: forms want precision and low expressiveness; the map wants low precision and high expressiveness (hover, lasso, zones).
- Keyboard-first remains mandatory (`UX/05-frontend.md`). Every effect must be reachable and operable without a mouse.
- Touch (later) has no hover: any hover-only affordance needs a tap equivalent.

### 9.2 Response

- Latency is feel. Budgets: local acknowledgment under 100ms; optimistic stage under 150ms; server confirmation as a distinct event, not the same animation replayed.
- Model reveals as an ADSR envelope: fast attack, short decay, stable sustain, gentle release.
- No spinner replaces content. Keep the old content with a pending badge, or use a skeleton.
- Phase advance is capped at 250ms unless the player opted into a longer beat.

### 9.3 Context

- The map is the spatial context and should carry more meaning: acre-weighted scale (already present), zones, adjacency warnings (hives, waterways, buffers), buildings, animals, machinery.
- Constraints define sensation. The farm should feel like a place with edges, roads, and neighbors, not a treemap in a card.
- Practice mode is the "gameplay garden": a zero-scoring sandbox where feel can be tuned and players can experiment without consequences. It is an asset for both design and learning.

### 9.4 Polish

The five types, mapped:

- **Animation:** transitions, stagger, FLIP, count-ups, stage changes.
- **Visual effects:** particles, highlights, weather, map life.
- **Sound effects:** the opt-in palette.
- **Cinematic effects:** rare and tiny (a 2-4px camera nudge at most, never during forms).
- **Tactile effects:** gamepad haptics, opt-in.

### 9.5 Metaphor

Pick one and commit: the farm is a real place, rendered as a warm illustrated management board. Do not mix metaphors. Animals look like animals, money looks like a ledger, weather looks like weather.

Swink's representation/treatment distinction is useful: a field tile representing 160 acres must *behave* like a field (big, slow, seasonal), not like a button. Treatment (color, typography, sound, motion) reinforces the representation. If we swapped the corn icon for a rocket without changing mechanics, the game would feel different for no mechanical reason, which is exactly the point.

### 9.6 Rules

Juice should reveal rules, never obscure them. The Power Pellet example is a FarmBench certification premium or a market contract: the rule changes how the player treats the object, and the visual language should make the rule visible (a contract badge that changes a lot's treatment, a quarantine that fences an area). Never use juice to hide a rule the simulation will enforce.

---

## 10. Worked recipes

Concrete specs, written the way a ticket would be.

### 10.1 Planting corn (decision + commitment)

- **Trigger:** the player confirms Plant in the action dialog for Field F-12.
- **Semantic payload:** work order queued; cost $X split into seed/fertilizer/lime/machine/crew; soil-temperature gate passed; insurance deadline shown.
- **Pre-commit (level 2, explanatory):** as the variety changes, the cost bar re-stacks (transform, 180ms), the yield band widens or narrows (width transition), the soil-temperature needle eases to the new reading (220ms), and the planting-window marker slides along the ribbon. All numbers remain visible and exact.
- **On confirm (level 2):** the primary button compresses 2px and releases (80ms); the dialog cross-fades to a result strip (160ms); a seed glyph travels from the strip to the field tile (240ms, ease-out) when the map is visible; the field tile's stroke pulses once and its stage chip crossfades (160ms); a dry papery sound plays if sound is on; cash rolls to the new value (300ms, tabular-nums, ending exactly on the settled value); a journal entry rises with a "Planted" icon.
- **Reduced motion:** no glyph travel; the field tile updates instantly with a 150ms background flash; the result strip appears; sound still respects the sound setting.
- **Guardrails:** no confetti, no screen shake, total animation under 400ms, the next action immediately available.
- **Acceptance:** after the interaction, the player can state what changed and what it cost from the feedback alone.

### 10.2 Harvest (payoff)

- **Trigger:** a harvest work order resolves.
- **Semantic payload:** bushels, moisture, grade, dockage, drying cost, storage destination.
- **Juice (level 3):** the field tile transitions to stubble (crossfade plus a dust puff capped at a dozen particles); the yield counts up over 500ms with tabular figures; if a bin is selected, grain flows along a short path into the bin card and the fill level rises; the moisture gauge settles with an amber band if wet; the journal entry summarizes with a "why this yield" expander.
- **Reduced motion:** numbers appear at final value with a 200ms highlight; bin fill jumps with a one-frame flash; no particles.
- **Loss variant:** if the yield is below the estimate, the same motion plays but with neutral-warm color, honest copy ("Heat at tassel cost ~12 bu/ac"), and no sad trombone. Never punish the player with the interface.
- **Acceptance:** the player can explain the gap between estimate and result using the interface alone.

### 10.3 Selling a lot (settlement)

- **Trigger:** a sale settles.
- **Semantic payload:** gross, grade adjustment, shrink, hauling, commission, net.
- **Juice (level 3):** a settlement ticket slides up from the market desk (240ms); line items reveal in sequence (60ms stagger); the net counts (400ms); the cash meter fills with a warm, single coin sound; if net is negative, a soft thunk and copy explaining the deduction.
- **Reduced motion:** ticket fades in, all line items visible, no count-up.
- **Guardrail:** the count ends on the actual settled value; a "skip" input reveals it instantly.

### 10.4 A failed action (recovery)

- **Trigger:** the dispatcher rejects a call.
- **Juice (level 1-2):** the offending field nudges 2px horizontally once (120ms); an inline explanation expands beneath it; the plan tray keeps the item with a "needs attention" badge; the toast is a plain sentence with the next valid action. No screen shake, no red flash, no buzzer.
- **Reduced motion:** no nudge; the explanation auto-expands and receives focus.
- **Acceptance:** a new player can read why it failed and what to try next without seeing a raw code (the roadmap's own criterion).

### 10.5 Phase advance (the heartbeat)

- **Trigger:** advance phase or day.
- **Semantic payload:** phase settled, payroll/obligations/weather/market changes.
- **Juice (level 2):** a 180ms light shift in the HUD tint, a day/phase stamp that slides in, the journal's day group collapsing into a summary, a short weather breath (frost sparkle, rain streak) confined to the weather card, and an optional soft clock tick.
- **Reduced motion:** instant tint and stamp, no slide.
- **Guardrail:** under 250ms; an "instant" setting; never blocks the next action; never plays when rounds remain unexpectedly.

### 10.6 A critical alert (danger)

- **Trigger:** a new critical alert (disease outbreak, margin call, heat wave, withdrawal).
- **Juice (level 2):** the alert chip enters with a single firm scale (1.02 → 1.0), the category icon draws once, the action rail pulses once. If sound is on, a low two-note knock, not a klaxon.
- **Reduced motion:** static chip with a bold icon and text.
- **Guardrail:** no flashing, no red overlay, no focus theft.

### 10.7 Animal product collection or birth (gentle ceremony)

- **Trigger:** eggs collected, milk recorded, calf born, chicks hatched.
- **Juice (level 3):** a portrait card appears with the animal's name and a small condition expression; a product glyph counts into the inventory; a growth ring advances. For birth, a soft chime and a longer beat (800ms), skippable.
- **Reduced motion:** portrait and final values appear together.
- **Tone guardrail:** death, culling, and slaughter use a different, quieter language: no celebration, a neutral acknowledgment, and the economic facts.

### 10.8 Season end (ceremony)

- **Trigger:** day 365, bankruptcy, or stop.
- **Juice (level 3):** a full-view summary where the NAV curve draws in 800ms, key moments appear as stamps on the timeline, best and worst decisions are called out with their actual numbers, and a short "next year" card offers a seed. Skippable at any time.
- **Reduced motion:** all content static, no draw.
- **Guardrail:** the score and evidence remain one click away; no alternative facts; no ranking implication for practice runs.

---

## 11. Anti-patterns

Each of these is a real failure mode, drawn from the literature or from FarmBench's own constraints.

- **Masking:** adding effects over an unclear mechanic. Fix the semantics first.
- **Confetti inflation:** celebrating routine actions until celebration means nothing.
- **Attention theft:** motion or sound during a form, a preview, or a market decision.
- **Dishonest juice:** count-ups that end on a rounded or wrong value; fake progress bars; fake model "thinking".
- **Slot-machine schedules:** variable rewards engineered to compel repeats. The juiciness paper notes that juicier loot-box audio increased opening; that is a dark pattern we should deliberately not reproduce.
- **One-channel feedback:** color-only, sound-only, motion-only. Always redundant.
- **Blocking animation:** any effect the player must wait through before acting again.
- **Screen shake in a management UI:** almost never appropriate; reserve it for a single catastrophic, clearly-labeled event, if at all.
- **Juice on evidence:** motion in ledgers, diffs, transcripts, or reports.
- **Anthropomorphizing the model:** mascots or emotional language in the AI cockpit.
- **Sound spam:** overlapping stingers, loud loops, no mute.
- **Fake loading:** extending a fast request to show a tip.
- **Tacked-on effects:** flourishes unrelated to the mechanic (Whitkin's warning).
- **Over-praise:** "crowd goes wild" for a minor action.
- **Punishing failure:** buzzers, shaming copy, shaking the world when a form is invalid.
- **Theme drift:** effects that don't share a palette, timing, or sound family.

---

### 11.1 A note on negative juice

Sometimes the right juice is subtraction. Deliberate friction for consequential actions:

- a hold-to-confirm for irreversible sales,
- a pause before a large loan,
- a moment of silence after a loss,
- a slower reveal for a bid that will expire,
- a typed amount for a bankruptcy-level decision.

This is the "game feel for struggle" idea: the interface can be honest about weight. The rule is that friction must be *informative*, not obstructive: it must communicate that this decision is different, not make the player fight the UI.

---

## 12. Architecture

A juice layer, not juice sprinkles. Keep it in the web client (`src/_astro`), per the ground rules in `gameplay_ux_prompts/README.md`.

```text
TurnResult / FarmDelta / SSE event / local UI event
        │
        ▼
juice/events.ts      pure mapping: what happened → JuiceEvent[]
        │
        ▼
juice/recipes.ts     JuiceEvent + surface context → RecipeId
        │
        ▼
juice/runtime.ts     intensity, budgets, priority, coalescing, settings
        │
        ├── motion.ts   CSS transitions/animations + Web Animations API
        ├── sound.ts    Web Audio, opt-in, small samples, voice cap
        ├── haptics.ts  gamepad, opt-in
        └── announce.ts ARIA live regions (always on, independent of juice)
```

Design notes:

- **Events come from real deltas.** `feedback.ts` already computes a `FarmDelta` from before/after context. Extend that vocabulary (cash, inbox, alerts, deadlines, day, phase) with entity-level deltas (field stage, herd head, lot quantity, work order status) and dispatcher results (accepted, rejected, preview). Juice never invents an event.
- **Recipes are declarative data, not code scattered in components.** A recipe declares intent, channels, duration, easing, intensity floor, surface allowlist, reduced-motion fallback, and sound id. This makes it auditable and testable.
- **The runtime is a scheduler with a budget.** It drops or downgrades effects when the budget is spent, coalesces repeated events (ten journal entries arriving at once become one staggered group), and cancels on navigation.
- **Settings are first-class:** intensity (0-4), motion, sound, haptics, calm mode, per-channel toggles, instant phase advance. Persist with `@nanostores/persistent` next to the existing theme and density keys in `ui-state.ts`.
- **Pure functions are unit-tested** with `bun test`, like `plan.ts`, `suggestions.ts`, and `feedback.ts` already are.
- **Announcements are not juice.** ARIA live announcements happen regardless of the visual setting. Juice is an enhancement, never the only carrier of information.

Suggested file layout:

```text
src/_astro/src/game/juice/
  events.ts        // FarmDelta / TurnResult → JuiceEvent
  recipes.ts       // JuiceEvent + context → RecipeId
  runtime.ts       // scheduling, budgets, settings
  motion.ts        // WAAPI helpers, FLIP, count-up
  sound.ts         // Web Audio manager, opt-in
  haptics.ts       // gamepad pulses, opt-in
  settings.ts      // persisted preferences
  types.ts         // JuiceEvent, Recipe, Intensity, Channel
```

## 13. Motion

Motion tokens as CSS custom properties in `global.css`:

- **Durations:** `--fb-fast: 120ms`, `--fb-base: 200ms`, `--fb-slow: 320ms`, `--fb-ceremony: 800ms`.
- **Easings:** standard `cubic-bezier(0.2, 0, 0, 1)`, enter `cubic-bezier(0, 0, 0.2, 1)`, exit `cubic-bezier(0.4, 0, 1, 1)`, emphasis `cubic-bezier(0.2, 0, 0, 1.2)` (sparingly, never for text).
- **Distances:** 2px nudge, 8px rise, 16px slide.
- **Stagger:** 40-60ms per item, capped at five items.

Implementation rules:

- CSS transitions for state changes; CSS keyframes for one-shot flourishes; Web Animations API only where dynamic values are needed (FLIP, count-up via `requestAnimationFrame`).
- No animation library is currently in `src/_astro/package.json`. Adding one is a real decision; exhaust CSS and WAAPI first.
- Respect the 300KB first-load island budget (`UX/05-frontend.md`).
- Every animation must be interruptible and cancellable.
- Text never moves while being read; numbers use `tabular-nums` so count-ups don't shift layout.

## 14. Sound

Sound is the biggest channel and the biggest social risk.

- **Off by default.** A single "Enable sound" control in settings and in the game HUD.
- **A cohesive palette:** UI tick, confirm, cancel, coin, paper, machine, animal, weather, warning, ceremony.
- **Family semantics:** money sounds share a timbre; warnings share a different one. Players learn the language.
- **Web Audio:** preload short samples, suspend until a user gesture, cap concurrent voices, duck music under alerts.
- **Every sound has a visual twin** and a caption-friendly label for the event.
- **Never autoplay** on page load.
- **A quiet mix by default:** the mix should sit under the player's attention, not on top of it.
- **Localization-aware:** prefer tonal/mechanical sounds over voice; any voice line needs a text equivalent and translation strategy.

**Haptics:** gamepad only, opt-in, one short pulse per confirmed action, none for errors.

## 15. Accessibility and comfort

- `prefers-reduced-motion` is honored by default, with a manual override (some users prefer more motion than the OS setting). The existing reduced-motion block in `global.css:193` is the seed.
- Never carry information only in motion, sound, or color. Every effect has a text/icon twin.
- No flashing above 3 Hz; no strobing; no full-screen color flashes.
- No parallax or zoom behind form fields or long text.
- Focus never moves because of an effect; effects never intercept keyboard input.
- Ceremonies are skippable and never timed.
- Calm mode reduces intensity globally and disables ambient motion.
- Contrast stays WCAG AA; effects must not reduce text contrast while active.
- Announce meaningful results politely (`aria-live="polite"`), never assertively for routine events.
- Provide a text summary for any animated chart.
- Test with keyboard only, with reduced motion, with sound off, and with a screen reader.

## 16. Performance

- Animate only `transform` and `opacity`; avoid layout-affecting properties except through FLIP.
- Cap particles (e.g., 40 on screen), recycle them, and prefer one canvas overlay to hundreds of SVG nodes.
- Coalesce SSE bursts; the existing hook batches with `requestAnimationFrame`, and the juice runtime should additionally collapse same-type events.
- Cancel all effects on route change and dialog close.
- Measure with the production build on a low-end laptop; keep a frame budget (no long task over 16ms caused by juice).
- Keep the juice module small and tree-shakeable.
- Degrade gracefully: if the device is slow, drop to level 1 rather than dropping frames.

## 17. Testing

- **Unit:** event → recipe mapping; intensity clamping; budget and coalescing logic; settings persistence.
- **Component:** happy-dom tests for reduced-motion fallbacks and for "information still visible with juice off".
- **Parity:** a test that a scripted turn produces the same state hash and score with juice enabled and disabled. Juice must be presentation-only.
- **Accessibility:** keyboard-only pass; axe pass if the dependency is approved; a manual reduced-motion checklist.
- **Visual:** optional screenshot checks for key surfaces at intensity 0 and 2.
- **Playtest:** the only real test of feel. Small, frequent sessions beat one big one.

---

## 18. Instrumentation and research

This is where FarmBench can contribute something the literature lacks: an empirical comparison of **explanatory** versus **decorative** juice in a learning-focused management game.

### 18.1 Telemetry (local, privacy-respecting)

- Events shown, skipped, muted, or downgraded.
- Time to first action, time per phase, time per form, form abandonment.
- Rage clicks, repeated invalid submissions, dialog open/close churn.
- Journal opens, "why" expanders, tool discovery breadth.
- Settings changes (intensity, sound, motion), and when players turn juice off.
- Session length, season completion, return rate.

### 18.2 Study design

- **Conditions:** intensity 0 / 1 / 2 / 3, plus a 2×2 contrast of explanatory vs decorative at equal intensity.
- **Participants:** student cohorts; between-subjects for outcomes, within-subjects for preference (counterbalanced).
- **Measures:** comprehension of four core levers (e.g., corn planting timing, nitrogen, flowering water, harvest moisture), task success, rounds used, errors, time to complete a standardized 30-day slice, adapted PENS/IMI, NASA-TLX cognitive load, SUS, perceived trust/professionalism, motion discomfort, and "would play again".
- **Analysis:** ANOVA/MANOVA as in Kao, with effect sizes; qualitative think-aloud and interviews ("what did that sound mean?").
- **Hypotheses:**
  - H1: an inverted U on enjoyment and engagement, with the optimum at 2-3.
  - H2: explanatory juice improves comprehension over decorative juice at the same intensity.
  - H3: juice has no effect on benchmark score for identical calls (parity).
  - H4: reduced-motion players show no comprehension penalty (information parity).
- **Power honestly:** Kao's effects were small, so pilot before committing to N. Preregister.

### 18.3 What success looks like

- Players understand more, not just enjoy more.
- No accessibility group is disadvantaged.
- No benchmark artifact changes.
- The optimal intensity is known, documented, and configurable.
- Qualitative feedback explains *why*, not just *how much*.

---

## 19. Roadmap

A plausible sequencing, not a commitment.

| Phase | Work | Acceptance |
|---|---|---|
| 0. Foundations (1-2 weeks) | Motion tokens, settings (intensity/motion/sound/calm), juice event vocabulary, runtime skeleton, reduced-motion infrastructure | Juice off equals current behavior; settings persist; unit tests pass |
| 1. Feedback floor (2-3 weeks) | Input acknowledgment, pending states, inline validation, number changes, focus/highlight, journal semantics gateway | Every action has an immediate visible acknowledgment; no information carried only by motion |
| 2. Map and entities (2-3 weeks) | Tile state transitions, selection, herd/building cards, chips, adjacency highlights | The map feels responsive at 100 fields; no layout thrash; reduced-motion parity |
| 3. Decision surfaces (3-4 weeks) | Explanatory previews (cost stacks, gauges, bands), plan tray FLIP, submit beat, round budget | Previews teach; total animation under 400ms; forms stay calm |
| 4. Payoffs and ceremony (2-3 weeks) | Harvest, sale, animal product/birth, certification, season end, debt milestones | Rare, earned, skippable, honest numbers |
| 5. Ambient and soundscape (2-3 weeks) | Weather/season ambience, sound palette, optional haptics | Sound off by default; visual equivalents; voice cap |
| 6. Study and tune (4-6 weeks) | Four-condition study, explanatory vs decorative, analysis, retune | Inverted U confirmed or refuted; defaults updated from evidence |

Dependencies: phase 1 can start immediately; phases 2-4 benefit from the semantic improvements the gameplay UX reports already specify; phase 6 requires stable conditions.

---

## 20. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Juice masks missing mechanics | High | High | Fix semantics first; every recipe cites a real event |
| Cognitive overload in forms | Medium | High | Attention budget: level 1 in decision surfaces |
| Motion sickness / sensory issues | Medium | High | Reduced motion, calm mode, no parallax in text areas |
| Performance regressions | Medium | Medium | CSS/WAAPI only, particle caps, production profiling |
| Sound annoyance in classrooms | High | Medium | Off by default, volume, per-channel mute |
| Benchmark contamination | Low | Critical | Client-only layer, parity tests, evidence surfaces at level 0 |
| Anthropomorphizing the AI | Medium | Medium | Cockpit policy, copy review |
| Over-celebration of trivia | High | Medium | Frequency budget; an "earned" test per ceremony |
| Theme drift / inconsistent art | Medium | Medium | Art direction doc and a feedback lexicon before effects |
| Dark-pattern drift | Low | High | Ethics review: no variable-reward schedules, no urgency theater |
| Localization bloat | Medium | Low | Icons + short keys, not long effect captions |

---

## 21. Open questions

1. **Tone:** cozy-warm, weathered-realistic, or a mix? This decides palette, sound, and animal art. The current palette is warm and earthy; the simulation is economically serious. Recommendation: warm, honest, and a little weathered, not pastel-cozy.
2. **Diegesis:** how far from a dashboard can we go without 3D? A middle path (illustrated farmstead, characters, portraits, seasonal palette, map-first navigation) is achievable; a full 3D world is explicitly out of scope (`UX/01-product-scope.md`, N1).
3. **Sound context:** classrooms may be silent or shared. Is sound ever on by default? Probably not.
4. **Device target:** desktop browser first; touch later. Drag interactions and haptics depend on this.
5. **Sensitive content:** bankruptcy, disease, death, slaughter. What tone do we take? Juice is where tone is most visible; decide deliberately.
6. **Is juice part of the scored experience or a preference?** Recommendation: a preference layer, always; the scored session is identical underneath.
7. **How do we present the dual identity?** One product with a mode switch, or visibly two rooms? The three-mode shell (Guided Farm / Manual / AI) already suggests: one farm, three ways to stand in it.

---

## Appendices

### Appendix A: Glossary

| Term | Meaning |
|---|---|
| Juice | Redundant, non-essential feedback that makes an interaction feel alive, legible, and satisfying |
| Game feel | The tactile sensation of control: input, response, context, polish, metaphor, rules |
| Polish | The details that convey physicality: animation, VFX, SFX, cinematic, tactile |
| Explanatory juice | An effect that encodes a fact or cause |
| Decorative juice | An effect that adds only aesthetic energy |
| Ceremony | A rare, earned, skippable celebration |
| Ambient | Background life that makes the world feel inhabited |
| Anticipation | A build-up before a consequence |
| Diegetic feedback | Feedback inside the game world (the field changes) rather than outside it (a toast) |
| Redundancy | The same meaning carried by multiple channels |
| Intensity level | The 0-4 juice setting (Ledger, Instrument, Farm, Festival, Extreme) |
| Attention budget | The local cap on juice during high-cognitive-load moments |
| Temporal juice | Techniques that keep cause and effect perceptible across long delays |
| Juice debt | The comprehension risk accumulated when effects are added before semantics |

### Appendix B: Feedback lexicon

The canonical treatment of common events. Values are defaults, not laws. "RM" is the reduced-motion fallback. Sound is always opt-in.

| Event | Intent | Primary | Secondary | Level | RM | Sound |
|---|---|---|---|---|---|---|
| Field selected | Acknowledge | Stroke ring + 1.02 scale | Label emphasis | 1 | Static ring | Soft tick |
| Chore staged | Acknowledge | Plan tray item enters (FLIP) | Count badge | 1-2 | Fade | Tick |
| Batch submitted | Orient | Round budget spends | Result strip | 2 | Instant | Commit |
| Call rejected | Warn + Explain | Field nudge 2px | Inline cause, tray badge | 2 | Inline expand | None |
| Cash increases | Amplify | Number roll | Coin glyph | 2 | Final value + highlight | Coin |
| Cash decreases | Amplify (sober) | Number roll | Downward glyph | 2 | Final value + highlight | Paper |
| New alert | Warn | Chip scale once | Rail pulse | 2 | Static chip | Knock |
| Phase advance | Orient | Tint shift + stamp | Day group summary | 2 | Instant | Tick |
| Harvest | Celebrate | Yield count + field transition | Bin fill, moisture | 3 | Final values | Rustle |
| Sale | Celebrate | Ticket reveal | Net count, cash fill | 3 | All visible | Coin |
| Birth / hatch | Celebrate (gentle) | Portrait + name | Growth ring | 3 | Static portrait | Soft chime |
| Season end | Ceremony | NAV draw | Moments, recap | 3 | Static | Optional theme |
| Model turn resolved (AI) | Acknowledge | Log line + chip | Progress | 1 | Instant | None |
| Evidence diff | Orient | Static emphasis | None | 0 | N/A | None |

### Appendix C: Juice review checklist

Use this in every PR that adds or changes an effect.

- [ ] It encodes a real event from the session (no invented state).
- [ ] It has one primary intent from the taxonomy.
- [ ] There is a text or icon equivalent; information survives with juice off.
- [ ] It has a reduced-motion fallback that preserves meaning.
- [ ] It has a sound-off path (sound is a bonus, not a carrier).
- [ ] It fits the attention budget for its surface (level 1 in forms, previews, decisions).
- [ ] It is under the frequency budget (no overlapping loud events).
- [ ] It is interruptible, cancellable, and under the duration budget.
- [ ] Any number it shows ends exactly on the settled value and can be skipped.
- [ ] It does not move focus, block input, or intercept keys.
- [ ] It respects the mode policy (game vs cockpit vs evidence).
- [ ] It has a calm mode / intensity-0 behavior.
- [ ] It shares the palette, ease, and sound family with existing effects.
- [ ] It is tested at intensity 0 and 2, with reduced motion, and with sound off.
- [ ] It does not celebrate a routine action.
- [ ] It does not punish failure.
- [ ] It does not create a variable-reward schedule.
- [ ] Performance: it animates only transform/opacity, caps particles, and cancels on unmount.

### Appendix D: Surface inventory and default levels

| Surface | Default level | Owner | Notes |
|---|---|---|---|
| Launch / mode chooser | 2 | UX | Invitation, not noise |
| Guided Farm HUD | 2 | UX | Phase tint, day stamp |
| Farm map | 2 | UX | The heart |
| Selected entity / field card | 2 | UX | Chips and timeline |
| Action catalog | 2 | UX | Availability and staging |
| Action dialog / forms | 1 | UX | Calm |
| Preview | 2 | UX | Explanatory |
| Plan tray | 2 | UX | FLIP and totals |
| Batch submit | 2 | UX | Short beat |
| Round budget | 1-2 | UX | Honest spend |
| Journal | 2 | UX | The narrative spine |
| Inbox | 1-2 | UX | Structured, no celebration |
| Alerts / deadlines | 2 | UX | Knock, not jackpot |
| Weather | 2 | UX | Confined ambience |
| Holdings / herds | 2 | UX | Portraits and condition |
| Shop | 2 | UX | Comparison and receipt |
| Records / tool index | 1 | UX | Utility |
| Workforce | 2 | UX | People, not stats |
| Market desk | 2-3 | UX | Ticket and ticker |
| Phase advance | 2 | UX | The heartbeat |
| Harvest / sale / birth | 3 | UX | Earned |
| Season end | 3 | UX | Ceremony |
| AI cockpit | 1 | UX | Honest instrument |
| Compare / replay / reports | 0 | UX | Evidence |

### Appendix E: References

**Juiciness and game feel**

- Kao, D. "The effects of juiciness in an action RPG." *Entertainment Computing* (2020). https://doi.org/10.1016/j.entcom.2020.100359
- Swink, S. *Game Feel: A Game Designer's Guide to Virtual Sensation.* Morgan Kaufmann, 2008. See also Swink's 2007 Gamasutra article, "Game Feel: The Secret Ingredient."
- Whitkin, J. "Juicy: a useful game design term?" *Game Developer* (Gamasutra), January 31, 2014.
- "Juice." *maggieappleton.com* (essay on juice in games and software).
- "Making Games 'Juicy'." Article on juicing a Breakout-style game; includes the Jonasson and Purho videos.
- Jonasson, M., and Purho, P. *Juice it or lose it* (talk/demo), 2012.
- Schell, J. *The Art of Game Design.* 2008.
- Juul, J. *A Casual Revolution.* 2010.
- Deterding, S. "The Lens of Intrinsic Skill Atoms." 2015.
- Hicks, K., et al. Work on a framework for juicy design and empirical studies of juiciness, user experience, and intrinsic motivation.
- Pichlmair, M., and Johansen, M. "Designing Game Feel: A Survey." 2020.
- Bhatnagar, et al. Work on game feel and negative emotions (*Journey*, *Celeste*).
- Wikipedia. "Game feel." (accessed 2026)

**Learning and seductive details**

- Harp, S. F., and Mayer, R. E. "How seductive details do their damage: A theory of cognitive interest in science learning." *Journal of Educational Psychology* (1998).
- Mayer, R. E. *Multimedia Learning* (coherence principle).
- Rey, G. D. "A review of research and a meta-analysis of the seductive details effect." *Educational Research Review* (2012).

**FarmBench internal documents**

- `UX/01-product-scope.md` - product goals, non-goals, personas, autonomy model, UX principles.
- `UX/04-human-play-and-autonomy.md` - the human provider, turn lifecycle, round budget, evidence separation.
- `UX/05-frontend.md` - the Astro/React stack, screens, components, accessibility, performance.
- `lat.md/operator-dashboard.md` - the dashboard's architecture and implemented screens.
- `src/_astro/src/game/ROADMAP.md` - the Guided Farm workstreams, including "game feel and accessibility".
- `gameplay_ux_prompts/` and `gameplay_ux_reports/` - the player-facing prompt library and the analysis of the current dashboard, e.g. `plan-prompt/crops-01-corn.md`, `plan-prompt/animals-01-layer-hen.md`, `sales-prompts/03-cash-bid-weight-advice-farmer.md`.

---

*This document is a living theory. Revise it as evidence arrives; the principles are meant to outlast the specific effects.*
