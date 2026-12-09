# Grain header (20 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-31-grain-header-20ft.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - header mounting, harvest settings, unloading and storage tools exist, but the dashboard never presents the header as an asset, never shows the price triad or loss preview, and cannot show the mismatch penalty as an economic loss.

## What the prompt asks for

- The header as a complete tool: acquire, mount, switch, set, cut, wear, repair, store, sell.
- Three distinctly labelled price figures: new purchase, used/replacement, monthly lease.
- Six-crop scope and 8 kph / 6.1 m capability legible.
- Settings with safe ranges and a loss preview: reel, height, concave, fan, ground speed.
- Wet grain and bin capacity as real gates.
- A wrong-header mismatch as a visible economic loss, not just a warning.
- A combine/header bay, harvest dialog, settings panel, pass card, storage handoff and lot card.
- An AI-cockpit trace of mount/switch, settings, loss booked and storage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Price triad and 7-day lead | no | no | no | `shop-dialog.tsx` equipment tab has only a "Buy machinery" button; lead time is never shown |
| Mount / switch header (1 h) | partial | partial | no | `configure_machine` specialist form; no header bay or switch cost |
| Settings with ranges and loss preview | partial | partial | no | `harvest_field` schema exposes concave, fan and ground-speed fields; no windows, hints or preview (`manager.ts#preview` has no dry-run support here) |
| Cut with pass card | partial | partial | no | `Harvest a field` action; no tank fill, loss or unload prompt |
| Unload / store / dry gate | partial | partial | no | `unload_grain`, `store_grain`, `manage_storage` are raw forms; no moisture or capacity check in the UI |
| Mismatch banner with 18% loss | no | no | no | No crop-coverage panel; the picker does not filter by header scope |
| Lot card with bushels, moisture, grade, attributed loss | no | partial | no | `holdings-card.tsx` shows aggregated inventory only; lot detail is not projected |
| Wear / repair / lay-up / sell | partial | partial | no | Specialist tools; no header dossier |

## Gaps

- The header has no identity in the UI: it appears only as a machine id in `records-dialog.tsx` and as an option in machine pickers (`entity-options.ts`).
- `action-catalog.ts#fieldTargets` lists all fields, so nothing prevents picking a soybean field with a corn header until the server refuses.
- Harvest settings render as undifferentiated numeric inputs in `schema-form.tsx`; published windows and "why it matters" hints are missing.
- No loss number reaches the player: `ToolEnvelopeSummary` has no bushels or dollars, and `journal-panel.tsx` prints the envelope code.
- No bin capacity or moisture gate is visible before unloading; the storage state is not in `TurnContext`.

## Proposed UX

- **Shop card** "Grain header (20 ft)": 20 ft / 6.1 m, combine-mounted, crop chips (soybean, winter wheat, oats, barley, canola, dry bean), three labelled prices (Buy new / Used / Lease per month), "7-day delivery", starting-condition note. The "Used" figure is a separate row, never an alias of Buy.
- **Header bay** on the combine dossier: combine + mounted header slot, "Switch header (~1 h)" button with the time and cost shown, and a crop-coverage strip with green/red chips per crop.
- **Harvest dialog:**
  - Field status: moisture, lodging, stones, weather, acres.
  - Settings panel: each setting gets a slider, the published window, a one-line "why it matters", and the current estimated loss contribution.
  - Loss preview total in bu and % (clearly labelled estimate).
  - Tank space and destination picker with bin free bushels; "Too wet to store" shows a Dryer shortcut instead of a dead end.
- **Mismatch modal.** Red banner naming the crop, the estimated 18% loss in bushels and dollars, and an explicit "Cut anyway" that repeats the warning in the result. Escape returns without cutting; focus is trapped.
- **Pass card.** Acres, bushels, loss bushels, tank fill and an unload prompt.
- **Lot card.** Crop, bushels, moisture, grade, header-attributed loss and value, linked from the journal.
- **Header dossier** for wear, repair, service, lay-up and sale.

## Data and server needs

- Project header/combine attachments and per-machine detail (condition, hours, mounted header, switch cost) into `TurnContext`; `observation.ts` currently projects only id, name, condition and repair state.
- Project `storageView` (bin capacity/free bushels/moisture) and the grain lots into `TurnContext` for the storage handoff and lot card.
- Expose the header catalog (price, used price, lease, lead time, crop scope, working width/speed) as a shop projection in `protocol.ts`.
- Add numeric `details` to `TurnResultView` (bushels, moisture, loss bu, loss cents) so the journal can show attributed loss.
- Enable a preview/dry-run path for `harvest_field` so settings loss can be estimated before cutting; otherwise the engine must publish a loss-preview tool.
- Filter the field picker by the chosen header's crop scope.

## Accessibility

- Keyboard: tab through settings, arrow keys adjust sliders, Enter confirms; the mismatch modal traps focus and Escape cancels.
- Loss shown as text and number, never colour alone; units bu, %, ac, kph, h.
- Settings hints are short sentences; tables use captions and tabular figures.
- Reduced motion for the pass animation; announcements when loss changes materially (`aria-live="polite"` on the loss preview).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three price figures are distinctly labelled.
- [ ] The 7-day lead and 1-hour switch are visible in the plan and receipt.
- [ ] Crop scope is enforced; the mismatch case is a real, visible loss.
- [ ] Settings show safe ranges and a loss preview before cutting.
- [ ] Wet grain and full bins are blocked with a next step.

## Core dependencies (out of scope)

- Header loss, settings windows and mismatch penalties are engine math; the UI displays them.
- Whether setting windows are constants or vary with crop/weather is a core modelling question; the UI shows the published window it receives.
- Weather-derived loss inputs and lodging modelling are engine-side.
