# Layer photoperiod and egg output - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the readout level. The Animals desk's egg panel shows eggs ready, laying head, a `×layMultiplier` factor, photoperiod hours, days to molt and molt recovery, and it prints `Not published` where a value is genuinely absent (`src/_astro/src/components/game/animals-desk.tsx:980-1032`; `src/_astro/src/game/herd-plan.ts:1209-1215`). But there is no Light panel: no slider with a stimulatory marker, no expected-lay range, no daily cost, no nightly egg lot with grade and shell quality, no shell drivers and no production curve (`animals-desk.tsx:978-1032`, `src/_astro/src/game/season-recap.ts:40-41`). The multiplier is also defaulted to 1 when missing (`herd-plan.ts:1192`), which can make an unpublished factor read as a real one.

## What the prompt asks for

- A flock card showing light hours, lay multiplier and molt state before any egg count, with the multiplier as a factor.
- A light programme action with a bounded slider plus synced numeric input, a stimulatory point marked on the track, a persisted value and a daily cost.
- An expected new multiplier as a labelled range showing the curve flattening past the stimulatory point.
- One egg lot posted per night with count, grade and shell quality, never double-posted.
- Shell quality naming its drivers (feed, health) and a molt action with a welfare checklist and lay suppression explained.
- A season view comparing maintained light, short days and a molt, with no unrun counterfactual claimed.
- A flock picker by name, bird count, age band and molt state; molt method by plain name, not code.
- Settled yesterday versus estimated tomorrow visually distinct, with `not available` rather than zero for unpublished values.
- Keyboard/360 px/axe-clean access, tabular hours/eggs/currency/grade figures, reduced motion.
- A receipt with hours before → after, multiplier before → after as an estimate and daily cost, plus `Set another flock`.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Light hours, multiplier, molt before egg count | partial | no | partial | `animals-desk.tsx:982-1012` lists eggs and multiplier first, photoperiod and molt after; AI forwards egg/flock (`observation.ts:3460-3468`) |
| Light programme persisted + daily cost | partial | partial | no | `photoperiodHours` read (`herd-plan.ts:1209,1215`); no cost shown; engine sets `costCents: 0` (out of scope) |
| Stimulatory point marked | no | no | no | No `stimulatory` string in the frontend; engine constant 14 h is not projected |
| Expected lay effect as a factor/range | no | no | no | Current `×{layMultiplier}` only (`animals-desk.tsx:986`); no expected range |
| Nightly egg lot once: count, grade, shell | no | no | no | `Eggs ready` is uncollected stock (`herd-plan.ts:1169,1178`); no lot id, grade or shell row |
| Shell drivers named (feed, health) | no | no | no | `shellQualityPct` is projected (`observation.ts:3263`, `herd-plan.ts:1729-1803`) but never rendered |
| Molt action + welfare checklist | partial | partial | no | `Force a molt` action (`action-catalog.ts:974-982`) and glossary (`glossary.ts:339-344`); no checklist or return date in UI |
| Production curve across regimes | no | no | no | No layer section in the recap (`season-recap.ts:40-41,965`) |
| Slider + numeric sync | no | no | no | No slider in the animals desk; generic number field only (`action-fields.ts:694`) |
| Published vs unpublished values | partial | no | partial | `NotPublished` for egg lay (`animals-desk.tsx:1021-1025`), but missing multiplier defaults to 1 (`herd-plan.ts:1192`) |
| Bounds / units / default | partial | partial | no | `hours {min: 0, step: 0.5}` (`action-fields.ts:694`); engine bounds 8–18 are not shown |
| Flock picker by name/birds/molt | no | no | no | Generic herd target (`action-catalog.ts:968-969`); buttons use catalog labels (`apiary-desk.tsx:270-307` for the parallel pattern) |
| In-dialog receipt | no | no | no | Egg panel is a read-only table (`animals-desk.tsx:978`) |

## Gaps

- **No Light panel.** `EggPanel` (`animals-desk.tsx:978`) is a read-only `KeyValueRows` table with no Review/Confirm stages and no receipt; the shared dialog shell (`action-dialog.tsx:115,474-506`) is unused for this verb.
- **The stimulatory point is invisible.** No `stimulatory` string exists in the frontend; the engine's 14-hour constant is not projected, so students will push light to the maximum without seeing the flat curve.
- **No expected effect or cost.** Only the current multiplier is shown (`animals-desk.tsx:986`); there is no expected new multiplier range and no daily lighting cost (the engine currently charges zero — out of scope).
- **No egg lot.** `eggLayReadout` (`herd-plan.ts:1176`) reads uncollected eggs and laying head, not a nightly lot with count, grade and shell quality; `EggPanel` has no settled-versus-estimated split.
- **Shell quality is projected but unread.** `shellQualityPct` reaches the observation (`observation.ts:3263`) and the batch stage (`herd-plan.ts:1757-1803`) but is never rendered, so feed and health drivers cannot be named.
- **Molt is a bare action.** `herd-work-molt`-style verb (`action-catalog.ts:974-982`) has no method select, welfare checklist or expected return date in the UI.
- **No production curve.** The recap has no layer section (`season-recap.ts:965`) and refuses counterfactuals (`40-41`).
- **A missing multiplier reads as 1.** `layMultiplier ?? 1` (`herd-plan.ts:1192`) turns an unpublished value into a real-looking factor.

## Proposed UX

- **Flock card** on the Animals desk, reordered so light hours, the lay multiplier as `×factor`, age band and molt badge appear before any egg count; the molt badge carries icon and word, not brightness alone.
- **Light panel** beside it: a slider from the programme minimum to maximum with the **stimulatory point marked on the track**, a synced numeric input (arrow keys, Home/End to the bounds), the current persisted setting, the cost per day (stating `no daily cost is charged` while that is the truth) and an expected multiplier **range** beside the current one, with a note that the response `may take days`.
- **Molt card**: method by plain name, duration, a welfare checklist showing what is missing and links to the health action, lay suppression explained and an expected return date labelled an estimate.
- **Egg production panel**: yesterday's lot as settled (count, grade split, shell quality), tomorrow's as an estimate, and shell drivers named (`feed`, `health`) with a link to each. A missing multiplier or shell read shows `not available`, never 0 or 1 (`herd-plan.ts:1192` must stop defaulting).
- **Journal** gets one nightly egg-lot line per night linking to the flock, with count, grade and the multiplier/molt state that produced it.
- **Receipt** in the shared dialog shell: flock, hours before → after, multiplier before → after as an estimate, daily cost and `Set another flock` before Done.
- **Season recap** section comparing maintained light, short days and a molt where those regimes were actually run; otherwise `Not published` (`season-recap.ts:40-41`).
- **Flock picker** by name, bird count, age band and molt state; molt method by plain name, never a code.
- **Per-mode:** Guided Farm gets the panel, slider, egg panel and receipt; Manual keeps the schema form but gains the range preview and stimulatory hint; the AI cockpit lists light hours, multiplier, molt state and the nightly lot with calls accepted/rejected and reason.

## Data and server needs

- Publish the light programme's minimum, maximum, stimulatory point and step into `poultryLightView` (`observation.ts:3460-3468` currently forwards only `photoperiodHours` and egg fields); these constants exist in the engine but not on the wire.
- Publish an expected lay multiplier range and a `responseLagDays` note so the panel can distinguish estimate from settled, plus a daily cost — or an explicit `no cost is charged` flag while the engine charges zero.
- Consume the already-projected `shellQualityPct` (`observation.ts:3263`) in the egg panel and publish its drivers (feed, health) and a grade split; nightly lot count/grade are engine authority (`observation.ts:3352-3369`).
- Publish a nightly egg-lot event with a unique id for the journal line, and a molt method/welfare checklist with an expected return date.
- Remove the `?? 1` default for a missing multiplier (`herd-plan.ts:1192`) so an unpublished factor reads `not available`.
- Add a layer production section to the recap (`season-recap.ts:965`) with the no-counterfactual rule intact (`40-41`).
- Privacy: flock and cost data are farm data; no operator keys or model prompts on the panel.

## Accessibility

- Keyboard path: Flock card → Light panel → slider (arrow keys, Home/End) or numeric input → Review → Confirm, with Escape closing the panel and focus returning to the flock card.
- The stimulatory marker is announced as `stimulatory point, 14 hours`; hours, multiplier, eggs, currency and grade use tabular figures and units, and estimates are marked.
- The molt badge, light state and multiplier are text plus icon, not brightness or colour alone.
- Reduced motion: the production curve snaps to its latest point; decorative dust/feather particles can be off; existing rules suppress `fb-rise`/`fb-pulse-dot` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for photoperiod, stimulatory point, molt and lay multiplier via the glossary (`src/_astro/src/game/glossary.ts:339-344`).
- At 360 px the flock card and light panel stack in one column with no horizontal overflow; the slider thumb and Confirm are 44 px targets.
- Axe serious/critical clean with the light panel open; the slider's accessible name includes its value and unit.

## Player mental model and learnability

- **Prerequisites:** hens need light to lay, stop laying when they molt, and feed affects eggs.
- **Likely misconception:** more light is always better. The stimulatory marker and the flat curve beyond it are the correction.
- **First success:** setting light to the stimulatory point and watching the multiplier and the nightly lot rise honestly.
- **Teaching order:** light state → multiplier → egg lot → stimulatory point → molt, by doing across a few nights.
- **Safe practice:** practice mode with a small flock; light changes are reversible and a molt is previewed with its welfare checks.

## Usability risks

- **The lay multiplier is displayed but not applied** — prevention: the egg panel shows it as a factor on the count and the nightly lot reconciles; recovery: a discrepancy line names the gap.
- **The egg lot double-posts** — prevention: one lot per night with a receipt; recovery: the journal shows duplicates if they occur.
- **Yesterday's count is read as tomorrow's forecast** — prevention: settled and estimated are separated and labelled; recovery: the history table shows actuals against estimates.
- **More light is assumed to keep helping** — prevention: the curve with the stimulatory point; recovery: the recap shows production across settings.
- **Hours past the maximum is disabled with no reason** — prevention: the slider stops at the bound and writes `welfare maximum — the flock cannot rest below 8 dark hours` beneath it; recovery: the refusal is journaled with the health action that could change it.
- **An unpublished value is read as zero or one** — prevention: `not available`, never `0` eggs or `×1`; recovery: the egg history keeps the last settled lot.
- **A molt without welfare preconditions looks broken** — prevention: the checklist shows what is missing and links to the health action; recovery: the refusal stays in the journal.

## Emotional experience and pacing

- **Before:** curiosity — a dial to turn and a flock to watch.
- **During:** a calm nightly rhythm with small suspense as the lot posts, on a level-1 decision surface.
- **After:** satisfaction when the curve bends as theory said, and patience during a molt.
- **Peak and ending:** the peak is the first night at the stimulatory point with a full lot; the ending is the season curve. Remove opacity — the multiplier must never be a mystery factor.

## Juice and feedback moments

- **Light slider moves** (level 1): the multiplier preview updates with the stimulatory marker visible; reduced motion: numbers update in place; sound: none.
- **Egg lot posts** (level 2): the tray fills and the count settles with the grade split; reduced motion: final count with a 150 ms highlight; sound: soft clucks, opt-in.
- **Molt begins** (level 2): the molt badge appears and the curve dips honestly; reduced motion: static badge; sound: none.
- **Season curve completes** (level 3): the curve draws its final segment and regimes are compared, once; reduced motion: static curve; sound: a short warm tone, opt-in.

## Open questions

- Should the stimulatory point be visible from day one or discovered by experiment?
- How long should the lay response lag before the panel says `settling` rather than showing a number?
- Is a molt better as a player choice or a scheduled event?
- If the engine charges no daily lighting cost, should the panel still show a cost row or state plainly that none exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The flock card shows light hours, multiplier and molt before the egg count.
- [ ] The light programme persists and shows its daily cost (or an honest `no cost charged`).
- [ ] The nightly egg lot posts once and reconciles to the multiplier and molt state.
- [ ] Shell quality names feed and health as drivers.
- [ ] The stimulatory point is marked so more light is not assumed to always help.
- [ ] No raw tool name, JSON or flock id appears; the flock is a picker showing birds, age and molt state.
- [ ] Hours are bounded, unit-labelled and defaulted to the persisted setting; slider and numeric input agree.
- [ ] The panel shows current and expected multiplier (range), cost and welfare limit before Confirm; the receipt repeats settled values.
- [ ] Yesterday's settled count and tomorrow's estimate are distinct; an unpublished value shows `not available`, not zero or one.
- [ ] At 360 px there is no overflow, targets are 44 px, and axe is serious/critical clean with the light panel open.
- [ ] A test names the behaviour: light persists, the nightly lot reconciles to multiplier and molt, and a second Night pass does not double-post.

## Core dependencies (out of scope)

- Lay multiplier, stimulatory hours, molt suppression and egg settlement are engine behavior; the UI displays them.
- The nightly poultry pass owns the egg lot, grade and shell quality; the UI reports them and never invents a lot.
- Egg revenue and NAV settlement are engine authority, and no comparison run is claimed when none was run.
- The stimulatory point, programme bounds and a daily lighting cost must be published by the engine/server; until then the panel shows `not available` rather than inventing them.
