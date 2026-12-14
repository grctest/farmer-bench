# Grape vineyard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/19-grape-vineyard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk lists vineyard blocks with a block plan, vintage table, window alerts and fruit-lot cards, but the training-system decision that defines a vineyard is never presented, and the three-year wait, wrap-around prune dial, 0.07 biennial dip, structure ledger and lien gate have no surface.

## What the prompt asks for

- Lay out the block: acres, training system, age, load against 70%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- Probe the weak points: a prune outside 345-60, a thin outside 110-170, an overload, a frost night, a bearing year skipped, a training factor claimed but not consumed, a lien or a relabel.
- See the first mark: the stamp, the load, the record, the `FRUIT-<fieldId>-<year>` lot, structure condition, the ledger line.
- Watch it build: ×0.85 unpruned, the overload term, the mild 0.07 biennial correction, the training yield factor and the age term inside the clamp.
- Trace the reach: structure NAV, owner hours, other blocks, the fruit lot, liens, the next use of the field.
- Carry it over: stamps, history capped at four, age, condition, resale and an unharvested year.
- Hear it in time: overdue prune or thin, the expected window, next open day, a severity step after 30 late days, the enabling tool.
- Repair at a price: prune, thin, harvest, sell, repair or remove once, with no free restoration.
- Meet the gate: refused grades stay refused, liens stop sales, disposal costs money.
- Square the ledger: each care, harvest, sale and removal line once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vineyard card: training badge, juvenile line, load/70%, chill/700, structure condition | partial | partial | no | Block plan `perennial-plan.ts:128-335`; header badges `perennial-desk.tsx:248-255` |
| Trellis comparison at establishment | no | partial | no | Factors `perennial-blocks.ts:243-253`; establish tool `perennial-blocks.ts:141-236`; no Guided entry `action-catalog.ts:42-949` |
| Season dial: prune 345-60 wrap, thin 110-170, today marker, days late | no | no | no | Profile `perennial-blocks.ts:134-137`; `windowAlerts` cannot represent a wrap `perennial-plan.ts:394-428` |
| Yield slots with advisory entries excluded from the mean | partial | partial | no | Vintage table `perennial-plan.ts:337-363`; engine exclusion `perennial-blocks.ts:1501-1504` |
| Fruit-lot card: grade, pounds, book value, lien, buyer reply | partial | partial | no | Lot cards `perennial-desk.tsx:466-500`; lien guard `perennial-blocks.ts:1192-1195` |
| Structure ledger: condition, resale basis, release on removal | no | partial | no | Structure record `perennial-blocks.ts:481-488`; removal salvage `perennial-blocks.ts:1386-1466`; structure repair tool `machinery-repair.ts:500` |
| Harvest / sell / remove gate | partial | partial | no | Tools `perennial-blocks.ts:337-456`; Guided catalog has no perennial actions |
| Training factor visible in the harvest | no | no | no | Applied `perennial-blocks.ts:1011-1013`; reported `perennial-blocks.ts:582-583`; no UI reads it |
| Overdue prune/thin alerts with severity and next open day | partial | partial | no | Engine alerts `perennial-blocks.ts:1649-1786`; generic list `journal-panel.tsx:346-362` |
| Owner-hour capacity card | no | partial | no | `PERENNIAL_OWNER_HOURS` `perennial-blocks.ts:31-33`; gate `perennial-blocks.ts:42-64` |
| Empty state naming the three-year wait | no | no | no | "No blocks match." `perennial-desk.tsx:265-267` |

## Gaps

- Training system is the vineyard's identity - pergola 1.15 yield / 1.18 cost against spur-pruned 0.96 / 0.92 (`perennial-blocks.ts:243-253`) - and it appears nowhere: not on the block card, not in the establish flow (Manual-only), and not in the harvest ticket, even though `get_perennial_status` reports `trainingSystemYieldFactor` and `trainingSystemCostFactor` (`perennial-blocks.ts:582-583`). The prompt's "check that it was actually applied" is currently impossible for a player.
- The three-year wait and horizon note are absent. `perennialBlockView` computes `yearsToBearing` and `bearsWithinHorizon` against a one-year horizon (`perennial-blocks.ts:1528-1603`), and `perennialPaybackAlerts` warns that a new block cannot repay inside the scored year (`observe-alerts.ts:1033-1064`), but the desk shows neither.
- The wrap-around prune window 345-60 is not drawable and can be misread: `windowAlerts` treats a `345-60` span as start 345 with due day 60 (`perennial-plan.ts:403-421`) and has no today marker or days-late. The engine prune alert already carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`).
- The 0.07 biennial dip, ×0.85 penalty and overload term are computed (`perennial-blocks.ts:1487-1509`) but never attributed; the vintage table cannot tell a real harvest from an advisory or skipped marker (`perennial-plan.ts:337-363`), so the "mild correction" reads as noise.
- Structure condition, resale and repair are missing from the block card. The `PERENNIAL-<fieldId>` structure is a plain `structure` record filtered out by the desk's kind-only match (`perennial-desk.tsx:107-109`), and `repair_structure` is Manual-only (`machinery-repair.ts:500`).
- The lien gate and `QUALITY_REFUSED` only appear after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`); the fruit-lot card does not show a lien chip or a likely-refusal state.
- Owner hours 4/2/2/3/2 are charged (`perennial-blocks.ts:31-87`) with no capacity readout, so `OWNER_HOURS_EXCEEDED` is a surprise.
- The desk's records come from a generic state walk with fourteen scalar fields per record and duplicate ids collapsed (`records.ts:125,149-165,199-216`); the computed block view is a nested object that `liveMetricsFor` cannot flatten (`record-context.ts:37-64`), so two grape blocks can fold together and the load target never shows.

## Proposed UX

- **Entry:** Office -> Perennials tab -> Vineyard block card. The row shows `grape · pergola · bearing in 1 yr · load 64% of 70`.
- **Vineyard card:** training-system badge with a one-line trade-off ("pergola: +15% yield, +18% establishment"), juvenile pennant, load bar against 70%, chill hours toward 700, structure condition and resale, lien chip.
- **Establish dialog:** crop, acres, training system as two cards with yield and cost factors side by side, the 2,200,000 ¢/acre base cost, owner hours, the three-year bearing line, and the horizon note. The chosen factors are stamped into the confirm summary.
- **Season dial:** a circle or ribbon showing prune 345-60 across the new year and thin 110-170, with today's marker, "days late" and the next open day; text reads "open day 345 through day 60".
- **Care panel:** prune and thin buttons with per-acre cost, owner hours and the expected factor swing, labelled `Estimate`.
- **Yield slots:** four rows with year, score, `advisory` / `skipped` markers greyed and excluded, and the mean shown beside them.
- **Structure ledger:** condition, resale basis, the repair cost and "removal would release X to NAV"; the removal button opens a confirmation with that number.
- **Fruit-lot card:** grade, pounds, book value, lien chip with the holder, buyer reply and `Sell` / `Dispose`; a refusal names the outlet that could still take it.
- **Primary flow:** establish with pergola after comparing -> prune in the wrap window -> thin to 70% -> year 3 harvest -> lot with a lien -> clear the lien -> sell -> the structure ledger and yield slots carry into next year.

## Data and server needs

- Project `perennialBlockView` (`perennial-blocks.ts:1528-1603`) into `TurnContext.fields` as flat scalars, not a nested object (`observability.ts:577-589`).
- Surface `perennialBlockAlerts` with window, next open day, severity and enabling tool on the block card (`perennial-blocks.ts:1649-1786`).
- Expose the `PERENNIAL-<fieldId>` structure record beside the block (`perennial-blocks.ts:481-488`).
- Carry `trainingSystemYieldFactor` and `trainingSystemCostFactor` from `get_perennial_status` into the harvest preview and the block card (`perennial-blocks.ts:582-583`).
- Publish yield-history entries with `advisory` and `skipped` flags (`perennial-blocks.ts:912-965`).
- Keep training factors, owner-hour cap and care windows engine truth; the UI never recomputes them.

## Accessibility

- Keyboard path: Perennials tab -> block -> care action -> Review -> confirm; the dial is operable with arrow keys and reads its window aloud.
- Load, chill hours, pounds and dollars are `tabular-nums` with units; the juvenile state is icon plus words.
- The wrap window is drawn as one continuous dial, never colour alone; frost does not flash.
- Reduced motion: the structure-value trace is static; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** vines are woody perennials, training shapes the plant, and pruning and thinning set the crop.
- **Likely misconception:** "the training system is a cosmetic skin." The establish dialog shows the pergola and spur-pruned yield and cost factors as a real trade-off.
- **First success:** choosing a system and finishing the first prune and thin inside their windows.
- **Teaching order:** training choice -> season dial -> prune -> thin -> load -> first crop -> lot -> lien -> structure.
- **Safe practice:** the practice block; the comparison is previewed and the horizon note stays visible.

## Usability risks

- **Training is picked for looks** - prevention: the comparison shows both yield and cost factors before commitment; recovery: the block card repeats the trade-off later.
- **The wrapping prune window is missed** - prevention: the dial shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Crop load is mistaken for a score** - prevention: "target 70%" with the overload direction spelled out; recovery: thinning eases the bar with the grade effect shown.
- **Trust risk: structure resale is mistaken for cash** - prevention: it is labelled NAV; recovery: the removal ticket shows the resale basis.

## Emotional experience and pacing

- **Before:** the pleasure of planning a long-lived planting.
- **During:** deliberate, hands-on vine work across two seasons.
- **After:** quiet pride in a mature vineyard; a wince at a missed window.
- **Peak and ending:** the first bearing crop is the peak; selling or removing the block is the ending. Remove the feeling that the training choice was a coin flip.

## Juice and feedback moments

- **Trellis goes in** (level 2): the rows draw in the chosen style and the structure value posts; reduced motion: static rows; sound: a wooden tap, opt-in.
- **Load eased by thinning** (level 1): the bar steps toward 70% and the overdue chip clears; reduced motion: final bar; sound: none.
- **First bearing crop** (level 3): the lot card opens with its grade and the training payoff is visible; reduced motion: static lot; sound: a warm low chime, opt-in.

## Open questions

- Can the training system ever be changed, or is it a permanent identity of the block?
- Should the vineyard hint at a future wine enterprise, or stay strictly a fruit lot?
- Is the 0.07 biennial dip worth surfacing, or does it only confuse?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] Both training systems show their yield and cost factors before commitment.
- [ ] The wrap-around prune window is reachable and readable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield slots and structure value survive the year boundary.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Training-system factors, owner-hour capacity and care windows are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Training system is the vineyard's identity - pergola 1.15 yield / 1.18 cost against spur-pruned 0.96 / 0.92 (`perennial-blocks.ts:243-253`) - and it appears nowhere: not on the block card, not in the establish flow (Manual-only), and not in the harvest ticket, even though `get_perennial_status` reports `trainingSystemYieldFactor` and `trainingSystemCostFactor` (`perennial-blocks.ts:582-583`). The prompt's "check that it was actually applied" is currently impossible for a player.
  - The three-year wait and horizon note are absent. `perennialBlockView` computes `yearsToBearing` and `bearsWithinHorizon` against a one-year horizon (`perennial-blocks.ts:1528-1603`), and `perennialPaybackAlerts` warns that a new block cannot repay inside the scored year (`observe-alerts.ts:1033-1064`), but the desk shows neither.
  - The wrap-around prune window 345-60 is not drawable and can be misread: `windowAlerts` treats a `345-60` span as start 345 with due day 60 (`perennial-plan.ts:403-421`) and has no today marker or days-late. The engine prune alert already carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`).
  - The 0.07 biennial dip, ×0.85 penalty and overload term are computed (`perennial-blocks.ts:1487-1509`) but never attributed; the vintage table cannot tell a real harvest from an advisory or skipped marker (`perennial-plan.ts:337-363`), so the "mild correction" reads as noise.
  - Structure condition, resale and repair are missing from the block card. The `PERENNIAL-<fieldId>` structure is a plain `structure` record filtered out by the desk's kind-only match (`perennial-desk.tsx:107-109`), and `repair_structure` is Manual-only (`machinery-repair.ts:500`).
  - The lien gate and `QUALITY_REFUSED` only appear after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`); the fruit-lot card does not show a lien chip or a likely-refusal state.
  - Owner hours 4/2/2/3/2 are charged (`perennial-blocks.ts:31-87`) with no capacity readout, so `OWNER_HOURS_EXCEEDED` is a surprise.
  - The desk's records come from a generic state walk with fourteen scalar fields per record and duplicate ids collapsed (`records.ts:125,149-165,199-216`); the computed block view is a nested object that `liveMetricsFor` cannot flatten (`record-context.ts:37-64`), so two grape blocks can fold together and the load target never shows.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
