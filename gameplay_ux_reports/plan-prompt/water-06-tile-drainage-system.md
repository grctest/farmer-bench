# Tile drainage system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-06-tile-drainage-system.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk has a Drainage card and the engine already publishes tile condition, effective drainage, outlet state and blowout per field, plus real install and repair tools, but the install design inputs are silently ignored, there is no waterlogging gauge, trafficability link, blowout banner or maintenance card.

## What the prompt asks for

- Install drainage with a clear price per acre and a validated design, then see the physical benefit.
- Waterlogging and trafficability visible before and after, with the field's own numbers.
- Maintenance taught: condition decays, the grid needs annual upkeep, and a blowout or blocked outlet cuts drainage hard.
- Repair as a real, priced work order with a visible recovery.
- The irrigation interaction explained: too much water in plus a blocked outlet equals a drowned field.
- Guided: a `Drainage` chip on wet field cards, a Drainage detail screen, suggestion cards, journal and inbox.
- Manual: the field `Drainage` tab, `repair_tile`, `manage_water_ops` for the outlet, Shop installation, and an entity picker.
- AI cockpit: a Drainage job view with installation, inspection, blowout and repair calls and their cash and water effects.
- Panels: drainage card summary, install wizard with a grid overlay and three validated inputs, waterlogging gauge, trafficability badge, blowout banner, maintenance card with `Pay`/`Defer`, empty state.
- Accessibility: keyboard path, words and icons for wetness and condition, units, a grid summary table, reduced motion, and tooltips for spacing, coefficient, blowout and trafficability.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drainage chip on wet field cards | no | no | no | Only a ponding hint when `pondedMm` is published (`field-desk.tsx:190-193`); the drainage card is desk-level (`water-desk.tsx:1143-1214`) |
| Drainage detail: installed, grid, condition, effective coefficient, outlet, maintenance | partial | partial | no | `water-desk.tsx:1143-1214` reads infrastructure assets (`366-373`) and record keys (`65-66`, `287-291`); `effectiveDrainageMmPerDay`, `tileConditionPct`, `waterwayConditionPct`, `outletBlocked` are published in the field block (`observe-views.ts:3009-3026`) but never read by the client |
| Install wizard with validated spacing/depth/coefficient | no | partial | no | `install_tile` accepts only fieldId and ignores `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition` (`field-work.ts:1381-1490`, ignored list `1409-1418`) |
| Price per acre, total, days before confirm | partial | partial | no | `tileInstallationCostCents` charges at submit (`tile-drainage.ts:143`; `field-work.ts:1436-1455`); the preview shows details only after dry-run |
| Waterlogging gauge with band and trafficability sentence | no | no | no | `pondDepthMmForField`, `drainedWaterloggingFactor`, `wetSpotPondingDays` exist (`tile-drainage.ts:275-359`) but no gauge is rendered |
| Trafficability badge used by the planner | partial | partial | no | `trafficable` is read in the field block (`observe-views.ts:2742`) and warns in the irrigation wizard (`irrigation-pass-wizard.tsx:185-207`); no drainage-linked `workable`/`soft`/`too wet` badge |
| Blowout banner with penalty and repair price | no | partial | no | `tileBlowout` is published (`observe-views.ts:3009-3026`); `repair_tile` (`infrastructure.ts:1002-1090`) appears only as a quick action (`water-desk.tsx:1307-1328`) |
| Maintenance card with Pay/Defer and consequence | no | partial | no | Annual tile and waterway upkeep is a Night charge (`tile-drainage.ts:661-675`, `748-780`); no card, no defer choice |
| Blocked outlet visible with an unblock action | partial | partial | no | `manage_water_ops` outlet/block/unblock (`water-operations.ts:698-763`); the desk shows an `outlet blocked` badge only if a record carries the field (`water-desk.tsx:1160-1164`), with no adjacent action |
| Storm-risk warning on a high-risk field | no | no | no | `stormTileBlowoutProbability` (`tile-drainage.ts:517-557`) is engine-only |
| Journal/inbox receipt | partial | partial | partial | Journal in localStorage (`language.ts:78-152`); inbox `SessionDetail.inbox` (`protocol.ts:1250-1254`) |
| AI drainage view with cash and water effects | no | no | partial | `drain_` maps to water (`decision-trace.ts:60`); `install_tile`/`repair_tile` fall to `other` (`decision-trace.ts:20-83`); raw transcript `RunDetail.tsx:553` |
| Empty state | yes | - | - | `water-desk.tsx:1146-1149` "No drainage records reported." |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The install design is a fiction today: the tool always installs `DEFAULT_TILE_SYSTEM` and returns the design keys as `ignoredArgs` (`field-work.ts:1409-1418`), so "spacing, depth, coefficient" cannot be chosen or validated.
- No price before commit: the per-acre rate x acres total is computed at submit (`tile-drainage.ts:143`; `field-work.ts:1436-1455`), and the wizard shows only the generic dry-run outcome.
- Field drainage facts exist but are unread: `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl` (`observe-views.ts:3009-3026`) never reach the Drainage card, which reads record keys and infrastructure assets instead.
- No waterlogging band or gauge: pond depth is a hint (`field-desk.tsx:190-193`), and the wetness words `dry`/`moist`/`waterlogged`/`ponded` do not exist.
- Trafficability is not tied to drainage in the UI; the field block publishes it (`observe-views.ts:2742`) and the engine computes the gain (`tile-drainage.ts:368-385`), but nothing says "drainage made this field workable".
- A blowout has no banner: `tileBlowout` is in the observation and `repair_tile` is one button among fourteen quick actions; the repair price is only known after opening the form.
- Maintenance is charged silently at Night (`tile-drainage.ts:748-780`); there is no due badge, no Pay/Defer, and no statement of what deferring does to condition and blowout risk.
- The outlet control readout (`observe-views.ts:635-649`, with its basis sentence) is in the environmental derived block but not surfaced.
- No storm warning even though storm-conditioned blowout probability exists (`tile-drainage.ts:517-557`).
- The irrigation-plus-blocked-outlet compounding is never stated; the two systems are shown in separate cards.

## Proposed UX

- **Drainage card per field (Water desk, Drainage section):** field chip, `Installed` yes/no, grid summary, condition %, effective mm/day, outlet `open`/`blocked` with `Unblock`, maintenance due with amount, and buttons `Install`, `Inspect`, `Repair`.
- **Install wizard:** field picker; three inputs (spacing, depth, coefficient) each with its valid range and a plain sentence; a field map with the proposed grid overlay; "40 acres x 950¢/acre = 38,000¢", days, and the expected relief sentence; confirm states the cash delta.
- **Waterlogging gauge:** a band (`dry`, `moist`, `waterlogged`, `ponded`) with a bar and a sentence about trafficability, read from pond depth and soil water.
- **Trafficability badge:** `workable`, `soft`, `too wet for machines` on the field card and in the planner, with a "because drainage" note after installation.
- **Blowout banner:** where, when, the coefficient drop, the repair price and `Repair now`.
- **Maintenance card:** `250¢/acre grid + 1,200¢/acre waterway` due each year with `Pay` and `Defer` (deferring shows the condition decline and blowout risk).
- **Outlet row:** state, `Block`/`Unblock`, and the controlled-retention setting with its basis sentence.
- **Storm warning:** an advisory chip on high-risk fields before the storm, never a certainty.
- Primary flow: wet field chip -> Drainage card -> Install wizard -> validated design -> price -> confirm -> field dries over days -> maintenance/blowout loop.

## Data and server needs

- Read per-field drainage from `context.fields` (`observe-views.ts:3009-3026`) instead of inferring from records; `TurnContext.fields` is `unknown[]` (`protocol.ts:1199`) and should be typed.
- Add a typed drainage block to `DeskViews` (`protocol.ts:931-962`) with per-field condition, effective coefficient, outlet state, ponding, maintenance cents and blowout probability.
- Surface `drainageRetention` from the environmental derived readout (`observe-views.ts:635-649`, `804-825`).
- Preview details for `install_tile` and `repair_tile` (`protocol.ts:1240-1248`): cost per acre, total, system, condition after, ignored args; dry-run details already flatten data (`preview-details.ts:17-75`).
- Route annual maintenance through the upkeep readout so a `Pay`/`Defer` action has a server counterpart (`complete_upkeep`/`defer_upkeep` exist in the tool schemas).
- Keep storm and blowout probabilities advisory, with basis and `settlementInput: false` like the freeze forecast (`observe-views.ts:2330-2352`).

## Accessibility

- Keyboard path through the field list, drainage card, wizard inputs and confirm; focus returns to the invoking field.
- Wetness and condition carry words and icons beside colour.
- Units on every number (`mm/day`, `¢/acre`, `acres`), with a table for the grid summary.
- Reduced motion: field drying is a value change, not an animation.
- Tooltips or glossary entries for "spacing", "coefficient", "blowout" and "trafficability"; `glossary.ts` has none today.

## Player mental model and learnability

- **Prerequisites:** a wet field delays planting and machines cannot work soft ground.
- **Likely misconception:** tile drainage makes a field dry all the time. It lowers the water table; irrigation and heavy rain still add water, and a blocked outlet undoes the relief.
- **First success:** install drainage on the first wet field and watch the waterlogging bar fall and the trafficability badge turn workable over the following days.
- **Teaching order:** the wet-field chip, the waterlogging gauge, the wizard's three inputs, maintenance, then outlet and blowout repair.
- **Safe practice:** the first proposal is a small field with a validated default design, so the student can confirm without guessing spacing and depth.

## Usability risks

- **Entering spacing, depth or coefficient outside the valid range** - prevention: allowed range and a reason for each input; recovery: the inline error keeps the other values and the map overlay.
- **Expecting the field to dry instantly** - prevention: the preview says it dries over the next days; recovery: the card shows the effective coefficient and daily progress.
- **Deferring maintenance without understanding the risk** - prevention: `Defer` shows the condition decline and blowout risk; recovery: pay later from the maintenance card.
- **Trusting a blowout repair when the waterway is silted** - prevention: the receipt checks the waterway; recovery: it offers `Schedule waterway maintenance`.
- **Reading the coefficient as the waterlogging percentage** - prevention: label it "drainage speed, mm/day" beside the wetness band; recovery: tooltip with both definitions.

## Emotional experience and pacing

- **Before:** frustration at a soggy field that keeps delaying work.
- **During:** satisfaction of laying a real grid and watching the map dry.
- **After:** pride in a maintained system, with a jolt of urgency at a blowout.
- **Peak and ending:** the field turning workable is the peak; the yearly maintenance receipt is the ending. Remove any feeling that a blowout is unexplained by showing the risk factors first.

## Juice and feedback moments

- **Install confirm** (level 2): the grid overlay solidifies on the field map and the waterlogging bar sinks; reduced motion: the bar jumps to the new value; sound: none.
- **Trafficability flips to workable** (level 1): the badge changes text and icon on the field card; reduced motion: same; sound: none.
- **Blowout** (level 2): the banner appears with the coefficient drop in amber, not alarm red; reduced motion: static banner; sound: none.
- **Maintenance paid** (level 1): the due badge clears and the receipt posts; reduced motion: same; sound: none.

## Open questions

- Do students read the coefficient as drainage speed, or confuse it with the waterlogging percentage?
- Is the per-acre price enough to judge whether a field is worth draining, or do they need a payback estimate?
- Does yearly maintenance feel like a fair ritual or an annoying tax?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can install drainage on a wet field and see it dry without reading JSON or a tool name.
- [ ] The install price per acre, total and days are previewed and confirmed.
- [ ] Invalid spacing, depth or coefficient is refused inline with the valid range.
- [ ] A second installation on the same field is refused clearly.
- [ ] Waterlogging and trafficability change after installation and are shown with numbers.
- [ ] Condition decay and annual maintenance are visible and posted once.
- [ ] A blowout cuts drainage visibly and can be repaired with the price shown first.
- [ ] A blocked outlet is visible with an unblock action.
- [ ] Irrigation plus blocked drainage compounds, and the UI says so.

## Core dependencies (out of scope)

- Drainage coefficients, condition decay, maintenance rates and blowout probability are engine calibration (`tile-drainage.ts:143-780`).
- The soil-water interaction between drainage and irrigation is engine math.
- Storm intensity and soil temperature come from the weather engine.
- The trafficability effect on machine work is engine rules (`tile-drainage.ts:368-385`); the UI reads the resulting status.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The install design is a fiction today: the tool always installs `DEFAULT_TILE_SYSTEM` and returns the design keys as `ignoredArgs` (`field-work.ts:1409-1418`), so "spacing, depth, coefficient" cannot be chosen or validated. - still open
  - No price before commit: the per-acre rate x acres total is computed at submit (`tile-drainage.ts:143`; `field-work.ts:1436-1455`), and the wizard shows only the generic dry-run outcome. - still open
  - Field drainage facts exist but are unread: `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl` (`observe-views.ts:3009-3026`) never reach the Drainage card, which reads record keys and infrastructure assets instead. - still open
  - No waterlogging band or gauge: pond depth is a hint (`field-desk.tsx:190-193`), and the wetness words `dry`/`moist`/`waterlogged`/`ponded` do not exist. - still open
  - Trafficability is not tied to drainage in the UI; the field block publishes it (`observe-views.ts:2742`) and the engine computes the gain (`tile-drainage.ts:368-385`), but nothing says "drainage made this field workable". - still open
  - A blowout has no banner: `tileBlowout` is in the observation and `repair_tile` is one button among fourteen quick actions; the repair price is only known after opening the form. - still open
  - Maintenance is charged silently at Night (`tile-drainage.ts:748-780`); there is no due badge, no Pay/Defer, and no statement of what deferring does to condition and blowout risk. - still open
  - The outlet control readout (`observe-views.ts:635-649`, with its basis sentence) is in the environmental derived block but not surfaced. - still open
  - No storm warning even though storm-conditioned blowout probability exists (`tile-drainage.ts:517-557`). - still open
  - The irrigation-plus-blocked-outlet compounding is never stated; the two systems are shown in separate cards. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
