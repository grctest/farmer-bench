# Stage 4 — Mechanical control

**Are weed-tool decisions reachable and priced against another chemical pass?**

## Intended behavior

`lat.md/compliance-trade.md#Application label checks` says `weedToolDecision` prices mechanical weed control from `WEED_TOOL_ECONOMICS` (hoe, weeder, herbicide) and `nearest` cheapest-effective logic. `lat.md/scheduler.md#Work orders` lists `weed` as a supported work-order operation, and `lat.md/crops.md#Soil` says till/weed passes move the seedbank. The intended decision is: small weeds suit a cheap weeder, medium row-crop weeds a hoe, large weeds require herbicide — with steel being cheaper but slower than chemistry.

## What works now

- The decision function is real and is called at settlement: `weedToolDecision` (`src/farmbench/engine/application-constraints.ts#weedToolDecision:714`) returns `allowed`, `code` and `efficacy` for each tool/stage/crop, and `applyFieldOperationCompletion` calls it at `src/farmbench/engine/crop-operations.ts:950` before applying `mechanicalSeedbankAfter` (`:956,971`).
- The activation gate enforces the same rules: `start_work_order {operation:'weed'}` is exposed, and `activate_work_order` refuses `HOE_NON_ROW_CROP` and `WEED_TOO_LARGE_FOR_MECHANICAL` with explicit data (`src/farmbench/tools/registry-work-order-activation.ts:481-518`). Probe: at seedbank 1.000 on day 58, activation returned `WEED_TOO_LARGE_FOR_MECHANICAL` exactly.
- Mechanical passes **do mutate state**: an allowed pass reduces the seedbank via `mechanicalSeedbankAfter`; a disallowed pass spreads seed and adds `sprayDamage` (`crop-operations.ts:951-968`). Probe: a purchased used `mechanical_weeder` (`buy_machine`, 472,500¢) activated 6 passes in the rotation season and the field ended at seedbank 0.000, versus 1.000 in no-control/treadmill.
- Tool capability is checked against the fleet (`registry-work-order-activation.ts:520-529`), so an agent must own a weeder/hoe implement — a real prerequisite.

## What is broken / missing now

- **The economics are never charged.** `WEED_TOOL_ECONOMICS` (`application-constraints.ts#WEED_TOOL_ECONOMICS:1216`) prices weeder 800¢/ac + 0.4 h/ac, hoe 1,400¢/ac + 0.6 h/ac, herbicide 2,800¢/ac + 0.1 h/ac; `weedToolEconomics` (`:1229`) and `weedLadderCostOrdering` (`:1234`) implement the ordering. All four have **no production callers** (grep across `src/`). A weed order pays only ordinary machine fuel/wear, so mechanical control is effectively *cheaper than free* relative to its published cost and the chemistry comparison is fictional (WF-05, Medium).
- **The usable window is ~1 day.** Because the seedbank saturates in 3–4 days (stage 2), the weeder's `small` stage (`<0.25`) is available only immediately after planting, and the activation gate then refuses every later pass. The rotation probe only landed weeder passes by attempting one every day from day 42; a normal agent would hit `OPERATOR_BUSY` on day 41 (plant order still active) and then `WEED_TOO_LARGE` by day 44 (WF-02, High).
- **Hoe-vs-weeder choice is thin.** The completion handler derives the tool from `configuredAttachmentId.includes('hoe')`, defaulting everything else to `weeder` (`crop-operations.ts:943-947`); there is no agent-facing "choose tool" argument beyond attachment naming, and no observable cost/efficacy preview before committing.
- **No profit-lever entry** for mechanical control: `get_profit_levers`/`visibleProfitOpportunities` never mention weeding or the tool ladder.

## Exact fixes

1. Charge `weedToolEconomics(tool).costCentsPerAcre × order.acres` and book `labourHoursPerAcre × acres` at weeding completion in `applyFieldOperationCompletion` (`crop-operations.ts:939-977`), with the tool carried on `order.effectData` instead of inferred from an attachment string.
2. Publish the ladder and its costs through `get_profit_levers` and the `get_field_budget` response (`src/farmbench/tools/registry/field-work.ts#get_field_budget:1280`).
3. Implement the stage-window fix from stage 2 so the weeder/hoe ladder has a real decision window, and expose the tool's stage/efficacy as a `dry_run` preview.

## Status

WF-05 NEW (Medium), WF-02 NEW (High — window), WF-10 NEW (Low — budget).
