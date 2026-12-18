# Manure pit - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/manure-01-manure-pit.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Manure desk remains a deep, honest surface: per-facility fill gauges with kg, percent, a word, days to full and the overflow fine, a compost tab, a land-return ledger, MMP compliance, waste duties and a guided spread wizard with a labelled estimate; but the hub still lives in the Office dialog rather than on the barn, the spread gates are still typed in by the player because field setbacks are not published, the winter ban only warns, and the Spread button still forgets which pit it came from. Since the previous report, the shared action dialog has gained a receipt stage with `Do another` (`action-dialog.tsx:492-505,1043-1133`), so haul/spread/turn no longer dead-end in a toast, and the `manage_manure` status read now exposes the seasonal haul cap (`registry/manure-storage.ts:249-252`) even though the hub ignores it. Everything else the old report flagged still reproduces, and this run adds new findings: the days-to-full sentinel `365` is printed as an estimate when inflow is zero (`manure-storage.ts:718-721` with `manure-desk.tsx:273`), the spread amount is in tonnes and cannot see the pit's kilograms (`manure-spread-wizard.tsx:257-270`), the wizard's Next disables with no reason (`115-118`), the preview has no cost line (`491-566`), and the AU meter's `>=` boundary disagrees with the engine's `>` (`manure-plan.ts:289` vs `manure-management.ts:144-146`).

## What the prompt asks for

- Make daily accumulation visible: kg in, percent full, days until full, and the overflow fine at stake.
- Let the player haul, compost and spread, moving real mass from barn to field with nothing minted.
- Teach the compost ritual: three turns, sixty days of cure, roughly half the mass finished.
- Gate spreading with real setbacks - 30 m from water and wells, 90 m from houses - plus the winter ban.
- Make compliance a calendar the player can win: MMP over 500 animal units, filing fee, annual fee, dated penalties and a next action.
- Keep the pit recoverable: a missed haul is a cost and a warning, not a dead end.
- Guided Farm: a Manure hub card on the barn, a storage card with a fill gauge, a `Spread` suggestion when a field can take it, an inbox card when the pit nears full.
- Manual: More tools > Manure (manage, haul, compost, spread, file MMP); Records > Barn and Compliance; a field picker for spreading.
- AI cockpit: the model's haul, compost and spread calls with the resulting mass, nutrients and cash.
- Controls: a bounded spread rate in kg/acre defaulted to the cap, a spreader load bounded by the pit and the spreader, pickers with human labels, and a default field that passes every gate.
- Feedback: every gate, the nutrient credit and the cost before spreading; kg hauled, kg N credited and cost after; warnings for 80%, overflow, winter, setback, MMP; a receipt with `Do another`/`Done`; estimates marked.
- Accessibility: gauges with a number and a word, labelled setback rings, kg/tonne units, keyboard paths, 360 px layout, axe-clean names that match visible text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pit card: gauge, kg, %, days to full, fine, condition | partial | yes | partial | `manure-desk.tsx:238-324`: gauge `263-267`, `kg / kg · % - word` `268-272`, `Full in N days (estimate)` `273`, fine `274`, freeboard/condition `275-278`; facility view `protocol.ts:2904-2917` |
| Manure hub card on the barn | no | - | - | The hub is only a tab inside the Office dialog (`office-dialog.tsx:193-197,279,1089-1098`); no barn card or tray entry exists |
| `Spread` suggestion when a field can take it | no | - | - | The near-full alert becomes a generic `Manage manure` suggestion with no `actionId` (`suggestions.ts:412-429`); the only spread entry is the desk button (`manure-desk.tsx:318-320,1343-1345`) |
| Inbox card when the pit nears full | partial | partial | - | Engine alerts `manure:full:<id>` at 80% or 7 days (`manure-storage.ts:1185-1196`) reach the Journal alerts tab (`journal-panel.tsx:74-76,152-158`), the WasteBoard (`manure-desk.tsx:860-1146`) and the desk overflow banner (`1241-1283`); there is no dedicated inbox card |
| Haul / compost / spread with real mass | partial | partial | partial | Facility buttons `manure-desk.tsx:279-321`; `manage_manure` actions register/status/haul/sell/pile/turn/apply (`registry/manure-storage.ts:120-369`); the shared dialog ends in a receipt (`action-dialog.tsx:492-505,1043-1133`) but the wizard closes before it (`manure-spread-wizard.tsx:147-148`) |
| Compost ritual: turns 0/3, cure 0/60, finished mass | partial | partial | no | `manure-desk.tsx:470-621`; constants `manure-plan.ts:178-184`; finished kg is hidden until cured (`manure-desk.tsx:553-558`) though the engine publishes it from build (`manure-storage.ts:921,3902-3907`) |
| Spread dialog with all gates before confirm | partial | partial | no | `manure-spread-wizard.tsx:286-373`; water/house distances are empty inputs (`291-314`) with `the field record does not publish setbacks` (`315-320`) |
| Winter ban as a gate | no | partial | no | `spreadWindow` only returns text (`manure-plan.ts:457-469`); `blockedReason` comes from setbacks alone (`554-560`); the engine allows with half efficacy and a violation (`registry/manure.ts:499-515`) |
| Rate bounded by the agronomic cap, unit-labelled, defaulted | partial | partial | - | Cap is read and printed (`manure-spread-wizard.tsx:98-101,350-355`), but the amount is `min 1, max 500` tonnes (`257-270`), not the pit, the spreader or the cap |
| Field picker defaults to a passing field | no | no | - | `setFieldId(fields[0]?.id)` (`manure-spread-wizard.tsx:52`); the picker shows id, crop and acres only (`194-208`) |
| Storage chosen is kept | no | partial | - | `onSpread` takes no id (`manure-desk.tsx:318-320,1317`); the wizard storage select defaults to the first storage (`manure-spread-wizard.tsx:54-56`) |
| Mass balance pit/field/compost | partial | partial | no | Mass strip and per-year applications (`manure-desk.tsx:672-717`); `Unaccounted mass is not published` (`690-693`) |
| MMP card: AU, threshold, fees, deadlines, file | partial | partial | no | `manure-desk.tsx:722-858`; AU only at the last filing (`738-741`), fee quote not published (`795-798`), construction review not published (`844-847`) |
| AI cockpit: mass, nutrients, cash from the call | - | - | no | The decision trace groups manure tools by domain only (`decision-trace.ts:5-102`); the panel shows call labels and rejections, not quantities (`decision-trace-panel.tsx:143-159`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The hub is not on the barn.** Guided Farm meets manure only inside Farm Office > Manure (`office-dialog.tsx:193-197,279`); there is no barn card, no `Spread` suggestion and no inbox near-full card, which is the prompt's entire Guided Farm surface.
- **Gates are the player's memory.** Water/well and house distances are typed by hand (`manure-spread-wizard.tsx:291-314`) because no field projection carries `distanceToWaterM`, `distanceToWellM` or `distanceToHouseM`; the engine does check them (`registry/manure.ts:559-598`), so a preview `pass` can end in a recorded breach (`manure-desk.tsx:664-669`).
- **Winter is advice, not a gate.** The dialog prints the winter status (`manure-spread-wizard.tsx:344-349`) but confirm stays enabled unless a typed setback fails (`114-118`); the engine half-credits and records a violation (`registry/manure.ts:499-515`).
- **`Apply anyway` sits one checkbox from a violation** (`manure-spread-wizard.tsx:357-373`) in the same sheet meant to prevent it.
- **The pit choice is dropped.** `Spread` on a facility card calls `onSpread()` with no id (`manure-desk.tsx:318-320`), and the wizard re-defaults the storage select (`manure-spread-wizard.tsx:54-56`).
- **The compost payoff is withheld.** Finished kg exists at build time and is published (`manure-storage.ts:921,3902-3907`) but the card replaces it with `not published until cured` (`manure-desk.tsx:553-558`); there is no Build control in the Compost tab, no Stop, and no `12 of 12` yard cap.
- **The cure copy contradicts the clock.** The card says `cure starts after the last turn` (`manure-desk.tsx:547-552`) while `cureDays` is age since build (`manure-plan.ts:218-225,245-247`), matching the engine's age-since-build rule (`manure-storage.ts:646-651`).
- **The MMP card quotes a tool name to the player**: `get_mmp_status quotes effective AU, fees and classification` (`manure-plan.ts:284-286`) and the server view repeats `get_mmp_status` in its unpublished reason (`observation.ts:1322-1327`, rendered at `manure-desk.tsx:849-855`); the fee quote and construction-review notice are listed as not published instead of being shown (`manure-desk.tsx:795-798,844-847`).
- **(new) The AU meter's boundary disagrees with the engine.** The meter bands `required` at `au >= thresholdAu` (`manure-plan.ts:289`) while the engine requires an MMP only above 500 AU (`manure-management.ts:144-146`); at exactly 500 the desk says required and the engine says exempt.
- **(new) `Full in 365 days` can be a sentinel, not a forecast.** `daysToFull` returns `365` when no daily inflow is known (`manure-storage.ts:718-721`) and the card prints it as an estimate (`manure-desk.tsx:273`) with no `unknown` label.
- **(new) The spread amount cannot see the pit.** The amount is tonnes, `min 1 / max 500`, default 10 (`manure-spread-wizard.tsx:257-270`); the selected storage only contributes a fill percent to the preview (`manure-plan.ts:502-508`), so 500 t is accepted against a pit holding less.
- **(new) The spread step can disable Next with no reason.** `canNext` requires an `apply_manure` action and a herd (`manure-spread-wizard.tsx:115-118`), but `ActionWizard` renders a bare disabled button (`game-flows.tsx:306-309`) with no sentence naming what is missing.
- **(new) The preview has no cost.** `manurePlan` lines cover field, acres, tonnes, storage fill, MMP, nutrients and operation (`manure-plan.ts:491-534`) and never a cost, although the prompt asks for cost before commitment.
- **Raw ids on player surfaces.** Facility and windrow ids are printed in mono (`manure-desk.tsx:261,527`), the field list prints the field id (`manure-spread-wizard.tsx:203`), and application rows are a wall of id, field id and method (`manure-desk.tsx:704-712`).
- **The header can add unlike units.** Stored volume sums the first numeric field matching `/volume|stored/i` across records with no unit check (`manure-desk.tsx:1161-1170,1222-1226`).
- **(fixed) The shared action dialog now ends in a receipt.** Haul, spread, turn and apply all open `ActionDialog`, whose receipt stage shows the tool receipt, cash span, outcome banners and `Do another` (`action-dialog.tsx:492-505,1043-1133`); what remains is that the spread wizard closes itself (`manure-spread-wizard.tsx:147-148`), so its storage/field context is not carried into that receipt.
- **The tabs are a half-implemented tablist.** `role="tab"` buttons have no roving tabindex and no arrow-key handler (`manure-desk.tsx:1287-1305`), unlike the Settlement desk (`settlement-desk.tsx:246-264,383-388`).

## Proposed UX

- **Barn hub card** (Guided Farm, selected barn/herd): `Manure pit · 82% - nearly full`, `Full in 11 days (estimate)`, `$120.00 fine if it spills`, with `Haul`, `Compost`, `Spread`, `Compliance`; each opens the desk on the matching tab with the pit preselected.
- **Pit card** keeps the gauge and adds a source line `Filled by 3 herds · 1,800 kg/day (calibrated estimate)`, a freeboard warning when under 10%, and one primary next action with its reason.
- **Spread dialog** replaces free-text distances with published read-only rows: `Water/well 42 m - pass (min 30 m)`, `House 120 m - pass (min 90 m)`, `Winter window - open until day 330` (or `closed - store or compost`), each with a text label, not colour alone. A failing gate disables confirm with the failing sentence beside it.
- **Field picker** shows acres, crop, water-distance chip and winter status per field, preselects the nearest passing field, and keeps a blocked field visible with its reason and a `Choose another field` recovery.
- **Amount** is bounded by the selected storage's stored kg and the spreader capacity, defaults to the smaller of the two, and shows `kg` with a tonnes conversion.
- **In-dialog receipt** after a spread: field, tonnes, kg N/P/K credited (gross and efficacy-adjusted), efficacy factor if below 1, cost, pit level after, `Do another`, `Done`.
- **Compost card**: `3 turns every 7 days, then 60 days cure; expect about 55% of the mass back`, a turn button with `next turn in N days`, a labelled finished estimate, and a `Stop` that states mass returned and lost.
- **Compliance strip** in the hub header: `AU meter 420/500`, `MMP filed`, `annual fee $X (min-max)`, `next deadline in N days`, and one `File`/`Pay` action.
- **Inbox card** when the pit crosses 80%: `Pit 82% - haul or spread`, linking to the pit with `Haul now`.

## Data and server needs

- Project per-field setback inputs into `TurnContext.fields`: `distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`, `waterClass`, `permanentVegetatedBufferFt`, `incorporatedWithin24hSameDate`. The engine already consumes them (`registry/manure.ts:559-576`); today only the first field's water distance appears through the spray label check (`observe.ts:376-401`).
- Extend `ManureDeskView.mmp` (`protocol.ts:2974-2995`) with current effective AU, threshold, fee quote (min/max), anniversary day, and construction-review status from `manureManagementStatus` (`manure-management.ts:204-325`) instead of leaving them tool-only.
- Publish a typed storage unit per facility (kg) and a spreader capacity so the gauge and amount are bounded honestly; the current facility view has no spreader field (`protocol.ts:2904-2917`).
- Return the application record with cost and nutrients in a receipt-ready shape; `apply_manure` already returns `record`, `remainingManureKg`, `efficacyFactor` and `applicationRules` (`registry/manure.ts:799-831`).
- Expose the pollution-rider cap options and premium before purchase; the form only takes a raw `capCents` (`registry/manure.ts:850-923`) and the premium formula is engine-side (`waste-system.ts:909-921`).
- Publish the overflow notice and fine as a typed history row (day, kg spilled, cents) instead of only a notice code (`manure-storage.ts:590-617`).
- Keep setback rules, winter dates and nutrient effects engine-side; the UI displays them.

## Accessibility

- Rebuild the hub tabs with roving tabindex and arrow keys (`manure-desk.tsx:1287-1305`), following the Settlement desk pattern (`settlement-desk.tsx:246-264,383-388`).
- The gauge's accessible name should equal its visible sentence (`Pit 82% - nearly full`), not `Pit fill` plus a separate value; `MetricGauge` supports `aria-valuetext` (`game-ui.tsx:190-198`) but its `aria-label` stays the bare label (`191`).
- The spread sheet needs dialog semantics: focus the field picker on open, Escape with a discard guard, focus returned to the originating `Spread` button; today `ActionWizard` is an inline `<section>` (`game-flows.tsx:261-263`) inside the desk (`manure-spread-wizard.tsx:151-188`).
- kg/tonnes conversions on hover and in text, tabular figures for mass, money and days; the level line and compost counters already use `tabular-nums` (`manure-desk.tsx:268-272,547-552`).
- Reduced motion: these surfaces have no fill pulse or liquid animation, so there is no motion-only meaning to remove; the percentage and word text carry the state.
- At 360 px the spread sheet should stack gates, rate, preview and confirm in one column with 44 px steppers and no horizontal overflow; the desk uses `flex-wrap` and responsive grids (`manure-desk.tsx:258,279,447,505`), but overflow cannot be confirmed statically.

## Player mental model and learnability

- **Prerequisites:** the student has livestock, can read a fill gauge, and knows manure is a resource as well as a waste.
- **Likely misconception:** a full pit is only a storage problem. The pit card pairs the level with the overflow fine in dollars so the money is visible at the same glance.
- **First success:** haul one load from the pit to a field and watch the pit drop while the field nutrient card rises.
- **Teaching order:** the fill gauge, hauling, compost, the spreading gates, then the MMP.
- **Safe practice:** a refused spread leaves the pit and field unchanged and keeps the dialog open with the chosen rate kept.

## Usability risks

- **Spreading too close to a well or water** - prevention: every setback is a named pass/fail row before confirm; recovery: `Choose another field` keeps the rate and product.
- **Ignoring the winter ban** - prevention: the winter gate sits beside the setbacks and disables confirm; recovery: `Store or compost instead`.
- **Trusting the gauge without days-to-full** - prevention: kg, percent and the forecast sit together and the forecast is labelled an estimate; recovery: the 80% warning links to hauling.
- **Losing mass between pit and field** - prevention: the receipt states kg moved and kg N credited; recovery: the pit card and field card reconcile through the mass strip.
- **A disabled Spread with an invisible reason** - prevention: the failing gate is written beside the button (`Blocked: 18 m from a well, minimum 30 m`); recovery: `Choose another field` keeps the rest of the form. Today the wizard's Next can also disable silently for a missing herd or action (`manure-spread-wizard.tsx:115-118`).
- **Days-to-full read as exact** - prevention: `estimate` beside the settled percent; recovery: the overflow warning states the fine that posted, not a forecast. The sentinel `365` makes this worse (`manure-storage.ts:718-721`).
- **A missing nutrient value read as zero** - prevention: `not credited` instead of `0`; recovery: the field card lists each credited nutrient.

## Emotional experience and pacing

- **Before:** mild housekeeping pressure as the gauge climbs.
- **During:** a practical rhythm - haul, turn, spread, file.
- **After:** relief at a low gauge and a richer field; a spill brings a cost and a next step, not shame.
- **Peak and ending:** applying finished compost is the peak; filing the MMP and watching the deadline clear is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pit gauge drains while the field nutrient card fills in the same beat; reduced motion: both numbers update at once; sound: spreader rumble, opt-in.
- **Compost turn** (level 1): the turn count moves to 2/3 and the next-turn line resets; reduced motion: static counters; sound: none.
- **Overflow** (level 2): the gauge pins in amber with the fine line, never a siren; reduced motion: static fine text; sound: none.
- **First MMP filed** (level 3, milestone): the compliance chip settles to `Compliant - next update in 300 days` once; reduced motion: instant chip; sound: soft chime, opt-in.

## Open questions

- Is the 30 m setback readable on the farm map without a list view, or does the list carry all the learning?
- How many turns should the tutorial teach before the player is left to the compost schedule?
- Does a student understand animal units before the MMP card explains them, or does the AU meter need its own primer?

## Acceptance criteria

- [ ] A student can register a pit, haul, compost, spread and file an MMP without reading JSON or a tool name.
- [ ] Fill level, days to full and overflow fine are visible before a spill.
- [ ] Every spread shows all setback gates and the winter gate before confirmation.
- [ ] Hauling reconciles: mass leaving the pit arrives at the field or the compost pile.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Alerts cover overflow, due dates, fines and the next enabling action.
- [ ] A rejected action never mints cash or nutrients.
- [ ] No raw tool name, field id or pit id appears on the hub card or the spread dialog; entities are pickers with human labels.
- [ ] The spread rate is bounded by the agronomic cap, unit-labelled in kg/acre and defaulted; a blocked field is never the default.
- [ ] The deal - nutrient credit, cost and pit level after - is visible before confirming, and estimates are labelled.
- [ ] A spread ends in an in-dialog receipt with kg moved, kg N credited and cost, and a keyboard-only player can complete it.

## Core dependencies (out of scope)

- Capacity, overflow fine, per-kg pricing, daily manure yield and compost shares are engine constants.
- Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them.
- MMP thresholds, fees, penalty percentage and the Night posting are server-side compliance.
- Hauling and spreading as staffed work orders, and a field-scout read of pit fill, are engine work not exposed today; the UI uses the barn card until they are.
