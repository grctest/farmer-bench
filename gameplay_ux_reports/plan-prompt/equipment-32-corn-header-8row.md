# Corn header (8-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-32-corn-header-8row.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - corn harvest and storage tools exist and the corn header is selectable as a machine, but the price triad, header bay, settings guidance, mismatch cost and lot card are absent.

## What the prompt asks for

- The header end to end: acquire, mount, switch, set, cut, wear, repair, store, sell.
- New $22,000, used $11,550 and lease $495-month clearly separated.
- Four-crop scope made explicit, including the teaching point that `corn_early` is still corn and does not make the header fit soybeans.
- Running the header on soybeans as a real 18% loss with a visible dollar consequence.
- Test weight and moisture shown where the crop needs them.
- Bin capacity and wet grain as real gates.
- Header bay, harvest dialog, mismatch confirm modal, pass card, lot card, storage handoff.
- An AI-cockpit trace of the header choice, mismatch decision (if any), loss and storage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Price triad and 7-day lead | no | no | no | `shop-dialog.tsx` shows a single "Buy machinery" button; no catalog prices or lead time |
| Mount / switch (~1 h) | partial | partial | no | `configure_machine` specialist form; no header bay or switch cost |
| Four-crop coverage strip and `corn_early` teaching | no | no | no | No crop-coverage UI; `action-catalog.ts#fieldTargets` lists all fields |
| Settings with windows and loss preview | partial | partial | no | `harvest_field` schema has concave/fan/speed fields; no windows or preview |
| Mismatch modal with 18% in bu and $ | no | no | no | No mismatch UI; only a server refusal or penalty after submission |
| Wet grain / full bin gates | partial | partial | no | `store_grain` / `manage_storage` raw forms; no moisture or capacity check shown |
| Lot card (crop, bu, moisture, grade, header loss) | no | partial | no | `holdings-card.tsx` aggregates inventory; lot detail is not projected |
| Wear / repair / lay-up / sale | partial | partial | no | Specialist tools only |

## Gaps

- The `corn_early` alias is nowhere explained; a player sees two crop names and cannot tell why one works and the other does not.
- No mismatch cost exists in the UI, and the confirm is the generic "Do it" in `action-dialog.tsx`, so a costly mistake is one click away with no dollar estimate.
- No test weight, moisture or bin free-space values are projected into `TurnContext`.
- Machine identity is limited to `holdings-card.tsx` in Manual; Guided Farm has no equipment list.

## Proposed UX

- **Shop card** "Corn header (8-row)": 8-row badge, 6.1 m, crop chips "Corn, Early corn, Sorghum, Sunflower", three labelled prices, 7-day delivery, starting condition 60. A tooltip on Early corn: "Early corn is still corn. It does not make this header work on soybeans."
- **Header bay.** Combine + header slot, "Switch from grain header: ~1 hour", and a coverage strip: green chips for covered crops, red chips for others, with a hover/focus reason.
- **Harvest dialog.** Field moisture, lodging, stones, tank space, destination, and settings grouped in a "Header setup" section with published windows and a loss preview.
- **Mismatch confirm.** A dedicated modal (not the generic dialog) that names the crop, shows the estimated 18% loss in bushels and dollars, and requires "Cut anyway". The result card repeats the loss. Escape cancels; focus is trapped.
- **Pass card.** Acres, bushels, loss, tank fill.
- **Lot card.** Crop, bushels at 56 lb/bu where relevant, moisture, grade, header-attributed loss and value.
- **Storage handoff.** Capacity bar, moisture check, "too wet to store" with a Dryer shortcut.
- **Header dossier** for wear, repair, service, lay-up and sale.

## Data and server needs

- Project header/combine mounting and per-machine detail into `TurnContext` (`observation.ts` currently sends id, name, condition, out-of-service, repair days).
- Project the header catalog entry (prices, lease, lead time, crop scope) as a `shop` view in `protocol.ts`.
- Project `storageView` and grain lots for the storage handoff and lot card.
- Add structured `details` to `TurnResultView` for bushels, moisture, test weight, loss bu and loss cents.
- Filter field targets by the selected header's crop scope so the mismatch is a deliberate, confirmed path rather than an accident.
- Surface `corn_early` as an alias of corn in the crop projection with an explicit note.

## Accessibility

- Keyboard control of every setting and the confirm dialog; the mismatch modal traps focus and Escape returns without cutting.
- Mismatch is announced with text, not just red (`role="alert"`), and includes the loss numbers.
- Units bu, %, ac, kph, lb/bu; tabular figures; reduced motion for the pass animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] New/used/lease prices are distinct.
- [ ] The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.
- [ ] Running on soybeans causes a visible 18% loss in the lot and sale value.
- [ ] Settings show windows and a loss preview.
- [ ] Wet grain and full bins are gated with next steps.

## Core dependencies (out of scope)

- Header loss, mismatch and test-weight math live in the engine.
- Setting windows may be constants; the UI shows what the engine publishes.
- Lodging and weather loss inputs are engine-side.
