# Mechanical weeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-25-mechanical-weeder.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - mechanical weeding is a raw work-order operation, and the weed stage, crop-safety and seedbank data the prompt needs is delivered in the observation but never shown.

## What the prompt asks for

- Make weed pressure and the seedbank visible, with a sense of a long game.
- Teach the timing window: weeds small enough to uproot, crop safe, soil dry enough.
- Make the mechanical-versus-chemical choice a real strategy with a resistance angle.
- Refuse the wrong field clearly: non-row crop, clean field, weeds too large.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every pass traceable to weed pressure and yield.
- Provide a "Weed window" card, Weeding Planner, refusal cards, seedbank trend card, weed-stage strip, weeder asset page and weeding log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run a weeding pass | no | partial | no | `weed` is a work-order operation; no Guided action maps it |
| See weed stage / pressure | no | no | no | `weedStage`, bounded `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk` ride in `context.fields` (`observe-views.ts:2140-2170`) but are dropped by `view-model.ts:72` |
| Crop-safety warning | no | no | no | `hoeInjuryRisk` is computed but unrendered |
| Refusal cards (non-row, clean, too large) | no | no | no | Engine rejects; the UI shows a result code |
| Seedbank trend | no | no | no | Multi-season trend has no projection or chart |
| Condition / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Weeding log | partial | partial | no | Local journal + generic records (`records.ts:135`) |
| Weeder vs row-hoe compare | no | no | no | Equipment tab only opens the `buy_machine` form (`shop-dialog.tsx:124-133`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Guided entry point.** The player must find the work-order tool and type `weed`.
- **The agronomy is already delivered but invisible.** Weed stage, pressure band, row-crop flag and injury risk are in `context.fields`; no component reads them.
- **No weed-stage strip.** Seedling / established / too-large with the crop-safe band is absent.
- **No refusal cards.** Non-row crop, clean field and oversized weeds do not get plain copy and a next step before submission.
- **No seedbank trend.** The long-game feel the prompt wants cannot be expressed.
- **The mechanical-versus-chemical comparison is absent.** No resistance framing or cost/effect comparison is shown.
- **No asset page or shop compare,** and no explanation of how the weeder differs from the row hoe.

## Proposed UX

- **"Weed window" card** on a row-crop field: weed stage, recommended pass, crop-safety note.
- **Weeding Planner:** field picker with weed pressure, stage, crop type, moisture and trafficability; depth control; preview of weeds removed, crop safety, fuel, hours and cost.
- **Weed-stage strip:** seedling / established / too-large with the crop-safe band marked.
- **Refusal card:** plain copy for a non-row crop ("This weeder works between rows; this crop is solid-seeded"), a clean field ("Weed pressure is below the threshold - save the pass") or oversized weeds ("Too large to uproot - mow or spray first").
- **Seedbank trend card:** a small multi-season line with the current pressure marker and a text summary.
- **Weeder asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m, with a weeder-versus-row-hoe explanation when both are owned.
- **Primary flow:** field card "Weeds: seedling stage - window open" -> planner -> preview -> Weed -> pressure falls and the seedbank trend ticks.

## Data and server needs

- Surface the existing `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM` and `hoeInjuryRisk` values from `context.fields` in the field panel and planner.
- Return typed `weed` work-order preview details: weeds removed, crop-injury risk, fuel, hours, cost, refusal reasons.
- Add a seedbank history series to records or a typed `WeedTrendView`.
- Add machine condition/hours and catalog specs to the asset page and shop card.
- Include completed weeding passes in records (`observe-views.ts:3188` filters to non-terminal work orders).

## Accessibility

- The planner is fully operable by keyboard; the primary action follows the preview.
- Weed stage uses words plus a scale, not colour alone.
- Refusals are short sentences with a next action, not codes.
- Reduced motion removes field animation.
- Units are shown (ac, h, L, hp, m); the seedbank trend has a text summary.
- Tables have headers and readable row heights.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The weed-stage window is visible before confirming.
- [ ] A non-row crop, a clean field and oversized weeds each get a plain refusal and a next step.
- [ ] Crop-injury risk is warned when the stage is marginal.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The weeding log and seedbank trend persist and are inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-weed.

## Core dependencies (out of scope)

- The exact weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned.
- Whether herbicide-resistance state is persisted is engine-dependent; the UI may show the strategic framing but must not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
