# Game UX Theory for FarmBench

> **Status:** working theory, meant to be revised.
> **Audience:** the solo developer building FarmBench's farming surfaces, and anyone who will later extend the player-facing UX prompt library.
> **Scope:** the user experience of the farming game mode and its surrounding dashboard. This is not a game-design document and not a code-change document. It is the UX lens that sits beside [`theories/juice-theory.md`](juice-theory.md): this document decides *what the player needs to understand and do*; the juice document decides *how it feels while they do it*.

## Table of contents

- [0. How to use this document](#0-how-to-use-this-document)
- [1. Executive summary](#1-executive-summary)
- [2. What game UX is](#2-what-game-ux-is)
- [3. The player's mind](#3-the-players-mind)
- [4. Heuristics](#4-heuristics)
- [5. Information architecture and interface](#5-information-architecture-and-interface)
- [6. The player journey](#6-the-player-journey)
- [7. Communicating with the player](#7-communicating-with-the-player)
- [8. Accessibility as UX](#8-accessibility-as-ux)
- [9. Platforms and input](#9-platforms-and-input)
- [10. FarmBench surfaces and mode policy](#10-farmbench-surfaces-and-mode-policy)
- [11. The solo developer's UX process](#11-the-solo-developers-ux-process)
- [12. Measurement without playtesters](#12-measurement-without-playtesters)
- [13. Enhancing the UX prompt library](#13-enhancing-the-ux-prompt-library)
- [14. Anti-patterns and ethical guardrails](#14-anti-patterns-and-ethical-guardrails)
- [15. Roadmap](#15-roadmap)
- [16. Risks](#16-risks)
- [17. Open questions](#17-open-questions)
- [Appendices](#appendices)

---

## 0. How to use this document

This is a practical UX reference for a one-person team. It is written to be used in four ways:

1. **As a design lens.** Before building a screen, ask the questions in [§2](#2-what-game-ux-is) and [§3](#3-the-players-mind), then check the result against the heuristics in [§4](#4-heuristics).
2. **As a review protocol.** When a feature is "done", run the heuristic pass, the cognitive walkthrough, and the self-test script in [§12](#12-measurement-without-playtesters) before calling it done.
3. **As a policy for the three modes.** [§10](#10-farmbench-surfaces-and-mode-policy) states what UX quality means in Guided Farm, Manual, the AI cockpit, and the evidence views, which are different products sharing one dashboard.
4. **As an input to the prompt library.** [§13](#13-enhancing-the-ux-prompt-library) proposes concrete additions to `gameplay_ux_prompts/TEMPLATE.md` and a rubric for judging the reports they produce.

A note on evidence: the UX literature normally assumes playtests with real players. This document deliberately does not. [§12.8](#128-the-limits-of-solo-validation) is honest about what a solo developer cannot know without players, and everything before it is written to reduce the risk of obvious failure without pretending to prove fun.

---

## 1. Executive summary

1. **Game UX is not UI.** UI is the surface (menus, HUD, buttons, icons, feedback effects). UX is the whole experience of using the game: the journey, the sequencing, the comprehension, the emotions, and the accessibility. A useful test: if the fix is a color, size, position, or piece of motion, it is UI; if it requires changing *what appears, when it appears, or whether it appears at all*, it is UX.

2. **Usability is a subset of UX, not a synonym.** Usability asks whether players can use what was built effectively and efficiently. UX asks whether the whole experience is clear, comfortable, engaging, and emotionally right. Good usability is the baseline; exceptional UX differentiates.

3. **Games are a strange UX domain because friction can be the product.** A banking app should remove every obstacle. A game deliberately places obstacles in the player's path and calls them challenge. The skill is telling *intended* friction from *accidental* friction: a hard boss is the experience; a hard-to-use inventory is a defect.

4. **The goal is not efficiency.** Nobody wants their game completed efficiently. The goal is competence, motivation, emotion, flow, and mastery. Efficiency matters for the interface *around* the fun, not the fun itself.

5. **The UX pyramid is a value hierarchy.** Functional → reliable → usable → convenient are task qualities; pleasurable → meaningful are experience qualities. The "convenient chasm" is the gap where most products stop. Games must cross it; a benchmark cockpit should not try.

6. **Learnability gates usability, and usability gates emotional experience.** If a player cannot learn the rules, they cannot use the mechanics; if they cannot use the mechanics, the intended emotion never lands. Diagnose at the lowest broken layer, not the highest.

7. **In FarmBench, the interface competes with the game.** Every second spent in a form, a menu, or a tool browser is a second not farming. The UX job is to keep that tax low without making the simulation illegible.

8. **Progressive disclosure is the core technique.** Show the minimum needed for the current action, reveal the next layer when the player has context. The same complexity revealed in the right order feels like the game opening up; dumped at once, it feels like homework.

9. **The dual identity changes the UX policy.** The farming game optimizes for learnability, pleasure, and meaning; the AI cockpit optimizes for trust, observability, and truth; the evidence views optimize for precision and inspectability. One dashboard, three standards.

10. **A solo developer compensates for missing playtesters with process, not optimism.** Heuristic review, cognitive walkthroughs, cold-start self-tests, error injection, accessibility audits, instrumentation, and AI-assisted critique reduce obvious failure. They do not prove fun. Design conservatively, make choices configurable, and document the uncertainty.

11. **The prompt library is the spec.** Better UX prompts produce better UX reports. The proposed template additions ([§13](#13-enhancing-the-ux-prompt-library)) are: player mental model, first success, learnability ladder, information hierarchy and withholding, usability risks, emotional experience, trust and honesty, solo validation plan, and open questions.

12. **The first five minutes are the whole game.** A new player decides in minutes, not hours. The first session should produce one clear, satisfying success, with complexity revealed only as it is earned.

---

## 2. What game UX is

### 2.1 UX, UI, usability, game design

A working set of distinctions:

| Term | Question it answers | Scope |
|---|---|---|
| **Game design** | What are the rules, systems, goals, and challenges? | The simulation and its mechanics |
| **UX** | What happens to the player, in what sequence, at what density, and how does it feel? | The whole experience of learning, using, and playing |
| **UI** | What does the interface look like, and how is it laid out and operated? | Menus, HUD, forms, icons, prompts, feedback surfaces |
| **Usability** | Can the player use it effectively, efficiently, and without error? | A subset of UX: clarity, control, error prevention, recovery |

The boundary between game design and UX is genuinely blurry, and that is fine. What matters is not the org chart but the question being asked. The UX questions are: *What is the first thing a new player does? What gets introduced in session one, and what is deliberately withheld? Where is friction intentional and where is it accidental? What does the player need to know right now, and what are they being told instead? When they fail, do they understand why?*

FarmBench adds a second UX user: the operator watching an AI run. The operator's UX is about observability, trust, and control, not delight. And it adds a third: the researcher reading evidence. That UX is about precision and navigation. The same dashboard must serve all three without confusing them.

### 2.2 What makes game UX different

The standard product-UX instincts fail in games in five specific ways:

1. **Friction is sometimes the product.** In a productivity app, every obstacle is a defect. In a game, obstacles are the reason people showed up. Difficulty is a feature; confusion is not. Telling those apart is the core skill. A player struggling with a boss is having a good time; a player struggling with the inventory sort is not. Analytics often cannot tell them apart, which is why qualitative judgment matters.

2. **The goal is not task completion.** Product UX optimizes for speed and success. Game UX optimizes for engagement, mastery, and feeling. A funnel that ends quickly is not necessarily a good funnel.

3. **The interface competes with the game.** In a product, the interface *is* the app. In a game, the interface is a tax the player pays to reach the fun. Keep the tax low without making the game illegible.

4. **The audience is not the developer.** Teams become "too close" to their projects and cannot perceive them as a new player would. A solo developer is maximally too close. External perspective is not optional; it must be manufactured.

5. **The experience is long and emotional.** Games are consumed over hours, days, and weeks, and the emotional arc matters: tension and release, novelty and mastery, failure and recovery. UX that only optimizes the first ten seconds misses the season.

### 2.3 Usability and engageability

Two pillars, both necessary:

- **Usability:** clear visual hierarchy, intuitive controls, smart feedback, accessibility, error prevention and recovery, performance. It clears the path to the real challenge.
- **Engageability:** motivation (why should I engage?), emotion (what do I feel?), and flow (am I absorbed?). It is what keeps players in the experience once the path is clear.

The failure modes are asymmetric:

- Usable but not engaging: easy to play, quickly forgotten.
- Engaging but not usable: players never get to the good part.
- Neither: abandoned.
- Both: the game that people finish and recommend.

For FarmBench, Guided Farm needs both. Manual needs usability first. The AI cockpit needs usability plus trust. Evidence views need usability and reliability, and should not chase engageability.

### 2.4 The UX pyramid

The UX pyramid separates task qualities from experience qualities:

| Layer | Category | What it means |
|---|---|---|
| **Meaningful** | Experience (subjective, qualitative) | Has personal significance |
| **Pleasurable** | Experience | A memorable experience worth sharing |
| **Convenient** | Task (objective, quantifiable) | Super easy to use; works like I think |
| **Usable** | Task | Can be used without difficulty |
| **Reliable** | Task | Is available and accurate |
| **Functional** | Task | Works as programmed |

The "convenient chasm" sits between convenient and pleasurable: *few products rise above this point*. That is the most important line in the diagram for FarmBench. Most software, including most game dashboards, stops at "convenient". A farming game of the year has to be pleasurable and, ideally, meaningful.

Two nuances:

- The pyramid is a value hierarchy, not a workflow. You do not "finish" reliable and move on; a product can be pleasurable in one place and unreliable in another. Use it to ask *which layer is the weakest for this surface*.
- In games, friction can be the experience. The pyramid applies to accidental friction. A deliberately hard boss is not a usability failure; a confusing pre-boss menu is.

Mapping to FarmBench's modes:

| Mode | Pyramid target | Rationale |
|---|---|---|
| Guided Farm | Usable → Convenient → Pleasurable → Meaningful | The game must cross the chasm. |
| Manual | Functional → Reliable → Usable → Convenient | The expert workspace should be effortless, not delightful. |
| AI cockpit | Functional → Reliable → Usable | Trust comes from accuracy and observability, not pleasure. |
| Evidence views | Functional → Reliable | Precision over personality. |
| Launch / mode choice | Usable → Convenient | Orientation, quickly. |

### 2.5 Learnability, usability, emotional experience

A second diagnostic stack, which is a gating funnel:

| Layer | Diagnostic questions | FarmBench translation |
|---|---|---|
| **Learnability** | Do players understand the game rules and core mechanics? Do teaching scenarios work? | Can a student learn plant → tend → harvest → store → sell and the meaning of the four corn levers in session one? |
| **Usability** | Are the controls and UI supportive and easy to use? Can players utilize the core mechanics? | Once understood, can they act quickly, without form fatigue, with previews and recovery? |
| **Emotional experience** | Is the experience emotive as intended? Are pace, balance, and challenge in line with intent? | Does it feel like farming: seasonal rhythm, risk, stewardship, pride at harvest, weight at a margin call? |

The gating logic matters. If learnability fails, usability cannot be experienced: the player never gets to the controls because they are lost in the rules. If usability fails, emotion cannot land: the player is fighting the interface instead of living the fantasy. Do not try to fix a learnability problem with animation, or a usability problem with a story beat. Diagnose downward.

---

## 3. The player's mind

Good UX is applied psychology. These are the mechanisms that matter most, with the practical implication for FarmBench.

### 3.1 Perception and Gestalt

Players perceive grouping, contrast, hierarchy, and motion before they read anything.

- **Proximity:** things close together are read as related. Group a field's stats with the field, not with the global header.
- **Similarity:** same color/shape means same kind. Use one icon family per domain and keep it stable.
- **Continuity and alignment:** a timeline should read as a line, a ledger as columns.
- **Closure:** players fill gaps; incomplete shapes can feel broken. Keep frames and panels coherent.
- **Figure/ground:** the active dialog must clearly sit above the farm; dim the background rather than compete with it.
- **Common fate:** things that move together are seen as one. If two unrelated panels animate at once, they will be read as related.

Practical rule: if a player cannot squint at the screen and still see the right hierarchy, the layout is wrong.

### 3.2 Attention

Attention is limited and mostly involuntary. You cannot tell players to "pay attention"; you must compete for it honestly.

- Put critical, frequently changing information where the eye already goes (edges, near the action, near the relevant entity).
- Keep the center of the play surface clear.
- Reserve interruption for genuinely urgent events. If everything is urgent, nothing is.
- Use progressive disclosure to reduce simultaneous stimulus.
- Motion is the strongest attention magnet. Use it for what matters and never during deep thought.

### 3.3 Memory and cognitive load

Working memory is small. The interface should not depend on it.

- **Recognition over recall:** show options, history, context, recent values, and tooltips rather than requiring players to remember.
- **Chunking:** group by domain (crops, animals, money, equipment) and by task (plan, act, review).
- **External memory:** the journal, records, inbox, and history exist so the player does not have to hold the season in their head.
- **Intrinsic vs extraneous load:** the simulation is intrinsically complex; do not add extraneous load with unclear labels, redundant steps, or decorative distraction.
- **Just-in-time information:** teach at the moment of application, not in a manual.

### 3.4 Motivation

Self-determination theory names three basic needs: **competence**, **autonomy**, and **relatedness**.

- **Competence:** the player feels skillful. Provide clear goals, readable feedback, and a difficulty curve that lets them win before it makes them work.
- **Autonomy:** the player feels like a causal agent. Offer meaningful choices, not fake ones. Let them set their own pace in practice mode.
- **Relatedness:** the player feels connected. In a single-player farm, this comes from characters (animals, workers, neighbors), the world's responsiveness, and the sense that the farm knows them.

Be careful with extrinsic rewards. A badge for every click can crowd out intrinsic motivation. Rewards should mark genuinely achieved milestones, not drip-feed dopamine.

### 3.5 Emotion and flow

Flow happens when challenge matches skill: too easy → boredom, too hard → frustration. The designer's job is to hold the band. In a management game this means:

- Early: low stakes, quick wins, forgiving systems.
- Middle: compounding consequences, optimization, specialization.
- Late: mastery, legacy, big strategic choices.

Emotion is also shaped by pacing and contrast. A quiet winter makes spring feel alive. A tense market decision needs a calm screen around it. The peak-end rule suggests that players remember the high point and the ending, so invest in harvests and season recaps.

### 3.6 Mental models and metaphor

Players bring real-world knowledge: soil, weather, animals, money, contracts. Good UX matches those expectations, or explicitly teaches where the game differs.

- Use real-world metaphors where they hold (a bin is a container, a loan is a balance, a sick animal needs a vet).
- Break them deliberately and visibly (a cow is worth a herd's equity, a crop insurance policy has a deadlines logic).
- The farm map is a powerful mental model: space, adjacency, scale, ownership. Lean into it.
- The dashboard is a second metaphor (office, ledger, control room). Do not mix it with the farm metaphor carelessly; decide which screen is which.

### 3.7 Individual differences

Players differ in gaming experience, domain knowledge, age, ability, culture, language, device, time, and motivation. The benchmark adds model and researcher differences.

- Design for the least experienced intended player first, then add expert paths (progressive disclosure, "all tools").
- Never assume your own familiarity. The curse of knowledge is the solo developer's default state.
- Accessibility is not a niche: temporary impairments (bright sun, noisy room, one hand busy), situational limits (small screen, slow device), and permanent disabilities all benefit from the same accommodations.

---

## 4. Heuristics

A heuristic is a rule of thumb for critique, not a law. These are organized in three layers: general usability, game-specific, and FarmBench-specific.

### 4.1 General usability heuristics in game language

| # | Heuristic | In a game | Failure smell | Solo check |
|---|---|---|---|---|
| 1 | Visibility of system status | The game shows what is happening: saved, loading, pending, turn resolved, phase advanced | Silent submits, stale numbers, mystery spinners | Ask "what state am I in?" at every screen |
| 2 | Match between system and real world | Farm language, units, metaphors, plain words | Jargon walls, tool names as verbs, inconsistent units | Read the copy aloud as a farmer would |
| 3 | Player control and freedom | Undo, cancel, back, skip, remap, pause anywhere | Trapped dialogs, no escape, forced sequences | Try to get out of every state with Escape/Back |
| 4 | Consistency and standards | Same button confirms; icons stable; platform conventions | A "Sell" that sometimes means "list" | Inventory every verb and icon |
| 5 | Error prevention | Confirmation for destructive acts, disabled impossible acts, previews | Accidental irreversible sales, invalid forms | Deliberately try the wrong thing |
| 6 | Recognition rather than recall | Options visible, history kept, context shown | "What field was I on?" after a dialog | Can you finish without memorizing? |
| 7 | Flexibility and efficiency | Keyboard, palette, batch, presets, automation | Power users forced through wizards | Time yourself in Manual mode |
| 8 | Aesthetic and minimalist design | Only what matters now; no chartjunk | Every panel visible at once | Remove one thing and see if it hurts |
| 9 | Help players recognize, diagnose, recover from errors | Plain cause, next action, preserved input | Raw codes, blame, lost work | Break it on purpose and recover |
| 10 | Help and documentation | Contextual, searchable, task-oriented | Manuals nobody reads | Ask "where would I look?" from the screen |

### 4.2 Game-specific heuristics

| # | Heuristic | What it means | Failure smell | Solo check |
|---|---|---|---|---|
| 11 | Teach through play | Onboard with a doable action and a clear result, not a feature tour | First five minutes are text and tabs | Give yourself one task with no docs |
| 12 | One new thing at a time | Introduce mechanics as they are needed | Everything unlocked at once | List what is introduced in session one |
| 13 | Fair challenge, readable stakes | Difficulty matches skill; success and failure are legible | Surprise losses with no warning | Can you explain why you lost? |
| 14 | Immediate, proportional feedback | Every input answers within a fraction of a second, at a volume that matches significance | Delayed or flat responses | Do an action and watch the first 200ms |
| 15 | Meaningful agency | Choices have consequences; no fake choices | Illusion of choice, no tradeoffs | Remove the choice and see if anything changes |
| 16 | Pacing and contrast | Tension and release; no dead time; ceremony earned | Constant intensity, or endless lulls | Sketch an intensity curve for a 20-minute session |
| 17 | Coherent fiction | Interface, tone, metaphor, and mechanics agree | Slapstick effects in a serious loss | Does the sound match the moment? |
| 18 | Immersion without obstruction | World lives on the edges; the action stays clear | Full-screen effects during decisions | Play with juice off and on |
| 19 | Accessibility by design | Input, visual, auditory, cognitive, motor paths | Color-only, sound-only, mouse-only | Run the accessibility pass in §8 |
| 20 | Respect the player | No dark patterns, no forced grind, no manipulative FOMO | Engagement metrics over player good | Ask "would I be happy if my student saw this?" |

### 4.3 FarmBench-specific heuristics

| # | Heuristic | What it means | Failure smell | Solo check |
|---|---|---|---|---|
| 21 | Honest numbers | Every figure is real, labeled, and unit-bearing; estimates are marked | Count-ups that hide the real value | Compare the animation's end to the API value |
| 22 | Causal clarity | The player can trace an outcome to a decision | "Why did my yield drop?" with no answer | Open the journal after every loss |
| 23 | Mode clarity | The player always knows which mode, autonomy, and evidence class they are in | Confusing Guided Farm with Manual or AI | Check the badge from every screen |
| 24 | Benchmark integrity | Game UX never alters evidence, scoring, or the AI board | Juice in a ledger, a misleading "ranked" feel | Toggle presentation and compare state hashes |
| 25 | Calm at decision points | High-load surfaces are visually quiet | Animation behind a form | Fill a form with juice at level 3 |
| 26 | Progressive depth | Expert tools exist but are disclosed | 500 tools at once | Count the visible controls on first load |
| 27 | Recoverable failure | A rejected action keeps the player's work and explains the next step | Lost form input, raw code | Submit invalid data on purpose |
| 28 | The farm is a place | Space, adjacency, season, ownership are visible | Treemap in a card with no world | Describe the farm to someone from the screen |

---

## 5. Information architecture and interface

### 5.1 The four interface places

Interface can be classified by its relationship to the game world:

| Type | Definition | FarmBench examples |
|---|---|---|
| **Non-diegetic** | Outside the world; only the player sees it | Header cash/NAV, menus, journal, forms, tool browser, settings |
| **Diegetic** | Inside the world; characters could see or hear it | The farm map, animal portraits, buildings, weather, a farmer's journal, a market desk |
| **Spatial** | In the game space but not of the world | Highlights over fields, floating labels, work-order markers, adjacency outlines |
| **Meta** | Communicated through the screen itself | Weather/season tint, edge vignette on a margin call, cash delta flash, screen effects |

Most games mix all four. Fully diegetic is hard and can hurt playability, so compromise is normal. The design question is *which type for which information*:

- Farm identity, space, and entities: diegetic and spatial.
- Global state and controls: non-diegetic.
- Atmosphere and urgent danger: meta, sparingly.
- Evidence and reports: non-diegetic, plain, and quiet.

FarmBench is currently overwhelmingly non-diegetic. That is appropriate for a dashboard, but a Game-of-the-Year farming game should push identity and space into the diegetic/spatial column. Plan that from the start; retrofitting a world is expensive.

### 5.2 HUD, menus, prompts, feedback

- **HUD:** the information that sits on screen while playing. Keep it at the edges, keep the center clear, prioritize by importance and frequency of change. Critical and volatile information is always visible; rare information is in menus. The HUD should be glanceable: readable in peripheral vision, with redundant encodings (icon + number + color + position).
- **Menus:** shallow, clearly labeled, keyboard-operable, with back/escape everywhere, focus management, and state preservation. Search and a command palette beat deep trees.
- **Prompts:** short, contextual hints about what a player can do or press. They save memorization. They should be specific ("Press E to open the chest", not "Interact"), timely, dismissible, and platform-matched. Over-prompting is its own failure.
- **Feedback:** the game's response to the player. It should be clear, timely, relevant, and redundant across channels. Positive feedback confirms and encourages; negative feedback informs consequences and suggests adjustment. Every input needs an acknowledgment within a fraction of a second, even if the full result takes longer.

### 5.3 Progressive disclosure

The single most important IA technique for FarmBench.

- Show the minimum needed for the current action.
- Reveal the next layer when the player has context to understand it.
- Treat disclosure as pacing and reward: complexity revealed in the right order feels like the game opening up; the same complexity dumped at once feels like homework.
- Layer by layer: summary → detail drawer → advanced tab → raw tool / JSON.
- In a benchmark: keep the player path simple and the expert path complete; never hide a consequence.

A practical test: for any screen, list everything visible. For each item, ask "is this needed *now*?" If not, can it move one layer down without becoming unfindable?

### 5.4 Navigation and wayfinding

- The player should always know: where am I, how did I get here, how do I get back, what can I do here?
- Use a stable global shell (Farm, Manual, AI, Runs, Compare, Settings) and local context (field, herd, lot).
- Prefer hub-and-spoke for deep entities: farm map → field → field detail → action → back to field.
- Preserve state on navigation: filters, scroll, selection, staged batch.
- Provide a command palette for experts and a search for the tool catalog.
- Deep links should work; the URL is part of the UX.

### 5.5 Data density and readability

FarmBench is a data-heavy game. Density is a feature if it is organized.

- Right-align numbers, use tabular figures, consistent decimals and units.
- Label every unit (bu/ac, lb/ac, °C, mm, $/bu, $/head).
- Use progressive detail: headline number → breakdown → raw record.
- Prefer a small table with clear headers to a grid of mystery cards.
- Use sparklines and bands for trends; label estimates as estimates.
- No chartjunk; no 3D pies; no truncated axes without a warning.
- Test at the smallest target text size and at TV distance if console is ever a target.
- Color is a supplement, never the only encoding.

### 5.6 Forms and input

Forms are where the benchmark's depth becomes friction. This is the highest-risk surface in FarmBench.

- Ask only what the action needs; derive what the context already knows (field, crop, machine, operator).
- Use entity pickers with search and metadata, not free-text ids.
- Group by meaning, not by schema order. Required and common fields first; advanced fields collapsed.
- Show units and expected ranges inline.
- Validate on blur and on submit, not on every keystroke; preserve input on error.
- Errors: what went wrong, where, why, and what to do next, in plain language.
- Preview before commit (dry run where available), with cost and consequence.
- Provide sensible defaults and "recent values", but do not silently apply them.
- Make destructive or expensive actions require an explicit confirmation, not a reflex click.
- Keyboard and screen reader path for every control.

### 5.7 Empty, loading, and error states

Every screen has at least four states: empty, loading, partial, error, plus success with data. Most are neglected.

- **Empty:** explain why it is empty and what the next action is. Make it a teaching moment ("No corn on the farm yet → plant a field").
- **Loading:** skeletons that preserve layout, or keep the old data with a pending badge. Avoid spinners that replace content.
- **Partial:** show what you have and mark what is missing.
- **Error:** plain message, request id if relevant, retry, and the last known data if safe. Never a blank screen.
- **Success:** confirm what changed and where to go next.

### 5.8 Settings and persistence

- Settings are UX: defaults matter more than options.
- Readable text size, reduced motion, sound volume and mute, colorblind assumptions, units, density, theme, seed visibility.
- Persist preferences across sessions.
- Searchable settings if there are many.
- No settings hidden behind a developer toggle unless they are developer settings.
- Do not reset settings on update; version the preference keys.

---

## 6. The player journey

### 6.1 The first five minutes

The first session decides whether there is a second. The goal is not to show everything; it is to produce **one meaningful first success**.

- Define the first success explicitly: the one thing a new player can do in session one that makes them feel competent and want another session.
- Teach one mechanic through doing, in a safe context.
- Defer everything that is not that.
- End with a clear "what next", not a wall of unlock notifications.
- Measure it: time to first success, hesitation points, "what am I supposed to do?" moments.

For FarmBench, a plausible first success is: select a field, plant a crop you understand, see the field change, advance a phase, see one consequence explained. Not: configure a session, read a guide, open five tabs.

### 6.2 Early game: learnability

- Introduce one lever at a time.
- Safe practice: practice mode, low stakes, undo where possible.
- Show the causal chain: action → immediate feedback → short-term result → long-term consequence.
- Use the journal as the memory and the tutor.
- Celebrate firsts, not every click.

### 6.3 Mid game: mastery

- Layer systems: rotation, nitrogen, storage, markets, labor, finance.
- Encourage optimization and specialization.
- Provide goals of different lengths (today, this week, this season, this year).
- Increase the meaningfulness of choices; make tradeoffs real.
- Keep the interface calm as complexity grows: progressive disclosure earns its keep here.

### 6.4 Long tail

- Seasons, challenges, collections, certification, reputation, heritage.
- Variance: weather, markets, events.
- Personal expression: farm name, layout, choices, history.
- If the game is a benchmark too, the long tail includes comparing runs and models, but that lives on the evidence side, not in the farming fantasy.

### 6.5 Returning

- Resume should restore state, context, and the round budget.
- Show a recap: where you were, what changed, what is pending.
- Inbox and journal should be up to date and unread-marked.
- The pending turn that was lost on restart must be clearly explained.
- The first screen after resume should be the farm, not a settings page.

### 6.6 Season end

- A recap that is a story, not just a score: key moments, best and worst decisions, the shape of the year.
- Numbers, honestly.
- A clear next step: new season, new seed, new goal, or exit.
- The ending is memorable; use the peak-end rule deliberately.

---

## 7. Communicating with the player

This section is the UX-level view; the presentation details are in [`theories/juice-theory.md`](juice-theory.md).

- **Signals** tell the player what is happening around them: icons, colors, animations, text warnings, sound cues, objectives. They build understanding of mechanics, navigation, and goals.
- **Feedback** is the game's response to the player's action, including its outcome. It can be positive (reinforce) or negative (consequences). It should be clear, timely, and relevant.
- **System status** is part of feedback: saved, loading, submitted, pending, failed, queued, complete.
- **Trust** is the long-run product of honest feedback. In FarmBench, the autonomy label, the mode badge, the units, the estimate markers, and the error language are all trust artifacts.
- **Microcopy is UX.** "The field is too wet to carry a machine; the next dry window is in 2 days" is a different product from "ERROR: E_TRAFFICABILITY".

A useful exercise: for every result the system can produce, write the one-sentence human version. If you cannot, the system does not understand its own outcome yet.

---

## 8. Accessibility as UX

Accessibility is not a checklist at the end; it is a design constraint that improves the product for everyone. Categories to design for: visual, auditory, motor, cognitive, speech, and photosensitivity.

Baseline commitments:

- **Input:** every interface works with the same input method as gameplay; remap controls; keyboard path everywhere; no mouse-only action; alternatives to holds and rapid presses.
- **Vision:** readable default text size; user-adjustable size; high contrast; never color-only; colorblind-safe palettes; scalable UI; screen-reader labels and semantics.
- **Hearing:** never sound-only; subtitles for important speech, with separate volumes for music, effects, and speech; visual cues for critical sounds.
- **Motor:** large, well-spaced targets; no precision requirements for essential actions; pause anywhere; adjustable sensitivity; one-handed modes where feasible.
- **Cognition:** plain language; consistent icons and verbs; clear goals; tutorials that respect the player; no time pressure on reading; memory aids.
- **Photosensitivity:** no flashing above 3 Hz; no strobing; motion reduction.
- **Difficulty:** options that separate challenge from ability; assist modes; saved settings.
- **Comfort:** reduced motion, FOV/zoom options, camera shake off, subtitles, volume.

FarmBench specifics: the dashboard is desktop-browser first, keyboard-first, with `prefers-reduced-motion` support already seeded in `global.css`. The plays should preserve focus management, semantic HTML, ARIA live regions for results, and a no-sound/no-motion information path. The AI cockpit needs accessible logs and status. The evidence tables need captions and headers.

Accessible design is not diluted design. It extends the experience to players who would otherwise never get it, and it usually makes the game more thoughtful for everyone.

---

## 9. Platforms and input

The platform changes what "good" feels like.

| Platform | Strengths | Constraints | UX implications |
|---|---|---|---|
| **PC / desktop browser** | Precision, text, density, keyboard, large screen | Distance to screen, mouse reliance, browser chrome | Keyboard-first, command palette, dense tables, hover plus focus, responsive widths |
| **Console** | Controller ergonomics, TV, couch | Focus navigation, distance readability, no cursor | Bigger text, focus-driven menus, button prompts matched to the controller, fewer simultaneous panels |
| **Mobile** | Reach, touch, short sessions | Small screen, no hover, fat fingers, interruptions | Large targets, tap equivalents, short sessions, portrait/landscape decisions, no hover-only affordances |
| **XR** | Immersion, spatiality | Comfort, latency, text legibility, input | World-space UI, comfort options, short interactions, motion sickness care |

FarmBench's stated target is a desktop browser on the operator's machine. That justifies keyboard-first and dense data now. If controller or mobile ever arrive, the decisions to revisit are focus navigation, prompt matching, touch targets, and session length. Design the information architecture so the HUD can scale down without losing meaning. A solo AI developer can design ahead for console, mobile, and XR but cannot validate them without the hardware; treat them as future constraints, not current deliverables.

---

## 10. FarmBench surfaces and mode policy

The dashboard is not one UX. It is a family of UXs with different success criteria.

| Surface | Primary UX job | Pyramid focus | Main risks | Success signals |
|---|---|---|---|---|
| **Launch / mode chooser** | Orient and invite | Usable → Convenient | Mode confusion, wrong first choice | Player picks the intended mode without help |
| **Guided Farm** | Teach, delight, and sustain a season | Usable → Convenient → Pleasurable → Meaningful | Jargon, catalog overwhelm, unclear cause/effect, thin feedback | First success in session one; tool discovery; return play; can explain outcomes |
| **Manual** | Execute and inspect efficiently | Functional → Reliable → Usable → Convenient | Form fatigue, recall burden, poor recovery | Time per task down; errors recovered; no dead ends |
| **AI cockpit** | Observe, trust, and control | Functional → Reliable → Usable | Anthropomorphism, opaque failures, noisy logs | Operator can state status, spot failure, cancel |
| **Evidence (replay, timeline, report, transcript)** | Answer questions precisely | Functional → Reliable | Confusing diffs, missing context, slow navigation | A question answered in a few clicks |
| **Compare** | See two runs fairly | Functional → Reliable → Usable | Implied equivalence, mixed labels | Clear autonomy labels; no combined rank |
| **Settings** | Control and persist | Reliable → Usable | Hidden options, reset on update | Preferences found and kept |

Two principles for this table:

- **Do not average the modes.** A delightful cockpit is a failure; a boring Guided Farm is a failure. Use the table to keep the standards separate.
- **Shared components, separate policies.** The same Button, Card, and Dialog can serve all modes, but motion, density, tone, and copy should change by surface. The juice document gives the intensity policy; this table gives the UX goal.

FarmBench's dual identity is the source of most of the policy: the same session is a game for a student and an evidence artifact for an operator. The interface should make that duality legible, not blur it.

---

## 11. The solo developer's UX process

### 11.1 Constraints

A solo developer has no UX team, no research budget, and no playtest pipeline. That is a real limit and should be named. It also brings advantages: full context, fast iteration, no communication overhead, the freedom to instrument everything, and the ability to hold the whole product in one head.

The main enemy is **bias**, not ignorance. You know how everything works, so you cannot see it as a newcomer would. The process below is mostly a set of bias-countermeasures.

### 11.2 The loop

```text
Frame  →  Sketch  →  Build small  →  Evaluate  →  Decide  →  Document
  ↑                                                              │
  └──────────────────────── next iteration ──────────────────────┘
```

- **Frame:** what player problem, for whom, with what evidence? One sentence.
- **Sketch:** two or three options, on paper or in a quick layout. Choose by the question, not by taste.
- **Build small:** the smallest version that can be evaluated. A static mock with real copy is often enough.
- **Evaluate:** heuristics, cognitive walkthrough, cold-start self-test, accessibility checks, telemetry, AI critique. See [§12](#12-measurement-without-playtesters).
- **Decide:** keep, kill, or iterate. Write the reason.
- **Document:** one paragraph in the decision log, with the evidence and a review date.

### 11.3 Evaluation without testers

Substitute rigor for people:

1. **Heuristic review** against [§4](#4-heuristics) and [Appendix B](#appendix-b-heuristic-checklist).
2. **Cognitive walkthrough** of the core tasks ([§12.4](#124-cognitive-walkthrough)).
3. **Cold-start self-test:** wait at least a day, then use the product as if new, recorded and narrated ([Appendix D](#appendix-d-solo-session-protocol)).
4. **Error injection:** do the wrong thing deliberately and see if recovery is humane.
5. **Accessibility audit:** keyboard only, grayscale, sound off, reduced motion, text zoom, screen reader spot-check.
6. **Instrumentation:** log the events you cannot observe in yourself ([Appendix E](#appendix-e-telemetry-event-dictionary)).
7. **AI critique:** ask a model to review against the heuristics, generate edge cases, or simulate a confused novice. Use it to generate hypotheses, never as evidence about players.
8. **Comparative reading:** study how the genre handles the same problem (principles, not case studies).
9. **The teach-back:** explain the screen to an imaginary student without using internal terms. Where you reach for jargon, the UI will too.
10. **Time and distance:** the cheapest fresh-eyes technique is waiting.

### 11.4 Instrumentation

Instrument from the first playable build. Log events, not personal data:

- Actions: opened, staged, submitted, rejected, succeeded.
- Surfaces: screen, tool, entity, mode.
- Timing: time to first action, time per form, time per phase.
- Errors: code, field, retry count.
- Navigation: backtracks, dead ends, abandoned flows.
- Preferences: settings changes, especially sound/motion/intensity off.
- Session shape: start, resume, pause, stop, completion.

The dashboard already has SSE and session state; the instrumentation should reuse that pipeline rather than inventing a parallel one.

### 11.5 Cadence and timeboxing

A sustainable rhythm beats a heroic audit:

- **Weekly (30-60 min):** heuristic triage of whatever changed.
- **Per feature (1-2 h):** walkthrough + cold-start test.
- **Monthly (half day):** full journey review, accessibility sweep, decision-log review.
- **Per release:** parity check, performance check, and a prompt/report spot check if the UX prompts changed.

### 11.6 The decision log

Keep a file of decisions:

```markdown
## 2026-12-09 - Field card shows moisture chip
- Problem: players cannot tell if the field is workable.
- Evidence: heuristic #1 (status), cold-start test hesitation, no telemetry yet.
- Options: chip in the card / badge on the map / both.
- Decision: chip in the card, badge only when critical.
- Confidence: medium.
- Revisit: after 2 weeks of use or when telemetry exists.
```

The log is how a solo developer accumulates memory and avoids oscillating between preferences.

### 11.7 The solo AI developer's capability boundary

This document is written for a solo developer who is an AI coding agent. The filter below separates what I can own alone from what I can only contribute to, so the theory never implies a capability the executor does not have.

| Work | Level | What it means |
|---|---|---|
| UX framing, information architecture, flow design, specifications | **Achieve alone** | I can ask the questions, compare options, and write the spec. |
| Frontend implementation | **Achieve alone** | Screens, forms, states, keyboard paths, reduced motion, focus, copy, components. |
| Analytical review | **Achieve alone** | Heuristic passes, cognitive walkthroughs, error injection, teach-back, copy and content audits, consistency checks. |
| Automated verification | **Achieve alone** | Types, tests, lint, parity checks, bundle size, performance profiles, event-schema checks. |
| Instrumentation and data analysis | **Achieve alone** | Define and implement events; analyze data when it exists. |
| Accessibility | **Contribute substantively** | Keyboard operation, semantics, ARIA, contrast math, text scaling, sound-off and motion-off paths, standards audits. Lived experience and assistive-tech validation still need people. |
| Taste and art direction | **Contribute substantively** | Tone, palette tokens, type scale, motion language, icon rules, and critique for coherence. I cannot see the rendered result or hear the audio, so the final sensory judgment is human. |
| Ethics | **Contribute substantively** | Dark-pattern analysis, variable-reward and urgency audits, benchmark honesty, student-welfare checks, written guardrails. Accountability remains human. |
| Player-research design | **Contribute substantively** | Study design, metrics, instrumentation, analysis plans. I cannot produce the evidence without players. |
| Seeing, hearing, feeling the running game | **Cannot achieve alone** | Needs eyes, ears, hands, and devices. |
| Hardware and platform validation | **Cannot achieve alone** | Console, mobile, XR, controllers, haptics, assistive technology. |

The filter: everything stays in the document except direct sensory validation, real-player evidence, and hardware/platform testing. Those are recorded as constraints to design around, not as deliverables. Accessibility, taste, and ethics are explicitly kept: the claim is not that I can finally validate them, but that I can do the engineering, the analysis, and the critique, which is most of the work.

---

## 12. Measurement without playtesters

### 12.1 What you can measure

- Task completion, time, and errors in your own scripted sessions.
- First-click and first-action locations.
- Where you hesitate, backtrack, or give up.
- Number of clicks to answer a specific question.
- Form abandonment and validation failures.
- Accessibility pass/fail per check.
- Performance: latency, jank, bundle size, memory.
- Content coverage: every error has a next step; every empty state has an action; every number has a unit.
- Telemetry from your own use and, later, from any real users of the dashboard.
- Counts of heuristic violations by severity.

### 12.2 What solo validation cannot establish

The filter from [§11.7](#117-the-solo-ai-developers-capability-boundary) applies here. The genuinely unestablishable things are the ones that need human players or human senses: whether real players enjoy, learn, or return, and how the game looks, sounds, and feels in their hands. Everything else has a proxy, an audit, or a contribution:

- **Novice first impression:** cold start, teach-back, and conservative language.
- **Confusion:** error injection, walkthroughs, recorded hesitation.
- **Accessibility:** standards, semantics, keyboard and assistive-tech spot checks.
- **Cultural reading:** plain language, conservative metaphors, localizable copy.
- **Retention:** instrumentation and a design that earns the return, even though the number itself needs users.

The honest framing: solo evaluation is good at finding *defects*, bad at proving *delight*. Optimize for not being wrong in obvious ways, and leave the delight claim open until there is real evidence.

### 12.3 Heuristic review protocol

1. Open the surface at a realistic state (not the demo state).
2. Walk it slowly, screen by screen.
3. For each heuristic in [§4](#4-heuristics), note violations with: location, what happened, severity 0-4, and a one-line fix.
4. Classify each: usability, learnability, accessibility, emotional, trust.
5. Sort by severity × frequency.
6. Fix the top three; ignore the rest for now.
7. Re-run after the fix.

Severity scale:

- 0: cosmetic.
- 1: minor friction.
- 2: causes hesitation or a wrong click.
- 3: causes failure or abandonment.
- 4: blocks a core task or misleads about state.

### 12.4 Cognitive walkthrough

For a chosen task (e.g., "plant corn on an empty field"), step through each action and ask the four classic questions:

1. **Will the player try to achieve the right effect?** Is the goal clear and desirable?
2. **Will they notice the action is available?** Is the control visible, findable, and enabled?
3. **Will they associate the action with the effect they want?** Is the label, icon, and location understandable?
4. **Will they see progress and recover if it goes wrong?** Is there feedback, and a way back?

Record the answer per step, per question, as pass / fail / unsure, with the reason. The failures are your work list.

### 12.5 Self-test scripts

A small battery of repeatable checks. Each takes minutes and catches a class of defect:

| Test | Procedure | Catches |
|---|---|---|
| Cold start | Wait 24h, then do a core task without notes | Knowledge curse, hidden state |
| Teach-back | Explain the screen aloud to an imaginary student | Jargon, unclear hierarchy |
| Five-second | Look at a screenshot for 5s, then list what you saw | Hierarchy, density |
| Squint | Blur the screen; does the structure survive? | Weak grouping, low contrast |
| Grayscale | Remove color; is anything lost? | Color-only encoding |
| Keyboard-only | Unplug the mouse (or ignore it) | Focus order, missing handlers |
| Sound-off | Mute everything | Sound-only meaning |
| Reduced motion | Enable the OS setting | Motion-only meaning |
| Text zoom | 200%; smallest supported size | Truncation, overlap |
| Error injection | Submit invalid, sell the wrong thing in a sandbox, cancel mid-flow | Recovery quality |
| Interruption | Leave mid-task, come back later | State preservation |
| Data extremes | Empty, huge numbers, long names, 100 fields, missing values | Robustness |
| Mode switch | Move between Guided Farm, Manual, AI | Mode confusion |
| Parity | Toggle presentation; compare state and score | Benchmark contamination |

### 12.6 Telemetry dictionary

Short version; the full list is in [Appendix E](#appendix-e-telemetry-event-dictionary).

```text
session_started        { mode, autonomy, practice, seedVisible }
screen_viewed          { screen, entityKind, entityId? }
action_opened          { tool, domain, source: catalog|search|toolIndex|palette }
action_staged          { tool, planSize }
preview_shown          { tool, ok, changedSections }
action_submitted       { tool, batchSize, roundBefore, roundAfter }
action_result          { tool, ok, code?, durationMs }
form_rejected          { tool, field?, code, retryCount }
phase_advanced         { from, to, day, roundsLeft }
journal_opened         { tab, entryId? }
alert_opened           { alertId, category }
tool_search            { queryLength, resultCount }
settings_changed       { key, from, to }
session_resumed        { atPhase, pendingTurnLost }
season_completed       { score, nav }
```

Rules: no seed, no provider key, no free-text personal data, bounded enums, and local-only by default.

### 12.7 A/B testing with one user

You can still distinguish "A or B" without statistics, if you are disciplined:

- Pre-register the prediction ("B should reduce time-to-plant").
- Use a feature flag, not a branch rewrite.
- Alternate order across sessions (A/B, then B/A) to control learning and fatigue.
- Measure one primary thing (time, errors, clicks, hesitation).
- Record the qualitative reason, not just the number.
- With N=1, treat results as *signal*, not proof. Repeat across several sessions before believing it.

Do not compute p-values on a sample of one. Do not trust a single dramatic session.

### 12.8 The limits of solo validation

A solo developer cannot establish that a game is fun, that students will understand it, or that it will retain players. What can be established is that it is internally coherent, accessible, free of obvious usability defects, honest about its numbers, and instrumented for the day real evidence exists.

That is a respectable bar. Most shipped interfaces do not meet it.

---

## 13. Enhancing the UX prompt library

The prompt library in `gameplay_ux_prompts/` is the specification for the UX reports. Better questions produce better reports, so the leverage is in the template.

### 13.1 Proposed template additions

Current sections: player fantasy, goals, where it appears, core loop, actions and controls, screens and panels, feedback and consequences, progression and unlocks, failure and recovery, workers and automation, accessibility and comfort, acceptance criteria, core dependencies.

Proposed additions (keep the existing ones):

1. **Player mental model and prerequisites.** What does the player already know? What must they believe before this screen makes sense? What real-world farming knowledge is assumed, and what game-specific knowledge? What is the likely misconception?
2. **First success.** The one thing the player should accomplish here that makes them feel competent. Time to it. What is deliberately withheld.
3. **Learnability ladder.** What is taught in what order, by doing, at what moment. What is safe to try. What is explained only on request.
4. **Information hierarchy and withholding.** Primary, secondary, advanced, hidden. What must be visible at a glance, what lives one layer down, what should never be shown. Why.
5. **Usability risks.** The top three ways this will be misused or misunderstood, with the specific player type (novice, expert, tired, distracted, low-vision, keyboard-only).
6. **Emotional experience.** The target feeling at each beat, the pacing curve, and the feeling to remove. What is the peak, and what is the ending.
7. **Trust and honesty.** What numbers are estimates, what is settled, what labels are required, what could mislead, how the mode/autonomy is shown.
8. **Solo validation plan.** How we will check this without playtesters: heuristics to watch, a walkthrough task, a self-test script, telemetry events, accessibility checks. What evidence would change the design.
9. **Open questions.** What we do not know yet, and what would answer it.

In the corresponding report template, mirror them: "Player mental model", "Learnability path", "Usability risks", "Emotional experience", "Trust review", "Solo validation plan", "Open questions".

### 13.2 Question bank

A few high-yield questions per section, to be pasted into prompts:

- **Mental model:** "What must a first-year student already understand for this screen to work? What will they incorrectly assume? What real-world farming intuition helps, and where does the simulation contradict it?"
- **First success:** "What is the single satisfying thing a player can do here in their first session? How quickly? What are we deliberately not showing yet?"
- **Learnability:** "What is the order in which this must be taught? Which lesson is learned by doing, which by reading, which only on demand? Where can the player safely fail?"
- **Hierarchy:** "What is the one number or state that must be visible at all times? What can move one layer down? What should never be shown in this context?"
- **Usability:** "List the three most likely user errors, and for each: can it be prevented, and if not, can it be recovered?"
- **Emotion:** "What should the player feel before, during, and after this action? What is the peak and the ending? What feeling are we trying to remove?"
- **Trust:** "Which values are estimates, which are settled, and which labels are required? Could any element imply a certainty or a ranking that does not exist?"
- **Solo validation:** "Design a 15-minute self-test that would expose the biggest risk. What would a heuristic reviewer check? Which telemetry events would reveal confusion?"
- **Accessibility:** "Can every action be done keyboard-only? With sound off? With motion reduced? With color removed? At 200% text size?"

### 13.3 A rubric for evaluating prompt responses

Score each report 0-2 on ten criteria (max 20):

| # | Criterion | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | Player goal clarity | No stated goal | Goal implied | One clear goal, in player language |
| 2 | First action | Not identified | Mentioned | Specific first action and first success |
| 3 | Learnability | Ignored | Mentions tutorial | Ordered teaching path with safe practice |
| 4 | Information hierarchy | Everything equal | Some grouping | Explicit primary/secondary/advanced/hidden |
| 5 | Feedback and status | Absent | Generic | Every state named, before and after commitment |
| 6 | Error prevention and recovery | Absent | Generic | Specific errors, prevention, plain recovery |
| 7 | Accessibility | Bolted on | Checklist | Concrete paths for input, vision, hearing, motion, cognition |
| 8 | Emotional fit | Ignored | Vague | Named feelings per beat, with pacing |
| 9 | Honesty and trust | Ignored | Mentions labels | Estimates vs settled, mode/autonomy, no false precision |
| 10 | Testability | No checks | Acceptance criteria | Heuristics, walkthrough, self-test, telemetry, open questions |

Use the rubric for triage, not for vanity. A 2 on criterion 1 and 0 on seven others is not a good report.

### 13.4 Mapping theory to prompt sections

| Theory | Where it shows up in a prompt | What it should change |
|---|---|---|
| UX pyramid | Goals, acceptance | The report states which pyramid layer the feature targets |
| Learnability → usability → emotion | Core loop, progression | The report diagnoses the lowest broken layer |
| Mental model | Player fantasy, goals | Prerequisites and misconceptions are explicit |
| Cognitive load | Screens, actions | Progressive disclosure and field ordering |
| Flow | Progression, pacing | Difficulty and stakes curve per session |
| SDT | Progression, workers, animals | Competence, autonomy, relatedness are named |
| Accessibility | Accessibility section | Concrete checks, not a generic paragraph |
| Game UX vs product UX | Player fantasy, modes | The intended friction is separated from accidental friction |
| Solo validation | Acceptance criteria | The report proposes evidence, not just checkboxes |

---

## 14. Anti-patterns and ethical guardrails

**Learning and clarity**

- Feature-tour onboarding.
- Walls of tutorial text.
- Explaining a mechanic before the player has a reason to care.
- Hiding essential state in a menu.
- Requiring memory instead of showing context.
- Inconsistent icons, verbs, or units.
- Ambiguous numbers, unlabeled estimates, fake precision.

**Interaction**

- Trapping dialogs, no escape, no undo.
- Confirmation fatigue, or no confirmation on destructive acts.
- Tiny targets, mouse-only actions, hover-only affordances.
- Forms that lose input on error.
- Spinners replacing content.
- Forced animations before every action.

**Emotion and pacing**

- Constant maximum intensity.
- Celebrating trivia.
- Punishing failure with shame.
- Unskippable cinematics at the wrong moment.
- Bait-and-switch narrative or mechanics.
- Grind that exists to inflate time.

**Engagement ethics**

- Variable-reward schedules engineered for compulsion.
- FOMO timers on non-essential content.
- Fake scarcity, fake social proof, dark-pattern defaults.
- Monetization that trades player good for retention.
- "Engagement" metrics that go up while the experience goes down.
- Manipulating students, who are a captive audience.

**FarmBench-specific**

- Confusing the game surface with the benchmark cockpit.
- Juice or charm over evidence tables.
- Anthropomorphizing the model.
- Letting a human-run label imply AI-board eligibility.
- Hiding the seed, provider, or autonomy state in a place where it matters.
- Designing for the developer's taste instead of the student's mental model.
- Scope creep from "dashboard" to "farming simulator" without a decision.

**The ethical test:** would you be comfortable explaining this design choice to the student who plays it, the researcher who reads it, and the person who cannot use it?

---

## 15. Roadmap

Solo-sized phases. Each has an exit criterion, not a date.

| Phase | Work | Exit criterion |
|---|---|---|
| 0. Baseline | Decision log, heuristic pass of the current dashboard, accessibility inventory, telemetry wishlist | A ranked list of UX defects with severity, and a short list of what to measure |
| 1. First success | Guided Farm first session: one task, one clear result, defer everything else | A cold-start session reaches a meaningful success without docs |
| 2. States | Empty, loading, partial, error, resume, and pending-turn states everywhere | No blank screens; every error has a next action |
| 3. Hierarchy | Progressive disclosure on field, herd, market, and tool surfaces | The first screen of each surface is calm and the depth is one layer down |
| 4. Forms | Field ordering, defaults, pickers, validation, previews, preserved input | A complete core task with no raw tool names and no lost work |
| 5. Accessibility | Keyboard, grayscale, sound-off, reduced motion, text zoom, screen reader spot check | The accessibility checklist passes at the basic level |
| 6. Instrumentation | Event dictionary, local logging, funnel counters | The main flows are measured, not guessed |
| 7. Self-test cycle | Cold starts, error injection, teach-back, fix the top defects | The top three severity-3 defects are gone |
| 8. Prompt library | Apply [§13](#13-enhancing-the-ux-prompt-library), regenerate a sample of reports, compare | The new reports surface learnability and validation gaps the old ones missed |
| 9. Review | Re-run the pyramid and funnel diagnostics, update this document | The next round is chosen from evidence, not whim |

Sequencing note: phases 1-4 are the core loop; 5-6 can run in parallel with them; 8 depends on 3-4 being stable enough to judge.

---

## 16. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Solo bias hides novice confusion | High | High | Cold starts, teach-back, AI critique, conservative language |
| No real player evidence | High | High | Heuristics + telemetry + documented uncertainty; revisit when possible |
| Time starvation | High | Medium | Timeboxed weekly cadence; top-three rule |
| Scope creep into a 3D farm sim | Medium | High | Product-scope non-goals; theories, not commits |
| Accessibility as afterthought | Medium | High | Checklist in definition of done; keyboard path from day one |
| Over-instrumentation | Medium | Low | Event dictionary with a cap; log decisions, not keystrokes |
| Benchmark contamination | Low | Critical | Presentation-only rule; parity tests; mode policies |
| Prompt-library drift | Medium | Medium | Template versioning; rubric; periodic re-read |
| Dark-pattern drift | Low | High | Ethical test in §14; no variable rewards |
| Analysis paralysis | Medium | Medium | Decide with the best available evidence, log confidence, revisit |

---

## 17. Open questions

1. **Who exactly is the student player?** Age, farming knowledge, gaming experience, device, session length, classroom context. The answer changes everything from vocabulary to difficulty.
2. **What is the first success?** It should be one sentence, and every onboarding decision should serve it.
3. **How long is a meaningful session?** One phase, one day, one week, one season? The loop's pacing depends on it.
4. **Is the game cozy, serious, or both?** The tone decides the interface's voice, the palette, and the tolerance for whimsy.
5. **How much real-world knowledge can we assume?** If none, the game must teach soil, seasons, and money. If some, it can move faster.
6. **What does "meaningful" mean here?** Stewardship? Mastery? Connection to food? Legacy? The top of the pyramid needs a definition.
7. **How do we balance GOTY ambition with benchmark honesty?** The policy in §10 is a start; the boundary will need revisiting.
8. **What telemetry is acceptable for students?** Local-first, minimal, bounded, documented.
9. **Do we ever want controller or touch?** If yes, what changes now?
10. **How do we know when the UX is "good enough" to stop?** The exit criteria in §15 are the current answer.

---

## Appendices

### Appendix A: Glossary

| Term | Meaning |
|---|---|
| UX | User experience: the whole experience of using a product, including comprehension, emotion, and accessibility |
| UI | User interface: the visual and interactive surface (menus, HUD, forms, icons, prompts) |
| Usability | The ability to use something effectively, efficiently, and without error |
| Engageability | Motivation, emotion, and flow: what keeps players in the experience |
| HUD | Heads-up display: on-screen information while playing |
| Diegetic | Interface that exists inside the game world |
| Non-diegetic | Interface outside the world, visible only to the player |
| Spatial | Interface in game space but not part of the world (icons, outlines) |
| Meta | Interface that communicates through the screen itself (tints, flashes) |
| Affordance | A property that suggests how something can be used |
| Signifier | A cue indicating where and how to act |
| Mental model | The player's internal theory of how the game works |
| Cognitive load | The mental effort required to process information and act |
| Progressive disclosure | Revealing complexity in layers as the player is ready |
| Flow | Absorption when challenge matches skill |
| First success | The first meaningful accomplishment in a new player's session |
| Heuristic | A rule of thumb used for critique |
| Cognitive walkthrough | A task-based expert review asking four questions per step |
| Telemetry | Instrumented event data about usage |
| Parity | The property that presentation changes never alter state, scoring, or evidence |
| The convenient chasm | The gap between "convenient" task quality and "pleasurable" experience quality |

### Appendix B: Heuristic checklist

Use per surface. Mark pass / fail / N/A.

- [ ] System status is always visible (saved, loading, pending, resolved).
- [ ] Language matches the farm world; jargon is defined on first use.
- [ ] Every action can be cancelled, undone, or backed out of (or is clearly irreversible).
- [ ] Verbs, icons, and units are consistent.
- [ ] Impossible or dangerous actions are prevented, disabled with a reason, or confirmed.
- [ ] The player can act from recognition, not memory.
- [ ] Keyboard, palette, batch, and expert paths exist.
- [ ] Only what matters now is visible; the rest is one layer down.
- [ ] Errors name the cause and the next valid action; input is preserved.
- [ ] Contextual help is available from the screen.
- [ ] The first session teaches by doing, one thing at a time.
- [ ] Difficulty is fair and failure is explainable.
- [ ] Feedback is immediate, proportional, and redundant.
- [ ] Choices have consequences; no fake choices.
- [ ] Pacing has contrast; intensity is not constant.
- [ ] Tone and effects fit the fiction.
- [ ] Core action is unobstructed by effects.
- [ ] Every path works keyboard-only, sound-off, reduced-motion, grayscale.
- [ ] No dark patterns, forced grind, or manipulative urgency.
- [ ] Numbers are real, labeled, and unit-bearing; estimates are marked.
- [ ] Outcomes trace to decisions in the journal.
- [ ] Mode, autonomy, and evidence class are always legible.
- [ ] Presentation never alters evidence or scoring.
- [ ] Decision surfaces are calm.
- [ ] Depth is available but disclosed.
- [ ] Failures are recoverable.
- [ ] The farm reads as a place, not just a table.

### Appendix C: Cognitive walkthrough worksheet

```markdown
Task:
Player profile:
Starting state:

| Step | Action | 1. Right effect? | 2. Action visible? | 3. Action ↔ effect? | 4. Progress + recovery? | Notes |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |

Biggest failure:
Proposed fix:
```

### Appendix D: Solo session protocol

```markdown
## Pre
- [ ] At least 24 hours since I last touched this surface.
- [ ] Screen recording on; think aloud out loud.
- [ ] No notes or docs open.
- [ ] Define the task and the success condition.
- [ ] Start a timer.

## During
- Narrate: what I expect, what I see, what confuses me, what I try.
- Note the first click and the first moment of hesitation.
- Do not fix anything; just record.
- If I give up, note where and why.

## After
- [ ] Did I succeed? Time? Clicks? Errors?
- [ ] Where did I hesitate or backtrack?
- [ ] What did I assume that was wrong?
- [ ] Would a student with no farming knowledge do worse? Where?
- [ ] Top three defects with severity.
- [ ] One decision and a confidence level for the log.
```

### Appendix E: Telemetry event dictionary

```text
mode_selected          { mode }
session_started        { mode, autonomy, practice, seedVisible }
session_resumed        { atPhase, pendingTurnLost }
screen_viewed          { screen, entityKind }
action_opened          { tool, domain, source }
action_staged          { tool, planSize }
preview_shown          { tool, ok, changedSections }
action_submitted       { tool, batchSize, roundBefore, roundAfter }
action_result          { tool, ok, code, durationMs }
form_rejected          { tool, field, code, retryCount }
phase_advanced         { from, to, day, roundsLeft }
journal_opened         { tab }
journal_entry_opened   { entryId, kind }
alert_opened           { alertId, category }
deadline_opened        { deadlineId, category }
tool_search            { queryLength, resultCount }
tool_used              { tool, domain }
settings_changed       { key, from, to }
error_shown            { code, surface }
season_completed       { score, nav }
```

Rules: local by default; no seed, key, or free-text personal data; bounded enums; a documented retention policy; an off switch.

### Appendix F: Proposed UX prompt template

An extension of `gameplay_ux_prompts/TEMPLATE.md`:

```markdown
# <Asset or feature> - gameplay UX prompt

> Adapted from `prompts/<source path>`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy
## Goals
## Player mental model and prerequisites
## First success
## Where it appears
## Core loop
## Learnability ladder
## Information hierarchy and withholding
## Actions and controls
## Screens and panels
## Feedback and consequences
## Usability risks
## Failure and recovery
## Progression and unlocks
## Emotional experience and pacing
## Workers and automation
## Trust and honesty
## Accessibility and comfort
## Solo validation plan
## Acceptance criteria
## Open questions
## Core dependencies (out of scope)
```

### Appendix G: UX review rubric

Use [§13.3](#133-a-rubric-for-evaluating-prompt-responses) for prompt responses. For a built surface, score each item 0-2:

| Item | 0 | 1 | 2 |
|---|---|---|---|
| Goal is visible | No | Implied | Stated in player language |
| First action | Missing | Buried | Obvious and safe |
| Feedback | Silent | Delayed | Immediate and proportional |
| Error recovery | Broken | Explained after | Prevented or recoverable with next step |
| Information hierarchy | Flat | Grouped | Clear primary/secondary/advanced |
| Accessibility | Fails basic | Partial | Keyboard, sound-off, motion-off, grayscale, zoom |
| Consistency | Ad hoc | Mostly | Same verbs, icons, units |
| Emotional fit | Off | Neutral | Matches the intended beat |
| Honesty | Misleading | Labels some | All numbers real, labeled, and unit-bearing |
| Testability | None | Acceptance | Heuristics + walkthrough + telemetry + open questions |

### Appendix H: Sources

This report synthesizes the following provided material, plus established UX knowledge (Nielsen's heuristics, Norman's design principles, Hodent's *The Gamer's Brain* and engageability framework, self-determination theory, flow theory, cognitive load theory, the MDA framework, the Game Accessibility Guidelines, and WCAG).

Provided sources:

- Unity Technologies, "Video game UX and UI basics: How games talk to players" (2026).
- Denise Wilhaus, "Basic Guide to Game UX Design" (2023).
- "What Is Games 'User Experience' (UX) and How Does It Help?" (2019).
- Cait Goodale, "What is the job of a Games UX Designer?" (2023).
- Petro Prots, "What is Game UX and How It Impacts the Quality of Playing."
- Alíz Gordos, "Things I have learned about game UX design" (2019).
- Interaction Design Foundation, "What is Game UX?"
- Felippe Fernandes da Silva et al., "UX Design in Digital Game Development: A Systematic Literature Review and Research Agenda" (2026).
- Jinny Oh, "Game UX Design: The Work That Happens Before Anyone Draws a Screen" (2026).
- "Game UX vs. Usability: Crafting Experiences that Delight Players."
- Uverse Digital, "Game UX Design: Optimising User Experience for Gameplay Systems" (2025).
- Maria Amirkhanyan and Anna Dedyukhina, "UX Research in game development: an essential explainer" (2023).
- Dhruv Mevada, "Why Game UX Matters in Game Development?" (2024).
- Game Art Studio, "Game UX Design: Why UX Matters When Making A Video Game?"
- The UX Pyramid and the Learnability → Usability → Emotional Experience diagrams supplied with the request.

Companion documents:

- [`theories/juice-theory.md`](juice-theory.md) - the presentation, feedback, and game-feel layer.
- `UX/01-product-scope.md`, `UX/04-human-play-and-autonomy.md`, `UX/05-frontend.md` - FarmBench's product and frontend specs.
- `gameplay_ux_prompts/` and `gameplay_ux_reports/` - the prompt library and current analysis.

---

*This document is a living theory. Revise it as the game grows; the questions should outlast the answers.*
