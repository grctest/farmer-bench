# Report card - round 3 (farm screen, dialogs, shop, crew, board)

> Surfaces reviewed: the Guided Farm page, the Apply lime action dialog, the Farm shop, the Order supplies dialog, the Hire a worker dialog over the Crew tab, and the Farmstead board / Herd detail card.

## Aggregate

**B+** for the player experience, up from D+ at the start. The remaining gap is not structural any more; it is the last 10% of language, discoverability and feel.

## Farm screen

| Aspect | Grade | Notes |
|---|---|---|
| HUD glanceability | A- | Farm, title, phase chip, cash, weather, pips, Next phase, Rest, Run details |
| Hierarchy | B+ | Board, dock and tray each have a job |
| Density | B- | 24 field chores capped at 8 with show-all |
| Redundancy | B- | Entity quick actions capped, but Today-at-the-farm still overlaps Needs you |
| Farmstead board | B+ | Every entity is a labelled card; growth bar now shown |
| Hover/focus help | C -> B+ | Cards now carry a sentence of help and an inspector line |
| Tray Home | B- | Weather card added; still the longest panel |
| Plain language | B | Deadline kinds and tool names humanised this round |

## Apply lime dialog

| Aspect | Grade | Notes |
|---|---|---|
| Structure | A- | Title, risk badges, why/watch, where, needs, the deal, review |
| Honesty | A- | "Spends cash or time", unit ranges, default named |
| Language | B | `FIELD_WORK` badge humanised to "Field work"; unit casing `T/AC` vs `t/ac` is engine text |
| Glossary chips | C -> A- | The always-present "? Nitrogen" was a one-letter alias bug; fixed |
| Delight | B- | Clean, calm, slightly flat; the preview is the reward |

## Farm shop

| Aspect | Grade | Notes |
|---|---|---|
| Scannability | A- | Tabs, search, one row per product with price and stock |
| Language | B+ | Product ids moved from the row into the hover title |
| Grouping | B | Category tabs are engine categories; readable |

## Order supplies dialog

| Aspect | Grade | Notes |
|---|---|---|
| Clarity | A- | "The deal" block (unit price, on farm, cost, cash after, delivery) is excellent |
| Language | B+ | Header domain humanised; glossary chip bug fixed |
| Guidance | A- | Quick quantity values, unit explanation, defaults named |

## Hire a worker dialog / Crew tab

| Aspect | Grade | Notes |
|---|---|---|
| Clarity | B+ | Tip, why/watch, role with option count and default |
| Crew panel | B | Labels are player-facing now |
| Work orders | B- | "Open get_action_capacity" became "Open capacity details"; coverage text mentions the grid status view |

## Farmstead board and Herd detail

| Aspect | Grade | Notes |
|---|---|---|
| Entity grammar | A- | One card shape for fields, herds, buildings, apiary |
| Confusion | C -> A- | "HEN" removed; species read as "Laying hens"; "prod 0" is "products 0" |
| Multi-entity scaling | A- | Responsive grid, no toggle, all fields visible |
| Interaction | B+ | Click to select, dock follows, six quick actions plus a pointer |
| Micro-visuals | B+ | Crop rows, growth bar, health and condition bars |

## What the remaining gap is

1. **Discoverability of hover help.** Titles are the standard affordance, but nothing on screen says a card explains itself; the inspector line now hints at it.
2. **Engine text that leaks through data.** Unit casing, lot ids, deadline kinds in tooltips. Each is small; together they still read "cockpit" to a sharp eye.
3. **Narrative and sound.** A farmhand line and synthesized cues are the floor, not the ceiling of a memorable game.
4. **Validation.** None of this has been seen by a real player.

## The A+ plan

1. **Help everywhere**: sentence-length `title` on every card and chip, an inspector line under the board, glossary chips only for terms actually mentioned (done).
2. **Words not codes**: no 3-letter badges on the board; species spelled out; domain and tool names humanised wherever they were raw (done).
3. **Scale by grid, not by toggle**: every field, herd, building and the apiary is a card; the dock follows selection (done).
4. **One recommendation, always**: the hero has a four-rung fallback chain (done earlier).
5. **Stage the depth**: eight chips per intent, locked chores folded, Plan unlocked later (done earlier).
6. **Feel**: phase stamp, harvest celebration, cash count-up, opt-in cues; next, a stronger day transition and a season-grade ceremony.
7. **Identity**: terminal farmstead, crop-row texture, crest colour from milestones.
8. **Prove it**: the phase-8 validation doc plus instrumentation; real players remain the missing evidence.

---

## Implementation status

| Item | Status |
|---|---|
| Sentence-length hover help on cards + board inspector | Done |
| Species spelled out; no 3-letter badges | Done |
| Glossary chips only for mentioned terms (one-letter alias bug) | Done |
| Humanised deadline kinds, domain badges, capacity button, coverage copy | Done |
| Shop product ids moved to hover titles | Done |
| Product and crop picker labels without redundant `(id)` | Done |
| Reduced-motion parity for burst, fanfare, sweep and pip transitions | Done |
| Day-recap sunrise sweep, season-rank fanfare | Done |
| Explicit intent-tab explanations, glossary chip titles | Done |
| Stronger day transition, season ceremony | Done at the motion level; a full ceremony is still a design option |
| Engine unit casing (`T/AC` vs `t/ac`) | Left as engine text |
| Narrative depth, soundtrack, real-player validation | Out of reach for this pass |

Verification: `astro check` 0 errors, `bun test` 1357 pass / 0 fail, `bunx biome check src/_astro` clean, `bun run build` complete.
