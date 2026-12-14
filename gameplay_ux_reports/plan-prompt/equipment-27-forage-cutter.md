# Forage cutter/mower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-27-forage-cutter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk now has a Forage planner with guided Mow/Rake/Bale actions, a cut-window verdict, per-windrow quality and moisture gauges, shared cure advice, a 7-day bale-window estimate, rain risk and per-windrow Rake/Bale, but a cut still has no domain preview (acres, hours, diesel, quality, premium/haircut), the rain alert is passive, forage storage capacity, crop-scope chips, the cover-termination card, a forage log and the AI forage trace are absent, and the projection is a seeded estimate whose human-dashboard forecast falls back to `farmbench`.

## What the prompt asks for

- A tangible cutting window: a 0-100 quality gauge with the early-cut premium marker and the rain-haircut band, plus a plain verdict (`Cut now: premium` / `Wait: quality rising` / `Rain coming: cut or risk it`).
- A forage-specific machine: alfalfa and cover mixes only, with four operations - mow, rake, harvest/bale, terminate cover.
- Windrows and storage in the flow: cut, rake, store, and know when a store is full.
- Weather as a real gate: cut in the dry, cure against the forecast, react to rain on the windrow.
- A Forage Planner with operation choice, crop scope, stand stage, moisture, quality, forecast and operation tabs.
- A "Cut alfalfa" field card, a windrow card (width, drying days, rain exposure, rake), a storage panel with capacity bars and sell/move, a cover-termination card, and the 7-day delivery lead.
- A per-cut preview before confirming: acres, hours, diesel, cost, quality estimate, premium or haircut, rain risk and a storage warning.
- A rain alert with actionable choices and the eventual loss; a full-store notice with next actions; an out-of-scope refusal that names the right machine.
- Wear, service, breakdown, repair and winter lay-up on one cutter asset page.
- Every cut traceable by field, date, quality and lot; a queued "cut, rake, harvest" plan delegated to workers that holds on rain or full storage.
- An AI cockpit forage job view: cut timing, premium captured, rain loss, windrow handling, storage and feed value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided mow/rake/bale actions | yes | partial | partial | `action-catalog.ts:190-224`; `equipment-desk.tsx:2264-2281`; `types.ts:3-10` |
| Forage Planner card (cut window, windrow rows, gauges, bale window, rain risk, per-windrow Rake/Bale) | yes | no | no | `equipment-desk.tsx:2260-2398`; `registry-work-order-forage.ts:262-362` |
| Quality gauge with premium marker and rain band | partial | no | no | `equipment-desk.tsx:2327-2347`; `forage.ts:615-696` |
| Per-cut preview: acres, hours, diesel, cost, quality, premium/haircut, storage warning | no | partial | no | `action-dialog.tsx:145-149, 250-273`; `registry.ts:218-230` |
| Crop-scope chips and out-of-scope refusal with a suggestion | no | partial | no | `shop-dialog.tsx:285-289`; `machine-capability.ts:527-564`; `equipment.json:740` |
| Rain alert on a curing windrow with choices and eventual loss | partial | no | partial | `forage.ts:1717-1724`; `journal-panel.tsx:451-473`; `equipment-desk.tsx:2314-2321` |
| Forage storage capacity bars, full notice, sell/move | no | partial | no | `equipment-desk.tsx:2400-2436`; `storage.ts:154-249`; `action-catalog.ts:1125-1131` |
| Cover-termination card | no | partial | no | `action-catalog.ts:181-189`; `crop-operations.ts:1610` |
| Forage log by field and lot | no | no | no | `records-dialog.tsx:22-30, 42-45` |
| AI cockpit forage job view (timing, premium, rain loss, feed value) | no | no | no | `AIScreen.tsx:824-830`; `decision-trace-panel.tsx:163-237` |
| Cutter asset page, shop compare, 7-day lead | partial | partial | no | `equipment.json:716-747`; `shop-dialog.tsx:275-289`; `equipment-desk.tsx:753`; `action-catalog.ts:520-524` |
| Queue "cut, rake, harvest" with holds on rain/full storage | partial | partial | partial | `plan-tray.tsx:14`; `carry-over.ts:328`; `scheduler.ts:340-380` |
| Retry safety: no double-cut, double-charge or duplicate lot | partial | partial | partial | `forage.ts:451-466, 1390-1409` |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list, log or engine text; no = absent.

## Gaps

- **The cut has no domain preview.** The Review step for Mow/Rake/Bale is the generic dry-run envelope: it lists changed sections, not acres, hours, diesel, cost, quality, premium/haircut or a storage warning (`action-dialog.tsx:250-273`). The cut already stamps moisture and quality into the windrow record (`forage.ts:517-531`), but the player sees them only after committing.
- **The premium is a multiplier, not money.** The planner caption reads `Early cut pays x1.08; rain on the windrow costs x...` with a generic day-0 rain factor (`equipment-desk.tsx:2389-2397`; `observe.ts:562-570`), while settlement compounds delay and rain (`forage.ts:1039-1073`; `harvest.ts:578-589`). Waiting one day costs 1.5% and a rained windrow costs a further 0.85, but neither is shown as a number the player can weigh.
- **Rain is a badge, not a decision.** The only rain alert is `Rain hit the windrow` at severity low with no enabling tool (`forage.ts:1717-1724`), so the Alerts tab renders text with no action link (`journal-panel.tsx:451-473`). The windrow row shows a bare `medium` badge after the fact (`equipment-desk.tsx:2314-2316`) and `rain risk N d` before it (`2317-2321`), but offers no `rake/bale now` or `accept the haircut` choice and no eventual loss.
- **Storage full is invisible until a bale fails.** Bale intake is capacity-gated against `FORAGE_STORAGE_CAPACITY_KG` (`forage.ts:1086-1123`) and the engine can publish occupancy through `manage_storage` status (`storage.ts:154-249`), but `EquipmentDeskView` carries only lots, not capacity (`protocol.ts:1709-1724`). No UI reads `STORAGE_FULL` or `FORAGE_BALE_BLOCKED`; the only forage lot surface is the list at `equipment-desk.tsx:2400-2436`.
- **Crop scope is discovered late.** Scope `["alfalfa","cover_mix"]` is in the catalog (`equipment.json:740`) and is enforced when the order activates (`machine-capability.ts:527-564`), but the planner has no chips; the only scope display is the dealer row (`shop-dialog.tsx:285-289`). `manage_forage` also defaults cropId to `alfalfa` when omitted (`registry-work-order-forage.ts:58-59`), so a cover-mix cut without an explicit crop can be refused as `NO_FORAGE_STAND`.
- **The bale button is always offered, and the copy disagrees with the engine.** Rake/Bale are disabled only by action availability, not by the windrow's moisture band (`equipment-desk.tsx:2355-2384`). The bale action says `wet or unfinished windrows are refused` (`action-catalog.ts:217-219`), but the engine accepts a wet bale and creates a combustion-risk lot (`forage.ts:1051-1052, 1124-1137`). Raking likewise promises `speed drying` (`action-catalog.ts:205-207`) while the rake completion only adds +2 quality (`forage.ts:1352-1363`).
- **No cover card, no forage log, no AI forage view.** Cover termination is the generic `Terminate a crop` action (`action-catalog.ts:181-189`); records are an id index (`records-dialog.tsx:22-30, 42-45`); the AI timeline is a raw log (`AIScreen.tsx:824-830`) and the decision trace groups by tool domain only (`decision-trace-panel.tsx:163-237`).
- **The projection can disagree with the farm (trust).** `forageWindrows` replays the shared curing step over `dailyWeather(seed ?? 'farmbench', ...)` (`observe.ts:551-553, 572-576`), and the Elysia desk calls `buildObservation(state)` without a seed (`observation.ts:2257`), while the Night pass cures with the run seed (`forage.ts:792-797` via `labor-system.ts:549`). The bale window is labelled `(est.)` (`equipment-desk.tsx:2351-2353`), but the cut-window verdict and rain-risk count are not, and on the human dashboard all three come from a fallback forecast.

## Proposed UX

- **Field card:** on an alfalfa or cover-mix field, a forage chip row - stand stage, `quality 92%`, `rain in 2 d` - with one primary `Cut` button; the cutter chip reads `Ready - alfalfa/cover mix only`. In Guided Farm the mow action is reachable only from the Equipment desk (`equipment-desk.tsx:2264-2281`).
- **Planner:** keep the card, add crop-scope chips (Alfalfa and Cover mix enabled, others greyed `not for this machine`), an operation row `Cut | Rake | Bale | End cover` where only the valid next step is emphasized, and pre-fill crop from the selected field's stand instead of defaulting to alfalfa.
- **Preview dialog (the main gap):** before confirming show `Acres`, `Hours`, `Diesel`, `Cost`, `Quality now -> est.`, `Premium today x1.08 = $...` or `Haircut if rain = $...`, `Rain risk (7 d)`, `Bale window ~N d (est.)`, and `Storage: barn 42/60 t` with a warning when the destination cannot take the bale. Read these from the engine, never recompute them client-side.
- **Rain alert:** on the windrow row, a persistent `Rain in 2 d` strip with two buttons - `Rake/Bale now` (opens the bale action on that field) and `Accept the haircut` (dismisses with the expected quality-point and money loss). After rain, replace the strip with the actual loss.
- **Storage panel:** one row per forage store with a capacity meter (used/free kg or t), lots sorted by quality and moisture, a combustion badge, and `Sell` / `Move to <store>` actions. A full store reads `Bale blocked - barn full; field stack has 18 t free` using the engine's `nextStorage`.
- **Cover card:** on a cover-mix field, `Terminate cover` with the N credit and residue estimate and the next planting window, instead of the generic terminate form.
- **Forage log:** a table by field and lot - date, operation, acres, quality, premium/haircut, storage - filterable by field and linked from the windrow and lot rows.
- **AI cockpit:** a forage job group showing each step (`mow F-12 18 ac -> windrow Q88 42% -> rake +2Q -> bale -> barn lot L-9 12.4 t Q84`) with timing, premium captured, rain loss, storage and feed value; rejected calls keep the engine code and the next step.
- **Primary flow:** field card -> planner -> operation -> preview (numbers, rain, storage) -> confirm -> windrow row with moisture gauge and bale estimate -> rake/bale when in band -> lot graded in storage -> log entry -> next action (sell, move, terminate cover).

## Data and server needs

- Publish a per-cut preview from the engine: acres, hours, diesel, cost, quality, premium/haircut in money, rain risk, destination and free capacity. The cut record already stamps moisture/quality (`forage.ts:517-531`) and the price factor exists (`harvest.ts:578-589`).
- Add forage storage occupancy/capacity to `EquipmentDeskView` or the storage desk, sourced from `FORAGE_STORAGE_CAPACITY_KG` and the same occupancy math as `baleForage` (`forage.ts:1089-1097`; `storage.ts:190-205`), not a second copy.
- Pass the run seed into `buildObservation` (`observation.ts:2257` -> `observe.ts:200, 551-553`) so the planner projection matches the Night pass, or label the projection `seeded forecast` and publish the basis.
- Give the rain alert an `enablingTool` and structured choices (`rake_forage`, `bale_forage`) plus the expected loss (`forage.ts:1717-1724`).
- Publish premium and haircut as money per windrow, not only global multipliers (`observe.ts:562-570`; `equipment-desk.tsx:2389-2397`).
- Map `STORAGE_FULL` and `FORAGE_BALE_BLOCKED` to a typed notice with `nextStorage` and `sell_forage` (`forage.ts:1107-1121, 1295-1304`); no UI reads either code today.
- Emit a bounded forage log record (field, lot, date, operation, quality, premium, storage) for the records desk.
- Keep the windrow projection bounded in the protocol (`protocol.ts:1954-1974`; `observation.ts:1673-1700`) and add `estimate: true` wherever a value is forecast-derived.

## Accessibility

- Keyboard: the planner buttons are native buttons (`equipment-desk.tsx:2270-2279`) and the target is a native select (`action-dialog.tsx:159-173`), so tab order works, but there is no searchable field picker as the prompt asks.
- The disabled reason is only a `title` (`equipment-desk.tsx:2275`); keep it, but add visible text so keyboard and screen-reader users meet the reason before activating.
- Quality and moisture gauges carry a text label and `progress` semantics with a named target marker (`game-ui.tsx:171-196`), so they are not color-only; the rain-hit `RiskBadge` only says `medium` (`game-ui.tsx:35-43`; `equipment-desk.tsx:2314-2316`) and needs `rain hit` text.
- Rain risk is a text badge (`equipment-desk.tsx:2317-2321`) and the cut-window verdict is text (`2283-2292`); both survive grayscale.
- Estimates: only the bale window says `(est.)` (`2351-2353`); the premium caption says `estimates, not a settlement` (`2389-2397`), while rain risk and cut window are unlabeled forecasts.
- Units are present (%, d, kg, $) and the moisture gauge names its target under the bar (`game-ui.tsx:199-202`), but acres, hours and diesel never appear before commit.
- Reduced motion: the planner has no animation to remove; when the mowing-pass feedback is added it must fall back to an instant text change.

## Player mental model and learnability

- **Prerequisites:** the student knows forage is a crop you cut, dry and store as feed, that alfalfa wants dry weather, and that wet bales heat.
- **Likely misconception:** "mow" is the whole harvest and any mower cuts any crop. The cutter is forage-specific and mowing only starts a windrow; rake and bale are separate steps (`action-catalog.ts:190-224`).
- **First success:** from the planner, mow one alfalfa field and watch a windrow row appear with a moisture gauge and a bale estimate.
- **Teaching order:** cut window, mow, cure (moisture band), rake, bale, storage, then cover termination - the order the planner already hints at.
- **Safe practice:** a refused bale keeps the windrow (`forage.ts:1390-1409`), a second cut on the same field/year is refused (`451-466`), and the Review dry run changes nothing (`action-dialog.tsx:145-149`).

## Usability risks

- **Cutting after the cut window closes** - prevention: the planner says `Cut window closed: N wet day(s)` (`equipment-desk.tsx:2283-2292`) but the Mow button stays enabled because the engine does not gate mowing on weather (`forage.ts:415-474` has no weather check); make the button warn or require acknowledgement; recovery: the windrow row shows rain risk and moisture.
- **Baling a wet windrow** - prevention: disable Bale outside the safe band or show `wet: combustion risk` before opening, since the engine accepts it (`forage.ts:1051-1052, 1124-1137`); recovery: the lot shows the combustion badge (`equipment-desk.tsx:2420-2425`).
- **Trusting the multipliers** - prevention: show the premium/haircut in money per windrow and label the forecast basis; recovery: the stored lot reconciles value per kg (`equipment-desk.tsx:2415-2431`).
- **Assuming a full barn blocks mowing** - prevention: the notice states bale intake is blocked but mowing/raking are not (`storage.ts:145-176`); recovery: `Move`/`Sell` actions and the `nextStorage` suggestion (`forage.ts:1099-1121`).

## Emotional experience and pacing

- **Before:** a race against the sky; the moisture gauge and `bale in ~N d (est.)` should make the forecast feel like a countdown, not a label.
- **During:** watchful; the quality gauge and rain-risk badge are the instruments and per-windrow Rake/Bale are the only verbs - calm, but thin because nothing shows what a bale is worth.
- **After:** satisfaction when the lot lands in storage with a grade and a value; an honest loss when rain wins - currently the loss is a badge, not a number.
- **Peak and ending:** the peak is the cut decision (premium versus rain), the ending is the graded lot; the blind spot to remove is the unnoticed cloud, which the UI still reports only after the rain.

## Juice and feedback moments

- **Mowing pass** (level 2): a windrow row appears in the planner with gauges and advice filled in; reduced motion: instant row; sound: cutter drone, opt-in.
- **Moisture entering the safe band** (level 1): the moisture gauge turns success and the advice becomes `ready to bale`; reduced motion: text advice; sound: none.
- **Rain risk rising** (level 1): the `rain risk N d` badge and row tone shift with no animation; reduced motion: same; sound: none.
- **Lot stored** (level 2): the lot row lands with grade, moisture and value; reduced motion: instant; sound: none.
- **Bale refused** (level 1): the refusal keeps the windrow and names the next store; reduced motion: same; sound: none.

## Open questions

- Is the early-cut premium large enough to make waiting versus cutting a real decision, or does day-0 x1.08 always dominate?
- Can students keep mow/rake/bale/terminate straight, or should the planner show only the valid next operation?
- Does a seeded bale-window estimate build trust, or erode it when the real weather (run seed) diverges from the displayed forecast?

## Acceptance criteria

- [ ] A student can mow, rake and store forage without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The early-cut premium and rain haircut are visible in money before confirming, not as bare multipliers.
- [ ] The crop scope is explicit in the planner and an out-of-scope crop is refused with a suggested machine.
- [ ] Rain on a curing windrow produces a visible alert with `rake/bale now` or `accept the haircut` and the eventual loss.
- [ ] Forage storage capacity and lot quality are inspectable, and a full store offers sell/move without promising a block the engine does not enforce.
- [ ] Mow, rake and bale each show acres, hours, diesel and cost before the round is spent.
- [ ] Fuel, hours, condition and cash change exactly once; retrying a rejected job does not double-cut or double-charge.
- [ ] Cover termination books its N and residue in the same flow.
- [ ] Every bale window, rain-risk count and cut verdict is labelled as an estimate and uses the run seed.

## Core dependencies (out of scope)

- The quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog (`equipment.json:716-747`).
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the engine currently blocks bale intake only (`storage.ts:145-176`; `forage.ts:415-474`).
- Rake's actual drying effect is an engine behavior - today it only adds quality (`forage.ts:1352-1363`) - so the UI copy must follow the engine or the engine must change.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)


- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
- **Still open** (this report's own Gaps):
  - **The cut has no domain preview.** The Review step for Mow/Rake/Bale is the generic dry-run envelope: it lists changed sections, not acres, hours, diesel, cost, quality, premium/haircut or a storage warning (`action-dialog.tsx:250-273`). The cut already stamps moisture and quality into the windrow record (`forage.ts:517-531`), but the player sees them only after committing. - _core-blocked_ (partial plan: Needs core work - soil pH projection, forage actions and quality projection)
  - **The premium is a multiplier, not money.** The planner caption reads `Early cut pays x1.08; rain on the windrow costs x...` with a generic day-0 rain factor (`equipment-desk.tsx:2389-2397`; `observe.ts:562-570`), while settlement compounds delay and rain (`forage.ts:1039-1073`; `harvest.ts:578-589`). Waiting one day costs 1.5% and a rained windrow costs a further 0.85, but neither is shown as a number the player can weigh. - still open
  - **Rain is a badge, not a decision.** The only rain alert is `Rain hit the windrow` at severity low with no enabling tool (`forage.ts:1717-1724`), so the Alerts tab renders text with no action link (`journal-panel.tsx:451-473`). The windrow row shows a bare `medium` badge after the fact (`equipment-desk.tsx:2314-2316`) and `rain risk N d` before it (`2317-2321`), but offers no `rake/bale now` or `accept the haircut` choice and no eventual loss. - _core-blocked_ (partial plan: Needs core work - soil pH projection, forage actions and quality projection)
  - **Storage full is invisible until a bale fails.** Bale intake is capacity-gated against `FORAGE_STORAGE_CAPACITY_KG` (`forage.ts:1086-1123`) and the engine can publish occupancy through `manage_storage` status (`storage.ts:154-249`), but `EquipmentDeskView` carries only lots, not capacity (`protocol.ts:1709-1724`). No UI reads `STORAGE_FULL` or `FORAGE_BALE_BLOCKED`; the only forage lot surface is the list at `equipment-desk.tsx:2400-2436`. - still open
  - **Crop scope is discovered late.** Scope `["alfalfa","cover_mix"]` is in the catalog (`equipment.json:740`) and is enforced when the order activates (`machine-capability.ts:527-564`), but the planner has no chips; the only scope display is the dealer row (`shop-dialog.tsx:285-289`). `manage_forage` also defaults cropId to `alfalfa` when omitted (`registry-work-order-forage.ts:58-59`), so a cover-mix cut without an explicit crop can be refused as `NO_FORAGE_STAND`. - _core-blocked_ (partial plan: Needs core work - soil pH projection, forage actions and quality projection)
  - **The bale button is always offered, and the copy disagrees with the engine.** Rake/Bale are disabled only by action availability, not by the windrow's moisture band (`equipment-desk.tsx:2355-2384`). The bale action says `wet or unfinished windrows are refused` (`action-catalog.ts:217-219`), but the engine accepts a wet bale and creates a combustion-risk lot (`forage.ts:1051-1052, 1124-1137`). Raking likewise promises `speed drying` (`action-catalog.ts:205-207`) while the rake completion only adds +2 quality (`forage.ts:1352-1363`). - _core-blocked_ (partial plan: Needs core work - soil pH projection, forage actions and quality projection)
  - **No cover card, no forage log, no AI forage view.** Cover termination is the generic `Terminate a crop` action (`action-catalog.ts:181-189`); records are an id index (`records-dialog.tsx:22-30, 42-45`); the AI timeline is a raw log (`AIScreen.tsx:824-830`) and the decision trace groups by tool domain only (`decision-trace-panel.tsx:163-237`). - _core-blocked_ (partial plan: Needs core work - soil pH projection, forage actions and quality projection)
  - **The projection can disagree with the farm (trust).** `forageWindrows` replays the shared curing step over `dailyWeather(seed ?? 'farmbench', ...)` (`observe.ts:551-553, 572-576`), and the Elysia desk calls `buildObservation(state)` without a seed (`observation.ts:2257`), while the Night pass cures with the run seed (`forage.ts:792-797` via `labor-system.ts:549`). The bale window is labelled `(est.)` (`equipment-desk.tsx:2351-2353`), but the cut-window verdict and rain-risk count are not, and on the human dashboard all three come from a fallback forecast. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
- **Ledger/partial-plan mismatch (human decision):** `LEDGER.json` says Partially supported · open, while the partial plan lists this report under Needs core work (forage actions and quality projection). Treat the core blocker as real until the ledger is regenerated.
