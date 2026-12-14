# Mechanical weeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-25-mechanical-weeder.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the weed-window row already shows a stage badge, a bounded pressure band, row spacing, crop-injury warnings and plain refusals, and both the weeder and row hoe have first-class actions, but the seedbank long game, the clean-field threshold, canopy timing and operator skill are absent.

## What the prompt asks for

- Make weed pressure and the seedbank visible, with a sense of a long game.
- Teach the timing window: weeds small enough to uproot, crop safe, soil dry enough.
- Make mechanical versus chemical a real strategy with a resistance angle.
- Refuse the wrong field clearly: non-row crop, clean field, weeds too large.
- Keep weeder wear, service, breakdown, repair and lay-up on one asset page.
- Trace every pass to weed pressure and yield.
- Provide a Weeding Planner, a weed-stage strip, refusal cards, a seedbank trend and records.
- Queue passes with a `only if stage is seedling` guard and show the AI's strategy and seedbank trend.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed pressure and stage visible | yes | partial | partial | `WeedRow` stage badge and `pressure {n}%` (`field-pass-planner.tsx:116-171`); published as a bounded band, never the raw seedbank (`observe-views.ts:2943-2970`) |
| Timing window / crop-safe band | partial | no | no | `weedPassPlan` derives before-window/window/late (`field-ops-plan.ts:127-135`); no stage strip, no crop-safe band and no crop stage shown |
| Plain refusals for non-row, clean, oversized | partial | no | no | `field-ops-plan.ts:139-149`; the clean check requires `pressure === 0` (`142-144`) which the 0.25/0.6/0.9 band never produces (`observe-views.ts:2957-2959`); the late copy says "the hoe will bury the crop" even in the weeder row (`146-148`) |
| Crop-injury warning | partial | no | no | Injury percent from `hoeInjuryRisk` (`field-ops-plan.ts:151-156`; `observe-views.ts:2961-2966`); no skill or canopy cause shown |
| Weeder and row-hoe actions | yes | partial | partial | `weed-weeder` and `weed-hoe` with fixed operation/tool (`action-catalog.ts:74-95`); buttons in `field-pass-planner.tsx:150-168`; Manual falls back to the generic tool form (`scheduler.ts:340-360`) |
| Seedbank trend | no | no | no | The raw seedbank is deliberately hidden (`observe-views.ts:2955-2959`); no trend is projected or drawn |
| Weeder asset page | partial | partial | partial | Generic dossier (`equipment-desk.tsx:758-1261`); machine care wizard (`machine-care-wizard.tsx:24-80`) |
| Shop compare weeder vs row hoe | no | no | no | Prices exist in the catalog (`equipment.json:663-688`, `690-714`) but the equipment shop tab is one `Buy machinery` button (`shop-dialog.tsx:126-136`) |
| Weeding log | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The long game is invisible.** The seedbank drives the stage (`observe-views.ts:2943-2970`) but the player never sees a trend, so "starving the seedbank" is a hidden mechanic; only the current band is shown.
- **The clean-field refusal cannot fire.** `pressure === 0` (`field-ops-plan.ts:142`) is impossible with the published bands (`observe-views.ts:2957-2959`); a clean field is never told to save the pass.
- **Refusal copy is imprecise and misattributed.** The non-row sentence names the row hoe in both rows (`field-ops-plan.ts:140-141`) and the late sentence names the hoe for the weeder (`146-148`); the prompt's "solid-seeded" wording and "mow or spray first" next step are missing.
- **No crop stage or canopy in the planner.** The engine feeds `cropStage` into the timing outcome (`observe-views.ts:2952-2955`; `crop-operations.ts:1669-1680`) but the row shows none of it.
- **Operator skill is a hidden input.** The engine reads the operator's skill (`crop-operations.ts:1672-1676`) yet the planner shows only a percentage with no skill chip or picker.
- **No hours or cost estimate.** The weeder's catalog `acres_per_hour` is null (`equipment.json:663-688`), so the row cannot show what a pass costs in time.
- **No after-pass evidence.** Weed removal and any booked injury are engine effects; the row does not report "weeds removed" or "injury booked".
- **No margin comparison.** The wide weeder and the cheaper row hoe (`equipment.json:690-714`) are never compared, even though the choice is the strategy.

## Proposed UX

- **Weed card** per field: a stage strip `Seedling | Established | Too large` with the crop-safe band marked, a pressure bar, `rows 0.75 m`, crop stage and a primary `Weed now` plus a secondary `Row hoe` when the crop is row-planted.
- **Weeding Planner** dialog: field picker filtered to fields with weed data; crop-safety line; soil moisture and trafficability; an operator picker showing skill; preview lines `Acres`, `Hours est.`, `Diesel`, `Cost`, `Weeds removed est.`, `Injury risk 12%` and a `Window closes in N days` warning when the stage is late.
- **Refusal cards** as three plain sentences with a button each: `This weeder works between rows; this crop is solid-seeded` -> `Use a sprayer`; `Weed pressure is below the threshold - save the pass` -> `Scout later`; `Too large to uproot - mow or spray first` -> `Mow` / `Spray`.
- **Seedbank trend card**: a small multi-season line with the current marker and a text summary ("Seedbank falling for 2 seasons").
- **After-pass line** in the row: `Weeds removed: pressure 60% -> 25% est.; injury booked 2%`.
- **Asset page**: condition ring, hours, service due, attached tractor and the last three weeding passes.
- **Shop compare card**: `Wide weeder - $9,000 - 6.1 m - all row crops` vs `Row hoe - $4,000 - precise, needs rows and a skilled operator`.
- **Primary flow:** field card `Weeds: seedling - window open` -> planner -> operator and depth -> preview -> confirm -> pressure falls, seedbank point added -> next-pass schedule.
- **AI cockpit:** a weeding group in the decision trace showing field, stage, tool, injury and the seedbank direction (`decision-trace-panel.tsx:190-200`).

## Data and server needs

- Project a bounded seedbank history or trend direction instead of hiding it entirely (`observe-views.ts:2955-2959`); the band can stay coarse while a sparkline shows direction.
- Publish a clean-field threshold verdict (boolean plus reason) rather than relying on `pressure === 0` (`field-ops-plan.ts:142-144`).
- Publish crop stage and canopy cover for the weed window (`observe-views.ts:2952-2955`).
- Expose operator skill in the worker projection the planner reads (`crop-operations.ts:1672-1676`; workers are already in `TurnContext`, `protocol.ts:1203`).
- Add `acres_per_hour` for the weeder and row hoe to the catalog or derive hours from width and a published speed (`equipment.json:663-714`).
- Emit a typed weeding record (field, day, tool, stage, pressure before/after, injury) for the log and the asset page.

## Accessibility

- The stage strip uses words plus a scale, not color; the crop-safe band is labeled.
- Refusals are short sentences with a next-action button, never codes.
- The planner is fully keyboard operable and the primary action follows the preview.
- Reduced motion removes the field-clear animation; the pressure numbers still update.
- Units shown: ac, h, L, hp, m; the seedbank trend has a text summary; tables have headers and readable rows.

## Player mental model and learnability

- **Prerequisites:** a row crop with weeds, and the idea that weeds compete with the crop.
- **Likely misconception:** the weeder can run any field at any time. It needs a row crop, real pressure and seedling-stage weeds - a clean field wastes the pass and oversized weeds cannot be uprooted.
- **First success:** the guided seedling-stage pass, watching pressure fall and the seedbank tick down.
- **Teaching order:** the stage window, crop safety, the three refusals, mechanical versus chemical strategy, then the seedbank.
- **Safe practice:** a rejected pass does not double-weed or double-charge, and a marginal stage warns before confirming.

## Usability risks

- **Weeding a clean field** - prevention: the threshold verdict and `save the pass`; recovery: the pass is skipped and nothing is spent.
- **Weeding weeds too large** - prevention: `Too large to uproot` with a mow/spray button; recovery: the next-step action is in the refusal.
- **Running a non-row crop** - prevention: solid-seeded refusal with the sprayer alternative; recovery: the row-hoe action is disabled and explained (`field-pass-planner.tsx:159-166`).
- **Injuring the crop at a marginal stage (trust)** - prevention: the injury warning names skill and canopy, not only a percent; recovery: the log records stage and booked injury.

## Emotional experience and pacing

- **Before:** quiet strategic intent - a long game against the seedbank.
- **During:** attentive timing work with a clear window.
- **After:** satisfaction from weeds down and a trend moving the right way.
- **Peak and ending:** the seedbank trend ticking down is the peak; the next-pass schedule is the ending. Remove the frustration of a wasted pass.

## Juice and feedback moments

- **Weeding pass** (level 2): weed clumps vanish from the field map and the pressure bar falls; reduced motion: instant clear; sound: tines rustle, opt-in.
- **Seedbank trend** (level 1): the multi-season line adds a point; reduced motion: same; sound: none.
- **Refusal card** (level 1): a plain sentence plus the next action; reduced motion: same; sound: none.
- **Window warning** (level 1): the stage strip marks the crop-safe band; reduced motion: same; sound: none.

## Open questions

- Do students think about the seedbank, or does it need a visible consequence each season?
- How should the game compare mechanical weeding with spraying without preaching?
- Is the wide weeder ever the right choice over a row hoe on a small farm?

## Acceptance criteria

- [ ] A student can run a weeding pass and see the weed reduction without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The weed-stage window is visible before confirming.
- [ ] A non-row crop, a clean field and oversized weeds each get a plain refusal and a next step.
- [ ] Crop-injury risk is warned when the stage is marginal, naming skill and canopy.
- [ ] The seedbank trend is visible across seasons.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The weeding log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-weed.

## Core dependencies (out of scope)

- The weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned.
- Whether herbicide-resistance state is persisted is engine-dependent; the UI may frame the strategy but must not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog; the missing weeder capacity figure is a catalog entry.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
- **Still open** (this report's own Gaps):
  - **The long game is invisible.** The seedbank drives the stage (`observe-views.ts:2943-2970`) but the player never sees a trend, so "starving the seedbank" is a hidden mechanic; only the current band is shown. - still open
  - **The clean-field refusal cannot fire.** `pressure === 0` (`field-ops-plan.ts:142`) is impossible with the published bands (`observe-views.ts:2957-2959`); a clean field is never told to save the pass. - still open
  - **Refusal copy is imprecise and misattributed.** The non-row sentence names the row hoe in both rows (`field-ops-plan.ts:140-141`) and the late sentence names the hoe for the weeder (`146-148`); the prompt's "solid-seeded" wording and "mow or spray first" next step are missing. - still open
  - **No crop stage or canopy in the planner.** The engine feeds `cropStage` into the timing outcome (`observe-views.ts:2952-2955`; `crop-operations.ts:1669-1680`) but the row shows none of it. - still open
  - **Operator skill is a hidden input.** The engine reads the operator's skill (`crop-operations.ts:1672-1676`) yet the planner shows only a percentage with no skill chip or picker. - still open
  - **No hours or cost estimate.** The weeder's catalog `acres_per_hour` is null (`equipment.json:663-688`), so the row cannot show what a pass costs in time. - still open
  - **No after-pass evidence.** Weed removal and any booked injury are engine effects; the row does not report "weeds removed" or "injury booked". - still open
  - **No margin comparison.** The wide weeder and the cheaper row hoe (`equipment.json:690-714`) are never compared, even though the choice is the strategy. - _likely addressed - verify_ (wave: "dealer browser/compare")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
