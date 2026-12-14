# Nitrogen in a wet spring - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field projection already carries the nitrate pool, water-filled pore space, mineralization, denitrification and leaching, plus tile drainage, but Guided Farm reduces all of it to a unitless "N" gauge in Crop inputs; there is no flux list, no saturation chip, no balance receipt and no wet-spring note at application.

## What the prompt asks for

- A Nitrogen tab on the Field desk with the mineral-N pool, a saturation band and its reason.
- A flux list separating mineralization, denitrification, leaching and drainage removal, each signed and attributed to a day or spell.
- A balance receipt: added versus removed, ending in the measured pool change and an honest residual.
- The tile-drainage interaction with waterlogging and loss timing.
- A wet-spring timing note in the Fertilize wizard that says "retention not applied" when the engine does not pass it, never an implied discount.
- A wet-spell card, the N ledger in the season recap, and warnings for a long saturated spell, a high leaching rate and a pool below stage demand.
- Brief Manual forms with field pickers, product and rate; AI cockpit calls with flux deltas and rejected codes.
- Never hide which pathway removed N, the residual, or the fact that retention was unavailable rather than zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral-N pool card | partial | partial | no | `soilNitrateKgHa`, `soilAmmoniumKgHa`, `activeOrganicNKgHa` are projected (`observe-views.ts:2826-2840`); `nutrientGauges` picks nitrate as "N" and renders it with no unit and no target band (`input-plan.ts:104-124,204-254`, `crop-desk.tsx:340-386`) |
| Saturation chip | no | no | no | `waterFilledPoreSpace` and `pondDepthMm` are projected (`observe-views.ts:2925-2945`); no band, no reason, and no component reads them for N |
| Flux list (mineralized, denitrified, leached, drained) | no | no | no | `nitrogenProcessFlux` and `leachingKgHa` are projected (`observe-views.ts:3095-3125`); the nested flux object is not merged by the gauge helper (`input-plan.ts:34-45`) and no panel renders it |
| Balance receipt with residual | no | no | no | Uptake is projected (`observe-views.ts:3305-3312`); applied N lives only in work-order history; no residual is computed or shown |
| Drainage interaction | partial | partial | no | `tileInstalled`, `effectiveDrainageMmPerDay`, outlet and condition are projected (`observe-views.ts:3006-3021`); Water desk renders drainage records and assets (`water-desk.tsx:1145-1213`) but never beside N loss |
| Wet-spring retention note | no | partial | no | Fall-N booking returns `retentionFactor` and warnings (`work-order-planning.ts:370-420`, `registry-work-orders.ts:1631-1672`); the generic form shows raw details at best and no guided note exists |
| Wet spell card | no | no | no | No surface groups the saturated days, mm and loss by pathway |
| Season N ledger | no | no | no | `buildSeasonRecap` has no N or environment section (`season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No nitrogen surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The N gauge is misleadingly simple.** It shows nitrate alone as `N`, without `kg N/ha`, without distinguishing ammonium or organic N, and with `status` always unknown because no target band is projected. The player cannot tell a healthy pool from a starving one.
- **The loss pathways are invisible.** Denitrification and leaching are engine numbers in the field object that no hint pattern, stress chip or panel reads; the only alert is the waterlogging warning (`observe-alerts.ts:1153`), which names WFPS but not kg of N lost.
- **No saturation state.** `waterFilledPoreSpace` is a 0-1 number in the payload with no band or plain-language explanation.
- **No receipt, no residual.** The player can never answer "where did my fertilizer go?" with the UI; the N balance is an engine concept only.
- **Drainage is in another room.** Tile capacity lives on the Water desk; the Nitrogen tab that needs it does not exist.
- **Retention is hidden inside a booking.** The fall-N retention factor is a detail of the order response; nothing at application time says whether it was applied.
- **The recap teaches nothing about timing.** It shows money and score, not the application-versus-loss story.

## Proposed UX

- **Nitrogen tab in the Field desk detail**, one card with three stacked sections, not three panels:
  - **Pool header:** `Mineral N 61 kg N/ha` large and tabular, a saturation chip `Saturated - 92% pore space` (icon plus word), and a reason line `18 mm standing; tiles draining 6 mm/day`. A sparkline of the last days if the server publishes a series, otherwise omitted with `history not published`.
  - **Flux list:** four rows - `Mineralized +3.2`, `Denitrified -4.1`, `Leached -7.8`, `Drained -6.0` - each `kg N/ha`, signed, with an icon and the cause (`wet spell, days 108-110`), and a total line. Unpublished rows read `not published`, never `0`.
  - **Receipt:** two columns, `Added` (fertilizer, mineralization) and `Removed` (uptake, export, denitrification, leaching), then `Pool change` and `Residual 4 kg N/ha` with a plain `within tolerance` or `does not close` tag.
- **Fertilize wizard timing note:** before the rate field, a line `Wet spring: retention not applied at completion` when the fall-N check returned no retention, or `Retention 0.72 applied` with its basis when it did. The preview shows product, nutrient units, cost and the expected pool change labelled `estimate`.
- **Wet spell card** in the journal: `Wet spell, days 108-111. 52 mm. Peak saturation 94%. N lost: 4.1 denitrified, 7.8 leached.`
- **Drainage row** in the same tab: `Tiles: 6 mm/day · condition 78% · outlet free`, with `not tiled` rather than a zero.
- **Warnings as a single watch line** at the top of the tab, one at a time: `Saturated 3 days - losses are running`, `Pool below the flowering demand`.
- **Empty state:** `No nitrogen fluxes recorded yet. Warm, wet days will start the ledger.` with a link to the field.

## Data and server needs

- A bounded `desks.nitrogen` or an `nitrogen` sub-object per field carrying the pool (nitrate, ammonium, organic), the saturation band and reason, a day-bounded flux series, applied/uptake/export totals, pool change and residual. The raw values exist at `observe-views.ts:2826-2840,2925-2945,3095-3125,3305-3312`; the residual and history need a projection.
- Project the denitrification onset band from the engine constant used in the alert (`observe-alerts.ts:1153`) instead of hard-coding a UI threshold.
- Surface the fall-N retention decision (factor, warnings, basis) in the fertilize preview details; `registry-work-orders.ts:1631-1672` already computes it.
- Add drainage to the same field projection beside N - the values at `observe-views.ts:3006-3021` are already there.
- Keep `redactSeeds` unchanged (`observation.ts:69`).

## Accessibility

- Keyboard path: Field desk -> Nitrogen tab -> flux row -> Fertilize wizard -> confirm.
- Pathways use an icon plus a word (`denitrified`, `leached`), never colour alone; gains and losses use a `+`/`-` sign as well as colour.
- Every N figure carries `kg N/ha`; the pool, receipt and journal share the unit and tabular figures.
- Reduced motion: the pool trend and receipt render statically; count-ups snap to the final value.
- Plain copy: "denitrification" is first explained as "nitrate lost to the air in saturated soil" and "leaching" as "nitrate washed below the roots".

## Player mental model and learnability

- **Prerequisites:** nitrogen feeds the crop, water moves through soil, and drainage removes water.
- **Likely misconception:** applied N stays until the crop uses it. The wet spell card shows the same field before and after saturation, split by pathway, so the pool is visibly leaky.
- **First success:** reading the receipt after a wet spell and seeing that mineralization added N while leaching removed more.
- **Teaching order:** pool -> mineralization -> saturation -> denitrification and leaching -> drainage -> timing -> the receipt.
- **Safe practice:** Practice mode; applications are previewed, and the first wet-spring loss is replayed rather than punished.

## Usability risks

- **"More fertilizer" is assumed to always help** - prevention: the receipt shows what leaves after application and the timing note warns about a wet spring; recovery: the N ledger compares the season's applications with the pool.
- **The pool number is trusted as exact** - prevention: label it `engine estimate` and show its inputs; recovery: the soil-test history shows the variation.
- **Leaching is blamed on drainage alone** - prevention: the flux list separates denitrification from leaching and shows drainage volume beside both; recovery: the wet spell card replays the sequence.
- **Trust risk:** a retention discount could be implied when the engine did not apply it - prevention: the note says `not applied` explicitly; recovery: the receipt shows no retention line.

## Emotional experience and pacing

- **Before:** watchful - the forecast is wet and the pool matters.
- **During:** concentration while choosing between applying now and waiting for a dry window.
- **After:** clarity from the receipt, whether the news is good or bad.
- **Peak and ending:** the peak is the wet spell resolving and the receipt balancing; the ending is the season N ledger. Remove the feeling of a silent drain: every loss is named.

## Juice and feedback moments

- **Wet spell ends** (level 2): the saturation chip steps down and the loss rows settle; reduced motion: final rows only; sound: a soft water fade, opt-in.
- **Receipt balances** (level 2): the residual line settles with a small tick when it is within tolerance; reduced motion: static tick; sound: one neutral click, opt-in.
- **Application completes** (level 3, milestone): the pool counts to its new value and the receipt gains an `Added` row; reduced motion: final figures; sound: a spreader pass, opt-in.

## Open questions

- Does the residual teach more in kg or as a percent of applied N?
- Should the wet-spring note ever block an application, or only advise?
- How much drainage detail is useful before the Nitrogen tab becomes an engineering screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pool card shows mineral N and saturation before any application.
- [ ] A saturated spell visibly removes N, split into denitrification and leaching.
- [ ] Tile drainage is shown as an influence on saturation and loss timing.
- [ ] The balance receipt reconciles applied, uptake, export and losses against the pool change, residual included.
- [ ] The wet-spring retention state is shown honestly, including `not applied` when the engine does not pass it.
- [ ] Any N flux the engine does not publish shows an unavailable state rather than a zero.

## Core dependencies (out of scope)

- Mineralization, denitrification, nitrate leaching and the nutrient mass balance are engine systems; the UI reads their values and never recomputes them.
- Tile drainage volume and its effect on saturation remain engine authority.
- Wet-spring retention application at fertilizer completion is an engine wiring concern; the UI reports its state.
- Crop uptake and yield settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The N gauge is misleadingly simple.** It shows nitrate alone as `N`, without `kg N/ha`, without distinguishing ammonium or organic N, and with `status` always unknown because no target band is projected. The player cannot tell a healthy pool from a starving one.
  - **The loss pathways are invisible.** Denitrification and leaching are engine numbers in the field object that no hint pattern, stress chip or panel reads; the only alert is the waterlogging warning (`observe-alerts.ts:1153`), which names WFPS but not kg of N lost.
  - **No saturation state.** `waterFilledPoreSpace` is a 0-1 number in the payload with no band or plain-language explanation.
  - **No receipt, no residual.** The player can never answer "where did my fertilizer go?" with the UI; the N balance is an engine concept only.
  - **Drainage is in another room.** Tile capacity lives on the Water desk; the Nitrogen tab that needs it does not exist.
  - **Retention is hidden inside a booking.** The fall-N retention factor is a detail of the order response; nothing at application time says whether it was applied.
  - **The recap teaches nothing about timing.** It shows money and score, not the application-versus-loss story.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
