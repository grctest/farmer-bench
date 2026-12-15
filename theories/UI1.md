# UI1 - the FarmBench UI standard

> **Status:** working standard, meant to be revised.
> **Audience:** anyone changing the dashboard - human or agent - and anyone reviewing a UI change.
> **Scope:** what "good" means for the FarmBench UI, what we got wrong and how it was fixed, and the rules that keep it good. Companion to [`game-ux-theory.md`](game-ux-theory.md) (what the player needs to understand and do) and [`juice-theory.md`](juice-theory.md) (how it feels while they do it).
> **Evidence base:** the report cards and implementation logs in [`../visual_analyses/`](../visual_analyses/), the browser verification pass, and the code itself.

---

## Table of contents

- [0. The short version](#0-the-short-version)
- [1. The standard we hold ourselves to](#1-the-standard-we-hold-ourselves-to)
- [2. Lessons learned: what wasn't good, how it got good](#2-lessons-learned-what-wasnt-good-how-it-got-good)
- [3. Anti-patterns: never ship these](#3-anti-patterns-never-ship-these)
- [4. The rubric: what each grade means](#4-the-rubric-what-each-grade-means)
- [5. The pre-ship checklist](#5-the-pre-ship-checklist)
- [6. Verification standard](#6-verification-standard)
- [7. Staying good](#7-staying-good)
- [8. What we cannot prove](#8-what-we-cannot-prove)
- [9. Open questions](#9-open-questions)

---

## 0. The short version

Ten commitments, in priority order:

1. **The player's words, not the engine's.** No tool name, domain id, status code, season code or three-letter species badge on a player surface.
2. **One thing to look at.** One focal surface, one next action, one primary button. Everything else is one layer down.
3. **Every choice is legible before it is made.** A chore says what it does, what it costs and why it is blocked - on its face.
4. **Always recommend something.** One reasoned next action, with a fallback chain so it never silently disappears.
5. **Stage the depth.** Eight choices at a time, locked things folded but discoverable, systems unlocked as they become relevant.
6. **Scale by grammar, not by picture.** Every entity is the same kind of card; twenty fields are a grid, not a toggle.
7. **Every mark is honest.** Estimates are labelled, missing is not zero, no invented prices, cosmetics never change capability.
8. **Feedback lands where the action happened.** Receipt, toast, burst, count-up, stamp; motion and sound opt-out-able.
9. **Colour is never the only carrier.** Words, counts and shapes carry meaning too; 12px minimum in play.
10. **Prove it in a browser.** Unit tests, typecheck, lint, build, Playwright, axe - then admit what only players can tell you.

---

## 1. The standard we hold ourselves to

### 1.1 The UX pyramid, per mode

| Layer | Guided Farm | Manual | AI cockpit | Evidence views |
|---|---|---|---|---|
| Functional | Required | Required | Required | Required |
| Reliable | Required | Required | Required | Required |
| Usable | Required | Required | Required | Required |
| Convenient | Required | Stretch | Stretch | - |
| Pleasurable | Required | - | - | - |
| Meaningful | Stretch | - | - | - |

Never average the modes. A delightful cockpit is a failure; a boring Guided Farm is a failure.

### 1.2 What "gold standard" means here

- **Irrefutably obvious:** a first-time player can say what the screen is for, what needs them and what to do next, without a manual.
- **Deep, not dense:** the simulation's depth is reachable in layers; the first screen is never the whole system.
- **Educational:** every concept is named, explained where it matters, and linked to a handbook entry - never assumed.
- **Honest:** the UI says what it knows, what it estimates and what it does not know.
- **Alive:** the farm visibly responds to the player, with restraint, at the moment of action.
- **Fast to a first success:** a new player does something real within minutes.
- **Comfortable for hours:** readable type, no alert fatigue, no repeated panels, keyboard support.

---

## 2. Lessons learned: what wasn't good, how it got good

Each row is a real finding from the visual analyses, with the standing rule it produced.

### 2.1 Hierarchy and density

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| Twelve equal-weight cards, no focal point; ~100 chore buttons plus eight panels on day 1 | Farm centre stage, dock, on-demand tray; chips capped per intent | **One focal surface.** If everything shouts, nothing does. |
| The same date, action counter and mode name in three places | One HUD strip; duplicates deleted | **One fact, one home.** Repetition is noise, not emphasis. |
| Four ways to advance time | A primary Next phase plus Rest | **One primary control per verb**; secondary variants live in one menu. |
| Metadata (ruleset, fidelity, catalog hash, world id) on the play surface | Folded into a Run details disclosure | **Provenance is one click away, never in the player's face.** |

### 2.2 Language and codes

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| `hire_worker`, `get_elevator_slots`, `send_to_processing` as button text | Shared tool-label module; catalog labels first, humanised names second | **No engine identifier on a player surface.** Ids may live in `title` or a disclosure. |
| `FIELD_WORK`, `labor`, `field_work` domain badges | Humanised ("Field work") | **Humanise every taxonomy word.** |
| `HEN` herd badge nobody understood | Removed; species spelled out ("Laying hens") and explained on hover | **No abbreviations without an expansion.** If it needs a legend, expand it on hover too. |
| `MAM` season code | Mapped to Spring/Summer/Fall/Winter | **Codes belong to the engine, words to the player.** |
| `prod 0`, `welfare good` | "products 0", "welfare good" with a title sentence | **Shorten only into words, never into slang.** |
| `lease_rent`, `compliance_filing` deadline kinds | "Lease rent", "Compliance filing" | **Humanise data that is displayed as a label.** |
| Product ids in rows and pickers | Moved to hover titles; `(id)` suffix only when ambiguous | **Ids are for disambiguation, not decoration.** |

### 2.3 Helping the player understand

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| A herd card gave no explanation of its badge | Sentence-length `title` on every card plus an inspector line under the board | **Every clickable element explains itself on hover and focus.** |
| The "? Nitrogen" chip appeared in every dialog | Word-boundary matching for short aliases; one-letter aliases ignored | **A glossary chip must be earned by a real mention in the text.** |
| Glossary content buried behind a top-bar button | Handbook stays in the utility row; chips open it at the term | **Teach at the moment of need.** |
| Growth stage was a cryptic string | Stage bar plus a plain band label | **When you show a metric, show its scale.** |

### 2.4 Choice and action economy

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| A flat wall of 100 verbs | Intent tabs ("This field", "This herd", "Run the business", "People and machines", "Move the clock"), search, capped at eight per intent | **Group by player intent, not engine taxonomy.** Keep the verb as a sub-label. |
| No cost or consequence on a button | Two-line chips: consequence, then round cost | **A choice states its effect and its price before it is pressed.** |
| No recommendation, and it vanished when suggestions failed | Four-rung fallback: suggestion → next quest → best available → move the clock | **The recommendation is a guarantee, not a bonus.** |
| Blocked actions hidden in a details element | Locked chores folded inside each intent with the reason on the face | **Blocked is still discoverable.** Say why on the chip. |
| A plan tray on day 1 | Locked until day 3 or three chores, with the reason shown | **Unlock advanced tools, do not delete them.** |

### 2.5 Entities and scaling

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| An SVG farm whose single field filled the frame and whose labels vanished at scale; bespoke art per entity | Farmstead Board: every field, herd, building and the apiary is a card in one responsive grid | **Scale with a grammar, not an illustration.** |
| "How will multiple fields look? A toggle?" | No toggle: all entities visible, responsive columns | **Never add a mode switch for what a grid can show.** |
| Colour was the only crop signal (and had no key) | Crop named on every card plus a legend | **Colour is redundant emphasis, never the only carrier.** |
| Herds, buildings and bees had different interaction models | Same card shape, same select behaviour | **One interaction grammar for every entity kind.** |

### 2.6 Feedback and feel

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| Acting produced only a log line | Toast, harvest celebration, cash count-up, phase stamp, day sweep, season fanfare, opt-in synthesized cues | **The reward lands at the point of action.** |
| Animations ignored the reduced-motion setting | CSS and JS both honour the OS query and the in-app preference | **Every animation has a reduced-motion path.** |
| Sound would have been on by default | Opt-in toggle in Settings, off by default | **Sound is opt-in; motion is optional; meaning is not.** |
| A day change was invisible until a modal | Recap with phase gradient, sweep, stamp and a farmhand line | **A boundary in time gets a moment.** |

### 2.7 Trust and honesty

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| Estimates looked like settled numbers | "(estimate)" labels, dotted underlines, "not published" rows | **Label the epistemic status of every number.** |
| Missing values could read as zero | Explicit "not published - a missing value is not zero" | **Absence is stated, never implied.** |
| A score would have been shown during play | Score reserved for the season recap and the report; milestones labelled "not part of the score" | **The benchmark stays out of the game's face.** |
| Rewards could have changed the simulation | Cosmetic-only policy: titles, crest colour, reward text | **Gamification never touches comparability.** |

### 2.8 Verification and process

| What wasn't good | How it got good | Standing rule |
|---|---|---|
| Grades were based on code and screenshots only | Playwright + axe against a real Chromium | **Verify theories in a browser before calling them facts.** |
| The suite died on the fifth farm | Per-test cleanup fixture (four active sessions max) | **Tests clean up what they start.** |
| Trace writes failed on the shared mount | Traces off; screenshots only on failure | **Test artifacts must not be flaky.** |
| Stale drift in shared work (grid telemetry, florist fixtures) | Updated expectations and fixtures when the copy/contract changed | **Keep the suite green; a red suite hides real regressions.** |
| `astro check` intermittently reported errors in untouched files | Re-ran on a clean process; confirmed stale incremental state | **Re-verify a surprising failure before "fixing" it.** |

---

## 3. Anti-patterns: never ship these

1. **Raw engine vocabulary** in a label, button, badge or log meant for the player.
2. **A cryptic abbreviation** without an expansion on hover, in the legend and in the accessible name.
3. **A button that does not say what it costs** or why it is disabled.
4. **A missing recommendation** because a suggestion list was empty.
5. **A wall of choices** with no grouping, cap or search.
6. **A toggle** where a responsive grid or a disclosure would do.
7. **An illustration as the main data view** - if a picture cannot carry twenty entities, it is scenery, not a map.
8. **Colour as the only signal**; also thin text under 12px on a play surface.
9. **A duplicated panel** restating another panel.
10. **A metric without a scale**, a unit or a source.
11. **An estimate dressed as settled**, or a missing value shown as zero.
12. **An animation or sound with no opt-out.**
13. **A reward that changes information or capability** in a benchmarked mode.
14. **A modal that traps the player** with no Escape, no close button and no focus return.
15. **A test that silently skips** the interesting case.

---

## 4. The rubric: what each grade means

Reusable scorecard for any surface.

| Aspect | A+ looks like |
|---|---|
| Visual hierarchy | One focal surface; the eye knows where to go in one second |
| Density | The whole system reachable, the first screen staged |
| IA / navigation | Every panel has one home; nothing is reachable two ways |
| Consistency | One grammar for cards, dialogs, chips, tabs |
| Redundancy | No fact shown twice on one screen |
| Core loop clarity | See → choose → preview → confirm → reward, all visible |
| Action economy | Cost, consequence and blocked reason on the face |
| Recommendation | Always present, always reasoned, never wrong about availability |
| Meaningful choice | Grouped by intent, capped, searchable, contextual |
| Error prevention | Target preselected, preview before commit, irreversible marked |
| Error recovery | Plain-language reason plus the next step |
| Learnability | One card, in-context coach, quest ladder, unlocks over time |
| Progressive disclosure | Metadata folded, plan locked, locked chores folded |
| Education | Terms defined where used and in a searchable handbook |
| Plain language | No engine ids; every code expanded |
| Hover/focus help | Sentence-length titles plus a visible inspector |
| Progression | Actionable quests, cosmetic rewards, season report card |
| Feedback / juice | Immediate, redundant, proportionate, opt-out-able |
| Motion | Meaningful, reduced-motion safe |
| Sound | Opt-in, short, never the only signal |
| Identity | A coherent style that fits the product's genre |
| Typography | 12px+ in play, mono only where it carries meaning |
| Colour | Redundant with text/shape, theme-aware |
| Accessibility | Axe clean; keyboard complete; focus visible; names match content |
| Responsive | No overflow at 390px; one column on phones |
| Performance | No jank while the farm streams |
| Trust | Estimates labelled, absence stated, score kept out of play |
| Mode separation | Each surface meets its own standard, never an average |
| Replayability | A reason to start another season |

Grade key: **A+** exceptional, **A** excellent, **B** good, **C** adequate, **D** deficient, **F** failing, **Inc** not enough evidence.

---

## 5. The pre-ship checklist

Run this before calling any UI change done.

**Meaning**
- [ ] The screen answers: what is this, what needs me, what do I do next.
- [ ] One primary button; the rest are secondary or in a menu.
- [ ] Nothing on the play surface is provenance or debug information.

**Language**
- [ ] No raw tool name, domain id, status code, season code or unexplained abbreviation.
- [ ] Every short label is expanded on hover/focus and in the accessible name.
- [ ] Ids appear only in `title`/disclosures, and only when they disambiguate.
- [ ] Counts say what they count.

**Choice**
- [ ] Choices are grouped by intent, capped, and searchable if numerous.
- [ ] Every chip states consequence + cost, or the blocked reason, on its face.
- [ ] Exactly one reasoned recommendation is visible.
- [ ] Disabled controls explain themselves.

**Feedback**
- [ ] Success and failure are visible in the place the action happened.
- [ ] Numbers land on the settled value; estimates are labelled.
- [ ] Motion and sound have an opt-out; reduced motion is honoured by CSS *and* JS.

**Accessibility**
- [ ] Axe: no serious/critical violations on the surface and with its dialog open.
- [ ] Keyboard: every action reachable; `?` help; Escape closes; focus returns.
- [ ] Colour is never the only carrier; text is 12px+ in play.
- [ ] Names match visible content (`label-content-name-mismatch` is clean).

**Scale**
- [ ] One entity is a card; twenty entities are a grid.
- [ ] No toggle for something a grid or disclosure can show.
- [ ] Empty, loading, error and partial states exist.

**Honesty**
- [ ] Missing data says "not published"; no invented prices or projections.
- [ ] Any reward is cosmetic and cannot change the benchmark.

---

## 6. Verification standard

The definition of "verified" for UI work:

| Gate | Command | Required |
|---|---|---|
| Unit tests | `bun test` (root and `src/_astro`) | Yes |
| Typecheck | `astro check` in `src/_astro`; `bun run types` at root | Yes |
| Lint/format | `bunx biome check src/_astro` | Yes |
| Build | `bun run build` in `src/_astro` | Yes |
| Browser e2e | `bun run e2e` in `src/_astro` | Yes for UI changes |
| Accessibility | the `a11y` e2e spec (axe) | Yes for UI changes |

The Playwright harness serves the built client through Elysia on an isolated data directory (`/tmp/farmbench-e2e`), runs single-worker, and ends each farm after its test because the API allows four active sessions. In constrained containers Chromium needs `--disable-gpu --renderer-process-limit=1` and enough pid headroom.

A "surprising" failure in a file you did not touch is a stale-cache suspect: re-run before changing code. If it reproduces, fix the drift and say so.

---

## 7. Staying good

1. **Ratchet, don't rewrite.** Every fix adds a test or a rule here so it cannot regress.
2. **The rubric is the review.** A UI change is reviewed against section 4, not against taste.
3. **Keep the modes separate.** Never "average" Guided Farm, Manual, the AI cockpit and evidence views.
4. **Re-run the browser pass after layout changes.** Axe and overflow checks catch what typecheck cannot.
5. **Revisit this document when the engine grows.** A new domain means new words, new cards, new dialogs - apply the grammar instead of inventing a new one.
6. **When a screenshot looks wrong, trust it.** The HEN badge, the MAM code and the Nitrogen chip were all visible to a human before they were visible to us.
7. **Prefer subtraction.** The biggest grade jumps came from removing things, folding them, or saying them plainly - not from adding more.
8. **Keep the benchmark sacred.** Any reward, unlock or projection that changes what a run can know or do is out of bounds in a scored mode.

---

## 8. What we cannot prove

- **Fun and flow** need real players; heuristics only rule out known failure modes.
- **Aesthetic judgement** needs a human eye; the browser pass covers contrast, semantics and overflow, not beauty.
- **Audio pleasantness** needs ears; cues are synthesized and opt-in.
- **Long-run performance** under a full season is not exercised by the e2e specs.
- **Mobile on a real device** - the 390px viewport is emulated.

These are recorded as open questions, not as passes.

---

## 9. Open questions

1. How long can a player stay in the tray before the scroll becomes a maze? Does Home need to become two tabs?
2. Is eight the right chip cap per intent, or does it depend on the intent?
3. Does the coach mark actually change first-day behaviour, or is it decoration?
4. Does the farmhand voice age into noise after a week of play?
5. Which of the remaining raw engine strings (unit casing, lot ids in tooltips) are worth the display mapping?
6. Would a real player rather see the herd pen or a table row for animals?
7. What does a first-time player do when the recommendation is a read-only check?
