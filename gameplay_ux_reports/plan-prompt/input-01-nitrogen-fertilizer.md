# Nitrogen fertilizer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-01-nitrogen-fertilizer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a student can order N and create a fertiliser work order through the generic forms with a dry-run preview, but the nutrient panel, retention comparison, burn and leaching warnings and harvest nutrition line do not exist.

## What the prompt asks for

- Shop, store and apply nitrogen as a real input with a real price and real inventory.
- Show the field's nitrogen need from soil and crop stage, and let the player choose rate, timing and method.
- Reward good use: right rate, right window, split passes.
- Punish bad use visibly: over-application burns and leaches, late application wastes money, the harvest report shows the difference.
- Connect every application to a harvest outcome, not just a soil number.
- Guided Farm: `Nitrogen` card in Shop > Inputs, `Nutrient check` chip on the crop card, `Sidedress N` suggestion with days left, application card in the plan queue, harvest `Nutrition` line.
- Manual: `More tools` -> `Nutrients` -> `Buy fertilizer` / `Apply fertilizer`, a schema form with field, product, rate, method and timing, and a soil panel with available N.
- AI cockpit: a nutrition timeline of rate, retention estimate, cost and the model's reason.
- A three-step application wizard, a retention preview (`Single pass: 55% - Split pass: 71%`), a leaching-risk bar, an inventory card, history and an empty state.
- Warnings, tutorials, work-order crew/machine handling, keyboard support and unit formatting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy nitrogen into inventory | partial | partial | partial | `order_input` (`src/farmbench/tools/registry/inputs.ts`) is the generic product order; `shop-dialog.tsx` lists products by name/category/id with no price, unit or N content |
| Apply N with rate, method and timing | partial | partial | partial | `fertilise_field` (`field-work.ts`) accepts `product_id`, `rate_lb_ac`, `growth_stage_at_application`, `incorporation_planned`, `machine_id`, `operator`; Guided Farm shows it as the generic `Fertilize a field` dialog |
| See field N need and target band | partial | partial | partial | `get_field_status` and `soil_test` are read tools whose text lands in the inbox; `FieldObservation` carries `soilNitrateKgHa`, `soilAmmoniumKgHa`, `activeOrganicNKgHa` and `nutrientUptakeKgHa`, but `view-model.ts` drops them |
| Retention preview: single vs split pass | no | no | no | `action-dialog.tsx` preview is a `PreviewResult` dry-run (code, changed sections, primitive details); no split comparison exists |
| Burn and leaching risk before commitment | no | no | no | Weather days and field N are in the context, but no UI combines them; engine warnings appear only as inbox/alert text after a call |
| Harvest nutrition line | no | no | no | Guided Farm journal records tool results, not a season report; `RunDetail.tsx` shows the final score, not a per-crop nutrition attribution |
| Inventory card with units and average cost | partial | partial | no | `holdings-card.tsx` inventory rows show product, quantity/unit, value and lot count; no average cost or expiry |
| History by field and season | partial | partial | partial | `journal-panel.tsx` keeps a local journal plus inbox, filterable only by crops/animals/money |
| AI nutrition timeline | no | no | no | `AIScreen.tsx` streams raw logs; `RunDetail.tsx` transcript shows tool names and codes only |

## Gaps

- `src/_astro/src/game/view-model.ts` `fieldTiles` keeps only id, label, crop, stage and acres. The soil N, leaching and uptake data already in `TurnContext.fields` never reaches the Guided Farm.
- `src/_astro/src/components/game/action-dialog.tsx` renders whichever inputs the schema requires in one flat list. There is no three-step wizard, no recommended rate band, no method explanation and no split-pass comparison.
- `src/_astro/src/components/game/shop-dialog.tsx` shows `category · id`, so a student cannot tell urea from anhydrous ammonia, see a price, or know the nutrient analysis before ordering.
- `src/_astro/src/game/suggestions.ts` has no nitrogen rule (no window countdown, no heavy-rain leaching warning, no low-N suggestion), and `tutorial.ts` has only generic crop objectives.
- `src/_astro/src/components/game/selected-entity.tsx` has no nutrient panel or gauge; the crop card is a single summary line.
- There is no harvest nutrition attribution in the session UI, and no season summary view in Guided Farm.
- The AI cockpit has no structured nutrition decisions.

## Proposed UX

- **Nutrient panel (field drawer, Crops tab):** an N gauge with available N, a target band per growth stage and a word (`low`, `on target`, `high`); a leaching-risk bar driven by texture and the coming rain; a one-line consequence (`N is short for V6 - sidedress within 6 days`).
- **Application wizard (3 steps):** Field -> Rate & timing -> Review. The rate field carries the player's unit, a recommended band and a warning outside it; methods are `Broadcast`, `Incorporated` and `Split`, each with a one-line explanation derived from the engine's own semantics (staged passes secure the rate, unincorporated urea loses efficacy). The review shows cost, inventory after, retained N, burn risk, leaching risk and days left in the window.
- **Retention preview:** `Single pass: 55% retained - Split pass: 71% retained` plus the leaching bar; a `Plan a split` shortcut queues two passes into the plan tray.
- **Inventory card:** product, units on hand, average cost and expiry, with a `Buy` shortcut when empty.
- **Sidedress suggestion:** appears when the crop enters the window: `Sidedress N on Field 2 - 9 days left`; opens the wizard with the field prefilled.
- **Warnings:** `Rate is 1.4x the crop target - burn risk`, `N window closes in 3 days`, `Heavy rain in 2 days - leaching risk high`; all appear before the `Do it` button.
- **After the pass:** a result strip with inventory down, cash down once, retained N vs applied N, and a plan-queue card with the scheduled day.
- **Harvest report:** a `Nutrition` line per crop attributing yield to the N available through the season, with a plain note (`N was adequate at tassel; late rain leached 18 kg/ha`).
- **Manual:** a `Nutrients` section that groups `Buy fertilizer`, `Apply fertilizer`, `Soil test` and `View soil`, reusing the same panel.
- **AI cockpit:** a nutrition timeline listing each pass with rate, retention estimate, cost and the model's stated reason.

## Data and server needs

- Add a typed `FieldDetail` (or nutrient block) to `TurnContext` in `src/_elysia/app/src/protocol.ts`: soil N, crop stage, target band, days left in window, leaching and burn risk inputs. The observation already carries most of it (`observe.ts` `FieldObservation`).
- Extend `PreviewResult.details` for `fertilise_field`: cost, inventory after, retained N, burn risk, leaching risk and window days.
- Product data in `TurnContext.products` is id/name/category only (`observation.ts`). Add nutrient analysis, unit, price and pack size so the shop and wizard can label products.
- Add average cost and expiry to the inventory projection, or expose lots alongside the aggregate.
- Add a harvest attribution projection (or read the run report) so the season `Nutrition` line has a source.
- Add nitrogen-specific `suggestions.ts` rules and a nutrient tutorial step.
- Keep `redactSeeds` as is; verify N fields survive redaction.

## Accessibility

- Rates show `lb/ac` or `kg/ha` following the setting, always with the unit and tabular figures.
- Risk bars carry a word label (`Low`, `Medium`, `High`) as well as colour.
- The rate input is keyboard-friendly with step buttons and a `Reset to recommended` control.
- Reduced motion replaces gauge animation with an instant value update.
- Long histories collapse to a per-season summary.
- Warnings are announced in the dialog and repeated in the journal.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy nitrogen, apply it, and explain why the rate and timing were good or bad.
- [ ] The preview shows both retention and leaching risk before the pass is queued.
- [ ] A split application visibly retains more than one large pass in the preview.
- [ ] Over-application and out-of-window attempts are warned or refused with a specific reason.
- [ ] The harvest report connects the season's nitrogen to a yield outcome.
- [ ] Inventory and cash move exactly once per purchase or application, and no rejected action consumes either.

## Core dependencies (out of scope)

- The uptake curve, retention model, burn and leaching penalties, yield response and expiry rules are engine-owned.
- A published maximum application rate does not exist in the core yet; until it does the UI can warn, not promise a hard limit.
- Reference crop nitrogen needs and removal rates come from the catalog.
- Harvest-to-nutrition attribution requires engine result data; if the run report does not expose it, the UI cannot invent it.
