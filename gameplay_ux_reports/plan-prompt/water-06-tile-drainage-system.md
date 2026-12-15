# Tile drainage system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-06-tile-drainage-system.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk already has a per-field drainage table with water-filled pore space, ponded depth, tile installed and condition, the effective mm/day, retention, outlet state and trafficability with its reason, plus a blowout badge, drainage records, infrastructure watch rows, and the `install_tile` / `repair_tile` / `get_drainage_status` / outlet block-unblock tools; but installation has no wizard and silently ignores spacing, depth and coefficient, there is no price-per-acre preview, no blowout banner with `Repair now`, no waterlogging band word, and annual maintenance is charged automatically rather than paid or deferred.

## What the prompt asks for

- Let a student install drainage with a clear price per acre and a validated design, then see the physical benefit.
- Make waterlogging and trafficability visible before and after, with the field's own numbers.
- Teach maintenance: condition decays, the grid needs annual upkeep, and a blowout or blocked outlet cuts drainage hard.
- Make repair a real, priced work order with a visible recovery.
- Explain the interaction with irrigation and setbacks: too much water in plus a blocked outlet equals a drowned field.
- Provide a drainage card, an install wizard with map overlay and three bounded inputs, a waterlogging gauge, a trafficability badge, a blowout banner, a maintenance card with `Pay` / `Defer`, and an empty state.
- Preview cost per acre, total, days, expected waterlogging reduction and the trafficability gain.
- End the wizard on a receipt with acres, spacing, depth, coefficient, price per acre, total and days.
- Warn on storm forecast, condition below 50%, maintenance overdue, blocked outlet and cold soil.
- Never hide that irrigation and drainage share soil water.
- Recover from invalid inputs, already tiled, blocked outlet, cold soil, insufficient cash and a silted waterway.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice a wet field | partial | partial | no | The desk table shows WFPS, ponded mm and trafficable/not with a reason (`water-desk.tsx:1770-1907`, `:1834-1841`, `:1887-1895`); no field chip and no waterlogging band word (explicitly not published, `:1901-1906`) |
| Design proposal with spacing, depth, coefficient | no | no | no | `install_tile` always uses `DEFAULT_TILE_SYSTEM` and returns supplied design keys as `ignoredArgs` (`field-work.ts:1421-1430`, `tile-drainage.ts:70-75`); bounds exist in the engine but are never reached from the tool (`tile-drainage.ts:84-140`) |
| Validated design with visible ranges | partial | partial | no | Engine bounds (`tile-drainage.ts:84-92`) and frozen-ground refusal (`field-work.ts:1414-1420`); the form has no min/max beside the labels because the values are ignored |
| Price per acre and total preview | partial | partial | no | Cost is acres × 95,000¢ (`field-work.ts:1448`, `tile-drainage.ts:143-157`); the deal summary has no `install_tile` case (`action-summary.ts:449-489`), so the price appears only in the dry-run details |
| Expected relief preview | no | no | no | No preview of waterlogging reduction or trafficability gain; the receipt carries `system`, `tileCondition` and `waterwayCondition` (`field-work.ts:1491-1498`) |
| Watch the field dry | partial | partial | no | Effective drainage mm/day and ponded depth are projected (`observe-views.ts:3630-3646`; `water-desk.tsx:1857-1871`); no before/after and no daily progress line |
| Annual maintenance | partial | partial | no | Charged automatically at Night on day 1 with a notice (`automation.ts:381-418`, `tile-drainage.ts:660-672`); no `Pay` / `Defer`, no consequence shown, no card |
| Outlet block/unblock | partial | partial | no | `manage_water_ops` outlet block/unblock (`registry/water-operations.ts:325-342`); the outlet cell is read-only text (`water-desk.tsx:1881-1886`) |
| Blowout visible, priced, repaired | partial | partial | no | A `tile blowout` badge (`water-desk.tsx:1846-1850`) and the `repair_tile` specialist (`infrastructure.ts:1044-1130`); no banner, no `Repair now`, no price before commit |
| Storm blowout risk visible | no | partial | no | `get_drainage_status` computes today's blowout probability per field (`infrastructure.ts:1014-1031`) from `stormTileBlowoutProbability`; the desk never shows it |
| Irrigation plus blocked drainage compounds | no | no | no | Both write soil water (`water-rights.ts:1835-1855`, `tile-drainage.ts:229-245`), but no surface explains the double hit |
| Receipt | partial | partial | no | Generic receipt with `*Cents` money lines (`action-dialog.tsx:883-934`) and detail rows (`outcome-banner.tsx:595-608`); no acres/spacing/depth/days receipt stage |
| Empty state | partial | partial | no | "No drainage records reported" (`water-desk.tsx:1909-1912`), not an install invitation |

## Gaps

- Installation is a one-shot magic button: it validates, charges and writes the grid in one call with no crew, days or work order (`field-work.ts:1438-1500`), and the design inputs the prompt wants are ignored (`:1422-1430`).
- The three design inputs have engine bounds but no caller path: `TILE_DESIGN_BOUNDS` and `validateTileSystem` are unreachable from `install_tile` (`tile-drainage.ts:84-140`, `field-work.ts:1421`).
- No install wizard, no map overlay, no per-acre readout that updates as inputs change, and no expected relief sentence (`water-desk.tsx:1770-1977` is a read-only table).
- The price is not on the confirm button or in "The deal": only the dry-run details and the receipt carry `costCents` (`action-summary.ts:449-489`, `action-dialog.tsx:905-934`).
- The waterlogging gauge does not exist as a band; the desk honestly says the engine publishes pore space and ponding, not a band word (`water-desk.tsx:1901-1906`). A band would have to come from the engine, not a UI threshold.
- Annual maintenance is compulsory: it posts on day 1 with a notice (`automation.ts:381-418`), and there is no `Defer`, no risk statement and no waterway maintenance action.
- A blowout is a badge, not an emergency: no coefficient-drop display ("12 → 1.8 mm/day"), no repair price, no `Repair now`, no waterway check after repair (`water-desk.tsx:1846-1850`, `infrastructure.ts:1044-1130`).
- The blocked outlet is visible as a word in a table cell (`water-desk.tsx:1881-1886`) but has no `Unblock` action there; the action lives in a separate specialist form (`registry/water-operations.ts:325-342`).
- No storm forecast or blowout probability on the desk; it is only inside `get_drainage_status` (`infrastructure.ts:1014-1031`).
- No explanation that irrigation and drainage share the same soil water, and no interaction warning.
- The field picker is a bare id list (`entity-options.ts:141-156`, `:176`), not a named picker with acres and a wetness band.
- No drainage-specific receipt stage and no days-remaining line for the dry-down.

## Proposed UX

- **Drainage card** in the Water & Energy desk, one row per field: `🌾 Field 4 · 61% wet · tile 84% · 10.1 mm/day · outlet open · too wet for machines`, sorted by risk (blowout, outlet blocked, low condition, high WFPS). A status word (`dry`, `moist`, `wet`, `ponded`) comes from the engine, never a client threshold.
- **Field sheet** (one layer down): the waterlogging gauge with a sentence (`ponded 4 mm - machines cannot work this field`), the trafficability badge, the tile summary (`15 m spacing, 1.1 m depth, 12 mm/day`), the effective coefficient with its derate breakdown, the outlet switch with `Block` / `Unblock`, condition with the decay line, last inspection and the maintenance due amount.
- **Install wizard** (three inputs on one screen): spacing, depth and coefficient with the catalog range beside each label and a unit chip; each defaults to the design for the field's soil; a live `40 ac × 95,000¢/acre = 3,800,000¢` readout; the map overlay with the proposed grid; the expected relief sentence labelled `expected`; a `days to workable` line.
- **Deal on the confirm button**: `40 acres - 95,000¢/acre - 3,800,000¢ - 6 days`.
- **Receipt**: acres, spacing, depth, coefficient, price per acre, total and days, with `View the system` / `Done`; a maintenance payment gets its own receipt with the year and the amount.
- **Maintenance card**: `Due year 3 · grid 250¢/acre + waterway 1,200¢/acre = 7,200¢` with `Pay` and `Defer`; Defer states the condition decline and the raised blowout risk.
- **Blowout banner**: `Tile blowout on Field 4 · effective drainage 12 → 1.8 mm/day · repair 140,000¢` and `Repair now`; after repair, a waterway check line with `Schedule waterway maintenance` when silted.
- Primary flow: wet field row → field sheet → `Install…` → three bounded inputs with the live per-acre price → overlay → confirm with the deal → receipt → the field dries over the following days, with the daily effective coefficient visible.

## Data and server needs

- Publish a waterlogging band word from the engine instead of deriving it in the UI; the current observation carries WFPS and ponded depth only (`observe-views.ts:3547-3560`).
- Add per-field `blowoutProbability`, `maintenanceDueCents`, `maintenanceDueYear`, `outletSetDay` and `repairCostCents` to the desk slice; `get_drainage_status` already computes all of them (`infrastructure.ts:995-1037`).
- Return an install quote (`acres`, `centsPerAcre`, `totalCents`, `days`, `system`) from `install_tile`, and accept the three design inputs through `validateTileSystem` (`tile-drainage.ts:84-140`).
- Wire the annual maintenance into a payable obligation or expose `Pay` / `Defer` (today it posts automatically, `automation.ts:381-418`).
- Project the effective coefficient before and after a blowout so the banner can show the drop (`tile-drainage.ts:185-203`).
- Give fields a player-facing label with acres and wetness for the picker (`entity-options.ts:141-156`).

## Accessibility

- Keyboard path: desk table row → field sheet → install wizard inputs (typed entry and steppers) → price readout → Confirm; Escape returns to the table with focus restored (`action-dialog.tsx:137`, `:215-228`).
- Wetness and condition use words and icons as well as colour; the trafficability badge already prints text (`water-desk.tsx:1887-1895`).
- Units on every number (`mm/day`, `¢/acre`, `acres`, `m`) with tabular figures.
- Reduced motion: the field drying is a value change, not an animation (`juice.ts:14-21`).
- Tooltips explain `spacing`, `coefficient`, `blowout` and `trafficability`.
- At 360 px the wizard and card are one column; inputs and `Repair now` keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a wet field delays planting and machines cannot work soft ground.
- **Likely misconception:** tile drainage makes the field dry all the time. It lowers the water table; irrigation and heavy rain still add water, and a blocked outlet undoes the relief.
- **First success:** install drainage on the first wet field and watch the waterlogging gauge fall and the trafficability badge turn workable over the following days.
- **Teaching order:** the wet-field chip → the waterlogging gauge → the install inputs → maintenance → outlet and blowout repair.
- **Safe practice:** the first proposal is a small field with a validated default design, so the student can confirm without guessing spacing and depth.

## Usability risks

- **Entering spacing, depth or coefficient outside the range** - prevention: the range beside each label and a plain-language reason for each input; recovery: an inline error keeps the other values and the overlay (today all three are ignored, `field-work.ts:1422-1430`).
- **Expecting the field to dry instantly** - prevention: the preview says the field dries over the next days; recovery: the field sheet shows the effective coefficient and the daily progress.
- **Deferring maintenance without understanding it** - prevention: `Defer` shows the condition decline and blowout risk; recovery: pay later from the maintenance card.
- **Trusting a blowout repair when the waterway is silted** - prevention: the repair receipt checks the waterway; recovery: it offers `Schedule waterway maintenance`.
- **A blocked outlet or cold soil with an invisible reason** - prevention: the card keeps `outlet blocked - drainage reduced 75%` and `soil below 2 °C` in text with the action one press away (`tile-drainage.ts:191-192`, `field-work.ts:1414-1420`).
- **The expected relief dressed as settled** - prevention: the preview says `expected` relief and the field sheet shows the measured drop each day; recovery: a days-remaining line explains a slower dry-down.

## Emotional experience and pacing

- **Before:** frustration at a soggy field that keeps delaying work.
- **During:** satisfaction of laying a real grid and watching the map dry.
- **After:** pride in a maintained system, with a jolt of urgency at a blowout.
- **Peak and ending:** the field turning workable is the peak; the yearly maintenance receipt is the ending. Remove any feeling that a blowout is unexplained.

## Juice and feedback moments

- **Install confirm** (level 2): the grid overlay solidifies on the field map and the waterlogging bar sinks; reduced motion: the bar jumps to the new value; sound: none.
- **Trafficability flips to workable** (level 1): the badge changes text and icon beside the field row; reduced motion: same; sound: none.
- **Blowout** (level 2): the banner appears with the coefficient drop in amber, not alarm red; reduced motion: static banner; sound: none.
- **Maintenance paid** (level 1): the due badge clears and the receipt posts; reduced motion: same; sound: none.

## Open questions

- Do students read the coefficient as drainage speed, or confuse it with the waterlogging percentage?
- Is the per-acre price enough to judge whether a field is worth draining, or is a payback estimate needed?
- Does the yearly maintenance cost feel like a fair ritual or an annoying tax?

## Acceptance criteria

- [ ] A student can install drainage on a wet field and see the field dry without reading JSON or a tool name.
- [ ] The install price per acre, total and days are previewed and confirmed.
- [ ] Invalid spacing, depth or coefficient is refused inline with the valid range.
- [ ] A second installation on the same field is refused clearly.
- [ ] Waterlogging and trafficability change after installation and are shown with numbers.
- [ ] Condition decay and annual maintenance are visible and posted once.
- [ ] A blowout cuts drainage visibly and can be repaired with a price shown first.
- [ ] A blocked outlet is visible with an unblock action.
- [ ] Irrigation plus blocked drainage compounds, and the UI says so.
- [ ] The result appears in the journal/inbox and a rejected action changes nothing.
- [ ] No raw tool name, JSON or field id appears on a player surface; the field is a labelled picker and ids live only in hover titles.
- [ ] Spacing, depth and coefficient are bounded with the valid range visible, unit-labelled and defaulted; a test names that an out-of-range value is refused inline without losing the other inputs.
- [ ] The install wizard ends on a receipt with the per-acre price, total and days; the deal line is on the confirm button.
- [ ] A blocked outlet or cold soil is refused with a visible reason and a next action; a test names the blocked-outlet case.
- [ ] At 360 px the wizard has no horizontal overflow, 44 px targets and axe is clean with the wizard and blowout banner open.

## Core dependencies (out of scope)

- Drainage coefficients, condition decay, maintenance rates and blowout probability are engine calibration (`tile-drainage.ts:84-140`, `:602-672`).
- The soil-water interaction between drainage and irrigation is engine math (`tile-drainage.ts:229-245`, `agronomy-field-weather.ts:312-328`).
- Storm intensity and soil temperature come from the weather engine (`infrastructure.ts:965-980`).
- Trafficability effect on machine work is engine rules; the UI reads the resulting status (`observe-views.ts:3560`).
- A waterlogging band word and line-level drainage state would be new engine observations, not UI derivations.
