# 16-row planter - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-15-planter-16row.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the 16-row plants through the same Guided `plant` chore as the 8-row and shares the full machinery dossier (condition, fuel, power check, delivery window, service, calibration, repair, auction), but nothing in the dashboard expresses scale: `acres_per_hour` is published in the catalog and reaches the client in `DealerMachineView` yet no frontend code reads it, there is no coverage forecast, no multi-field block board, no T2 explanation on the dealer row and no breakdown-exposure estimate, and the 21-day lead is a number on the shop row and a delivery window on the dossier that is never compared with the planting window. Since the previous report the shop compare sheet gained cash-after and delivery columns (`shop-dialog.tsx:447-575`) and the crop-season wizard now previews the planting window and plant-back (`crop-season-wizard.tsx:47-104`), but the planning gap is unchanged.

## What the prompt asks for

- Scale made tangible: 9 ac/h versus 5 ac/h, with acres covered per day and window days saved visible.
- The 21-day lead and T2 requirement as a real planning constraint with a delivery tracker.
- The risk of a wide, fast implement made visible: a breakdown late in the window strands more acres.
- Calibration, tractor matching, seed supply and trafficability kept as first-class checks.
- The per-acre economics that justify the bigger machine: cost per acre, window risk, expected return.
- Every pass traceable to stands across the full 12.2 m swath.
- Guided Farm: a Big window card, a multi-field Planting Wizard, a Breakdown exposure warning and a stand-check card.
- Manual: the T2 planter with tier badge, `plant` work order, calibration, factory options, 150 hp matching, repair and lay-up.
- AI cockpit: a multi-field planting job view with acres/day, window countdown, downtime, stands and cost per acre, for comparing a careful model against a greedy one.
- T2 gating explained in plain language, not silently disabled.
- Block-level preview and receipt, per-field split, skipped fields kept with a reason, and no double-planting on retry.
- Accessibility: move-up/down as well as drag, words-plus-icons coverage verdict, reduced motion, real tables, 360 px layout, axe-clean wizard.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Big window card when ready acres exceed capacity | no | no | no | No coverage card; the nearest-deadline pin can show a `planting_window` kind with its days (`GameScreen.tsx:864-886`) but carries no acres or capacity |
| Multi-field block board with order | partial | partial | no | The plan tray batches chores into rounds with move up/down (`plan-tray.tsx:36-127`); `plant` is one field per call (`action-catalog.ts:158-167`); no board with acres, window days and order |
| Coverage forecast: acres/day versus remaining window | no | no | no | `acres_per_hour` is in the catalog (`equipment.json:123`) and in `DealerMachineView.acresPerHour` (`protocol.ts:3379`), but no `_astro` source reads `acresPerHour` (grep) |
| Breakdown exposure with stranded acres | partial | partial | no | Condition gauge, out-of-service badge and repair days on the dossier (`equipment-desk.tsx:1429-1483`); service marker (`equipment-desk.tsx:1610-1654`); no stranded-acres estimate or repair-versus-contractor choice |
| Planting Wizard with block total and per-field split | no | no | no | Generic per-action dialog with Details/Review/Receipt stages (`action-dialog.tsx:471-505`), preview (`:506-588`), no block aggregate |
| Stand check per field and per zone (headland versus middle) | partial | partial | no | Stand & replant card (`field-stand-card.tsx:426-622`); Zone board table with stage, GDD, quality and nutrient per zone (`field-desk.tsx:726-839`) but no emerged population per zone |
| T2 requirement explained, not silently disabled | partial | partial | no | Tier badge only on the dealer row (`shop-dialog.tsx:146-148`); `DealerMachineView` has no qualification field (`protocol.ts:3370-3389`); engine `TIER_NOT_QUALIFIED` (`src/farmbench/tools/registry/machinery.ts:853-865`, `:1703-1715`) and the rule (`equipment-acquisition.ts:30-50`) |
| 21-day lead visible before purchase and tracked after | partial | partial | no | Catalog lead (`equipment.json:137`); dealer row and compare delivery (`shop-dialog.tsx:169-173`, `:493-495`); delivery window on the dossier (`equipment-desk.tsx:1578-1608`); no comparison with the planting window |
| Scale comparison against the 8-row | partial | partial | no | Dealer rows list each machine with tier, hp, width and price (`shop-dialog.tsx:139-174`); the compare sheet is new/used/lease for one machine with cash after (`:447-575`); no cost per acre or window days saved |
| Calibration penalty applied across all acres | partial | partial | no | Calibration board with due day, overdue tone, consequence and Calibrate (`equipment-desk.tsx:1656-1748`); planter consequence (`machine-dossier.ts:437-438`); engine applies a depth-gauge factor to the seedbed (`crop-operations.ts:1864-1878`); no block-level stand penalty |
| Seed shortage mid-block recovery | partial | partial | no | Seed inventory resolution in the planting order (`registry-work-order-planting.ts:445-499`); the UI surfaces a generic error, not a buy-seed step |
| Skilled operator and delegated block | partial | partial | no | Worker picker shows certs, skill, fatigue and disabled reasons (`entity-options.ts:50-120`); fatigue/coverage logic in `crew-plan.ts:582-655`; no block delegation |
| AI multi-field planting job view | no | no | partial | Generic transcript and decision trace (`RunDetail.tsx:594-668`; `decision-trace-panel.tsx:190-410`); no multi-field steps, downtime or cost per acre |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No coverage math anywhere. The catalog publishes 9 ac/h and 12.2 m (`equipment.json:113-140`) and the client receives them (`protocol.ts:3377-3380`), but no view multiplies by working hours or compares with ready acres and window days; there is no on-pace/behind/ahead verdict and no range.
- No block planning. `plant` is one field per call (`action-catalog.ts:158-167`) and the plan tray batches chores, not fields (`plan-tray.tsx:36-127`); there is no way to order several fields by window days.
- No breakdown exposure. The dossier shows condition, service and repair days (`equipment-desk.tsx:1429-1483`, `:1610-1654`), but nothing converts a 4-day repair into stranded acres or offers contractor cover.
- The T2 gate is a badge plus an engine refusal. The dealer row prints the raw tier token (`shop-dialog.tsx:146-148`) with no requirement, no training path and no link to the `train-worker` action that exists in the People tab (`shop-dialog.tsx:673-675`); the rule is certification or a qualified worker (`equipment-acquisition.ts:30-50`) and the refusal is `TIER_NOT_QUALIFIED`, whose payload already names `manage_workforce` and `equipment_training` (`src/farmbench/tools/registry/machinery.ts:853-865`) but is never surfaced on the shop row.
- Lead time is shown as a fact, not a planning risk: the dealer row says "21 day lead" (`shop-dialog.tsx:169-173`), the compare sheet repeats it (`:493-495`) and the dossier draws a delivery window (`equipment-desk.tsx:1578-1608`), but none compares the 21 days with the remaining planting window.
- No block preview or per-field split. The generic dialog aggregates nothing (`action-dialog.tsx:471-588`).
- Population and depth are multipliers, not agronomic values. `populationFactor` (0.5-1.5) and `planterDepthIn` (0-12 in) live under More options (`action-fields.ts:540-564`) and neither shows the crop's plan seeding rate nor a per-field split beside the control.
- The stand check is field-level, not swath-level. The Zone board has strip rows and stage/GDD/quality (`field-desk.tsx:726-839`) but not emerged population per zone, so headland versus middle cannot be compared.
- No scale economics: the compare sheet shows new/used/lease prices and cash after (`shop-dialog.tsx:447-575`), not cost per acre, annual capacity or window days saved.
- Calibration penalties are not aggregated across a block; the board is per machine (`equipment-desk.tsx:1656-1748`).
- A skipped field has no block to stay visible in; a seed shortage collapses into a generic error.
- No block receipt and no post-season actual acres/day to recalibrate the forecast; the receipt is per call (`action-dialog.tsx:1043-1099`).
- AI cockpit has no multi-field view, downtime markers or per-field stands.
- (new) Depth is entered in inches for planting (`action-fields.ts:558-563`) but in centimetres for tillage (`registry-work-orders.ts:418-438`), so the same machine family asks for different units with no conversion shown.
- (new) `waterVolumeLPerAc` is bounded 20-400 engine-side (`registry-work-orders.ts:2112-2133`) while the form advertises `min: 0` (`action-fields.ts:567-572`), so an invalid low value is only refused at submit.

## Proposed UX

- **Big window card** (Guided): ready acres, the 16-row's acres/day with its assumptions (condition, weather, hours), window days left, and a verdict `On pace / Behind / Ahead` with a ± range. One primary `Plan a block`.
- **Multi-field planting board:** one row per ready field with acres, crop, window days left, trafficability and seed on hand; a `plant next` order with move-up/down as well as drag; totals at the bottom.
- **Coverage strip:** acres/day at 9 ac/h adjusted by condition and weather versus remaining acres and days, with the assumptions in words.
- **Risk card:** condition, service hours, estimated repair days, stranded acres, and two actions: `Service now` or `Block policy: continue with contractor`.
- **Block Planting Wizard:** shared crop, seed, population and depth with per-field overrides and a per-field split table; tractor picker filtered to 150 hp+; the preview aggregates acres, seed, hours, diesel, cost, expected stand and window days consumed.
- **T2 shop card:** keeps the machine visible with "Needs T2: equipment training. Certify a worker in People or hire a qualified operator" instead of a bare tier token.
- **Delivery warning:** "21-day lead: ordered today, the planter arrives day X, after this window closes" with the 8-row or contractor alternative.
- **Block run:** a running queue with per-field progress, a skipped field kept with its reason, and a receipt listing each field's acres and stand, window days left, and stopped fields with reasons, plus `Continue the block`.
- **Stand check:** per-zone emerged population across the swath, headland versus middle, with a table alternative.
- Primary flow: window card -> block board -> order -> wizard -> preview with risk note -> run -> per-field receipt -> service before the next block.

## Data and server needs

- Compute coverage from catalog `acres_per_hour` and `working_width_m`, a condition factor, the work-window state (`work-window.ts:58-118`), remaining acres and the planting deadline (`GameScreen.tsx:864-886` is the only deadline surface).
- Add a multi-field block plan: either a UI loop over `plant` with persisted queue state, or an engine block order. The single-field tool and the plan rounds (`plan-tray.tsx:36-127`) are the constraint today.
- Project the T2 requirement and qualification path into the shop row and action reason (`equipment-acquisition.ts:30-50`).
- Project repair downtime and a stranded-acres estimate for the risk card; repair time already exists on the dossier (`equipment-desk.tsx:1468-1475`).
- Project seed on hand per field and the per-field split from seed rate and acres.
- Project per-zone stand (emerged population) if the spatial projection can attribute it; otherwise keep headland/middle comparison as a core dependency.
- Add cost-per-acre and window-days-saved comparison lines to the shop compare sheet from engine economics.
- Add a post-season actual acres/day record so the forecast can be recalibrated.
- For the AI cockpit, tag multi-field planting steps, downtime and contractor handoffs with per-field stand outcomes.

## Accessibility

- The block board reorders with move-up/down buttons as well as drag; Tab runs board, wizard fields, preview, Plant.
- Escape closes the wizard with a discard guard and returns focus to the block row it came from.
- The coverage verdict uses words plus an icon, and is spoken as words, not only as an icon.
- Long block tables are real tables with sticky headers and readable row heights.
- Reduced motion disables the map sweep and chart tweening.
- Units (ac, ac/h, hp, m, days) are always shown; money uses thousands separators. Depth must say inches or centimetres explicitly, given the split above.
- At 360 px the block board and coverage forecast stack without horizontal overflow; 44 px targets on reorder buttons and Plant; axe clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** the student has planted with the 8-row, or already understands window, population, depth and calibration.
- **Likely misconception:** twice the width means twice the safety. At 9 ac/h a breakdown strands more acres, and the 21-day lead can land the planter after the window opens, so coverage and risk must be read before the block.
- **First success:** run a two-field block on pace, with the coverage verdict reading "ahead" and every stand inspectable per zone.
- **Teaching order:** the T2 requirement and lead -> the coverage forecast -> block ordering -> breakdown exposure -> cost per acre.
- **Safe practice:** the block preview can be reordered before running, and a rejected pass does not double-plant or double-charge.

## Usability risks

- **Starting the block with the planter near service** - prevention: the risk card shows condition, service hours and stranded acres; recovery: service first, or set the block policy to continue with a contractor.
- **Misreading coverage as guaranteed** - prevention: the forecast shows its assumptions and a range ("on pace, ±1 day"); recovery: the post-season log shows actual acres/day.
- **Hitting the T2 gate at the shop** - prevention: the card explains the requirement and what unlocks it instead of printing only `T2`; recovery: it links to the certification path.
- **Losing seed mid-block** - prevention: the preview shows seed on hand per field; recovery: the current field stops, the queue offers `Buy seed`, and the remaining fields wait.
- **Treating 72 ac/day as the same economics as the 8-row** - prevention: the comparison shows cost per acre and window days saved; recovery: the records compare both machines.
- **Losing track of a skipped field** - prevention: an untrafficable field stays in the block marked skipped with its reason; recovery: it moves to the end of the queue with the next-window estimate.

## Emotional experience and pacing

- **Before:** ambition and pressure - a lot of ground, a closing window.
- **During:** momentum at scale, with an undercurrent of risk.
- **After:** an exhale if the block finishes; a clear stranded-acres story if it does not.
- **Peak and ending:** the coverage verdict flipping to "ahead" is the peak; the per-zone stand check is the ending. Remove the panic of a breakdown with no plan.

## Juice and feedback moments

- **Block starts** (level 2): the multi-field board collapses into a running queue and the window countdown ticks; reduced motion: static queue; sound: confirm, opt-in.
- **Coverage verdict flips** (level 2): "behind" becomes "ahead" with the acres/day figure; reduced motion: instant text; sound: none.
- **Breakdown warning** (level 1): the risk card shows stranded acres in amber; reduced motion: same; sound: none.
- **Stand check per zone** (level 2): the swath map compares headland to middle; reduced motion: table of zone values; sound: none.

## Open questions

- Is the 16-row worth its cost in a normal student season, or only in a bad-weather year?
- Do students plan block order by window days left or by field proximity, and which should the board default to?
- Should a mid-window breakdown default to repair, contractor or abandoning the remaining block?

## Acceptance criteria

- [ ] A student can plan and run a multi-field block without reading JSON or a tool name.
- [ ] The 21-day lead is visible before purchase and tracked after.
- [ ] The coverage forecast shows whether the player is on pace for the window.
- [ ] A mid-window breakdown shows stranded acres and at least one recovery path.
- [ ] T2 gating is explained in plain language.
- [ ] Stands are inspectable per field and per zone after planting.
- [ ] The preview always shows seed, hours, diesel, cost and expected stand.
- [ ] Retrying a rejected pass does not double-plant or double-charge.
- [ ] No raw tool name, JSON or field id appears on the board or in the wizard; fields, tractor and seed are named pickers.
- [ ] Population and depth are bounded, unit-labelled and defaulted, with the per-field split shown before Plant.
- [ ] The coverage verdict is labelled with its assumptions, and the block preview shows acres, seed, hours, diesel, cost, stand and window days consumed before commitment.
- [ ] A skipped field stays visible with its reason, and the block ends in a per-field receipt.
- [ ] At 360 px the block board has no horizontal overflow and axe is clean with the wizard open.

## Core dependencies (out of scope)

- The exact emergence, population-error, compaction and crop-yield math are engine-owned.
- Working width, field capacity, horsepower requirement and T2 gating come from the catalog and engine; the UI must not invent or round them silently.
- Calibration kinds and intervals are engine-owned; hide controls that are not live.
- Repair quotes, downtime, contractor rates and auction economics are engine numbers.
