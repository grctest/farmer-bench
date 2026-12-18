# Drought heat at bloom farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the strongest current evidence of the apiary batch for the *building threat*. The Weather strip publishes the climate regime, drought/run state, heat-dome arming, a hot-day streak against its required count, the trigger temperature and a heat-spike probability band, and it honestly prints "not published" for missing fields (`src/_astro/src/components/game/weather-strip.tsx:96-147`, `:185-189`). The season recap carries the regime and heat dome at close (`src/_astro/src/game/season-recap.ts:393-453`). What is missing is every downstream consequence: no nectar-desiccation floor, no per-crop anthesis heat threshold with a blasted/spared result, no heat-scaled pollination on contracts, no drought-depressed harvest estimate, and no hedging comparison. The player can watch the dome arm; they cannot see what it did to the bloom or the honey.

## What the prompt asks for

- Regime banner with dry-hot state, drought severity and heat outlook with uncertainty before committing hives.
- Heat-dome counter ("3 of 5 hot days") with daily max temperature and forecast bands, in an arming/armed/broken state.
- Dry regime visibly cutting honey gain toward a desiccation floor, with the floor shown as an engine value.
- Per-crop flowering heat threshold (35 °C for corn), today's peak and blasted/at-risk/safe with a reason — below-threshold days explain rather than alarm.
- Heat-scaled pollination efficacy on active contracts, or an honest unavailable state.
- Harvest estimate with a drought-depressed note, grade and capacity; hedges (move/feed/early harvest/hold) previewed with cost and risk.
- Journal alerts at each hot day, dome arm/break and heat kill; receipts for moves and hot days.
- Season chart of daily honey against hot days and drought severity, comparing held vs hedged hives.
- Pickers for hive/site/feed/frames/regime, bounded controls, dome counter as read-only text.
- Accessible 360 px layout, 44 px targets, text heat counter, axe-clean harvest dialog.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regime + drought severity | yes | partial | partial | "regime …" and dry/wet run day streak (`src/_astro/src/components/game/weather-strip.tsx:106-122`) |
| Heat-dome counter + trigger | yes | partial | partial | "hot streak N/M · trigger X °C" with armed/not armed (`weather-strip.tsx:123-137`) |
| Heat outlook with uncertainty | yes | partial | partial | Spike probability with uplift range and active months (`weather-strip.tsx:138-147`; 7-day bands `:172-184`) |
| Not-published honesty | yes | partial | partial | `notPublished` list for run state, arming, spike (`weather-strip.tsx:96-101`, `:185-189`) |
| Nectar desiccation floor | no | no | no | Hive facts show honey kg and stored grade, no desiccation floor (`src/_astro/src/components/game/apiary-desk.tsx:111`, `:147-154`) |
| Per-crop anthesis heat threshold | no | no | no | No bloom heat row in apiary or field cards (`apiary-desk.tsx:438-568`) |
| Blasted / spared with reason | no | no | no | No heat-kill result anywhere in the dashboard (`src/_astro/src/game/language.ts`) |
| Heat-scaled pollination on contracts | partial | partial | no | Overlap days and settlement risk shown; weather factor unavailable (`apiary-desk.tsx:681-706`) |
| Drought-depressed harvest estimate | no | partial | no | Generic manage-bees action, no harvest dialog (`src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Hedge previews (move/feed/early harvest) | no | partial | no | Move appears as generic verb; no heat-exposure comparison (`apiary-desk.tsx:807-815`) |
| Journal hot-day / dome alerts | partial | partial | partial | Generic alerts block; no hot-day event lines (`src/_astro/src/components/game/animals-desk.tsx:1831-1851`) |
| Season chart of honey vs hot days | partial | no | no | Recap shows regime and dome but no honey/hot-day chart (`src/_astro/src/game/season-recap.ts:393-453`) |
| Dome counter as text | yes | partial | partial | Counter rendered as text with trigger and streak (`weather-strip.tsx:123-137`) |

## Gaps

- **No desiccation floor.** The apiary hive facts and forage index carry no drought-depressed nectar value (`apiary-desk.tsx:98-198`; `src/_astro/src/game/apiary-plan.ts:41-81`).
- **No bloom heat row.** Neither the Apiary Bloom tab nor the field cards publish per-crop thresholds or blasted/spared results (`apiary-desk.tsx:438-568`).
- **Below-threshold days cannot be explained.** No copy distinguishes "below threshold — no heat kill" from a real loss (`src/_astro/src/game/language.ts`).
- **Pollination factor unavailable.** The desk already says weather risk is unavailable until the engine publishes a factor (`apiary-desk.tsx:681-684`) — keep that honest state, do not invent a number.
- **No harvest/hedge dialog.** One generic Manage bees action with `action` + optional `colonyId` (`action-catalog.ts:1097-1103`; `src/_astro/src/game/action-fields.ts:415`).
- **AI trace has no apiary domain.** Bee/climate calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **No hedging recap.** Recap apiary block counts colonies/honey/withdrawals only (`src/_astro/src/game/season-recap.ts:1001-1035`).
- **Raw ids printed.** Apiary cards use `colonyId` verbatim (`apiary-desk.tsx:221`, `:328-330`).

## Proposed UX

- **Regime banner** on the Weather strip/Apiary desk: regime name, drought gauge and a one-line "what this means for nectar", reusing the existing chips and a `MetricGauge`.
- **Heat dome card.** Keep the current counter as read-only text ("3 of 5 hot days") with armed/arming/broken state, daily max plus the band and trigger temperature, and a hedge card listing Move/Feed/Harvest early/Hold that remains available after arming.
- **Bloom heat row** on the relevant field card: each flowering crop with its threshold (e.g. corn 35 °C), today's peak, and blasted / at risk / safe plus the reason. Below-threshold days say "below threshold — no heat kill" so the player is not falsely alarmed.
- **Hive card and harvest dialog.** Nectar-flow estimate with a desiccation-floor note ("lowest flow", never 0 kg), stress badges and stores. Harvest preview shows honey estimate as a weather-depressed estimate, grade and capacity; move/feed previews show heat exposure before → after and the settle day.
- **Contract card.** Heat-scaled efficacy only where published; otherwise retain the existing "weather risk unavailable" state.
- **Journal + receipts.** Hot-day receipt names the count and any bloom result; move receipt shows heat exposure before → after; "first rain after drought" is a calm re-set of the drought gauge.
- **Season chart and recap.** Daily honey against hot days and drought severity; recap compares held, moved, fed and harvested-early hives using only published outcomes.
- **Empty state.** "No flowering crops yet. A heat event only matters at bloom."

## Data and server needs

- Typed apiary and field projections — the desk slice is `unknown` at the wire (`src/_elysia/app/src/protocol.ts:2742`) — with nectar-flow estimate, desiccation floor and drought severity.
- Per-crop anthesis heat threshold, today's peak and heat-kill result with a reason for below-threshold days.
- Heat exposure at a destination hive site and time-of-day gating for moves.
- Pollination efficacy factor only when published; otherwise explicit unavailable.
- Redaction: neighbour field/site ids stay behind the desk; show crop and site names.

## Accessibility

- Heat risk as icon + text + threshold number, never red alone; temperatures °C, rainfall mm, honey kg, currency.
- Forecast uncertainty as a range/band, never a bare point value; dome counter readable as text.
- Reduced motion: dome card does not pulse; heat shimmer optional and off by default.
- Keyboard: regime → dome → hive → dialog → confirm; 360 px stack with no horizontal overflow; Feed/Move/Harvest ≥44 px.
- Axe-clean with harvest dialog open; bloom heat row's name includes crop and threshold.

## Player mental model and learnability

- **Prerequisites:** heat and drought stress plants and bees; flowering is when pollination happens.
- **Likely misconception:** "hot, sunny weather is good for bees." Extreme heat at anthesis can blast pollen and dry nectar — the bloom heat row shows threshold and result.
- **First success:** shielding one hive and seeing its nectar hold while another falls.
- **Teaching order:** drought gauge → desiccation → hot-day counter → bloom threshold → contract risk → hedging.
- **Safe practice:** Practice mode with a mild regime; moves previewed with stress and reversible.

## Usability risks

- **Dome panic** - prevention: show what arming changes and what the player can still do; recovery: hedge card lists actions.
- **Below-threshold day blamed for loss** - prevention: row says "below threshold — no heat kill"; recovery: journal records actual cause.
- **Drought mistaken for zero nectar** - prevention: show desiccation floor and remaining flow.
- **Move disabled with no reason** - prevention: "heat stress 14:00–18:00 at the destination"; recovery: queue offers next cool window.
- **Floor read as zero** - prevention: show the floor value with "lowest flow"; recovery: chart separates floor days from no-bloom days.
- **Trust risk: contract efficacy invented** - prevention: use only published factor; recovery: honest unavailable state.

## Emotional experience and pacing

- **Before:** unease as the forecast climbs.
- **During:** focus and a little pressure as the counter rises.
- **After:** relief if hedged; fair, inspected loss if not.
- **Peak and ending:** dome breaking after a hedge; season chart. Remove helplessness — always a next action.

## Juice and feedback moments

- **Dome arms** (level 2): counter locks, sky tint deepens one step; reduced motion: text only; sound: dry wind, opt-in.
- **Bloom heat hit** (level 2): row stamps "blasted", pollination chip greys; reduced motion: static stamp; sound: none.
- **First rain after drought** (level 3, milestone): gauge eases, flow number climbs; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Counter, forecast bar or both for the hot-day threshold?
- How early should the dome be forecast for hedges to be meaningful?
- Should a below-threshold heat day still warn, and how loudly?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Regime visible with drought severity before hives committed.
- [ ] Heat dome shows counter and forecast uncertainty.
- [ ] Dry regime visibly reduces nectar with floor explained.
- [ ] Each flowering crop shows threshold and result with reason.
- [ ] Harvest reflects drought-depressed nectar.
- [ ] Dome counter is text, not an input; controls bounded with units.
- [ ] 360 px, no overflow, 44 px targets, axe-clean with harvest dialog open.

## Core dependencies (out of scope)

- Climate regime mutation, drought zeroing, flowering heat curves and calibrated extremes are engine-owned.
- Whether heat reaches apiary honey and pollination settlement is engine wiring; the UI shows published values or unavailable.
- Honey grade and settlement remain engine authority.
