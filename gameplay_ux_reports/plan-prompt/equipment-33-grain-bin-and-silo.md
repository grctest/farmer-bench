# Grain bin and silo - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-33-grain-bin-and-silo.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - bin fill/draw, entry, inspection and repair tools exist, but there is no storage overview, bin detail, fill or safety dialog, so moisture, temperature, prep freshness and heating are never shown to the player.

## What the prompt asks for

- Storage as a real decision: which bin, which lot, how wet, how long, aerated or not.
- Prep (sweep, bait, aeration check) paying off and expiring after 180 days.
- Mixing, wet holding, heating and mycotoxin visible before they ruin a lot.
- An unmissable human-safety gate: no entry without oxygen, harness and a standby observer.
- Full lifecycle: acquire/build, prep, fill, hold, draw/sell, inspect, repair, dispose.
- A storage overview card per structure with capacity, moisture, temperature, days held, prep freshness, condition and a status chip.
- A bin detail with fill gauge, layered lot list, trend sparkline, prep badge, inspection due day and actions.
- A fill dialog with free bushels, moisture compatibility and the two-point mixing warning.
- A safety checklist dialog with each gate green/red and a plain refusal reason.
- Journal shrink/spoilage/grade lines and structure storm/flood protection.
- An AI-cockpit trace of storage choice, prep, aeration, entry refusals and final grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage overview and status chips | no | no | no | No storage card; `storageView` exists in the observation tail but is not projected in `TurnContext` (`observation.ts`) |
| Fill with capacity / moisture / mixing check | partial | partial | no | `store_grain` / `unload_grain` raw forms; the UI shows no free bushels, moisture or mixing warning |
| Prep, aerate, inspect | partial | partial | no | `manage_storage`, `bin_entry`, safety-status tools exist as forms; no prep badge or due day |
| Bin entry safety checklist | partial | partial | no | `bin_entry` and `get_bin_safety_status` are raw tools; no gate-by-gate checklist |
| Heating / wet holding / mycotoxin lines | no | partial | no | Only reachable by running informational tools and reading the inbox text (`inbox-card.tsx`) |
| Draw / sell at grade | partial | partial | no | `sell_product` / `sell_bulk_lot` tools; no grade-to-price card |
| Storm / flood protection and repair | partial | partial | no | `protect_flood_assets`, `repair_structure` raw forms; no structure card |
| Journal shrink/spoilage/grade | no | partial | no | `journal-panel.tsx` shows code/message; no numeric details |

## Gaps

- No structure identity or capacity in the dashboard: `records.ts` emits bins as id/label/detail but capacity and moisture are not in `DETAIL_KEYS`, and there is no `storage` projection.
- Prep freshness and its spoilage multiplier are invisible; the 180-day expiry cannot be acted on.
- The safety gate is presented as a form, not as a checklist; a student cannot see which gate failed before submitting.
- Heating and mycotoxin progression arrives only as inbox prose, with no trend or status.
- `holdings-card.tsx` inventory is aggregated by product, so the player cannot see which lot is in which bin.

## Proposed UX

- **Storage overview card** in the Guided Farm right rail (and as a section of Holdings in Manual): one row per structure with name, used/total capacity bar, moisture, temperature, days held, prep badge ("fresh 168 more days" or "not prepped"), condition and a status chip (Healthy / Watch / Heating / Failed).
- **Bin detail drawer.** Vertical fill gauge with layered lots (oldest at bottom), moisture and temperature sparkline with a text summary, prep badge, inspection due day, and buttons: Prep, Aerate, Inspect, Enter, Draw, Repair, Protect.
- **Fill dialog.** Destination picker showing free bushels per bin, moisture compatibility, and the two-point mixing warning with a "choose another bin / dry first" fix. Too-wet grain offers a Dryer shortcut.
- **Safety dialog.** A four-item checklist - oxygen reading, crusted grain, harness, standby observer - each green/red with a one-line reason. Entry stays disabled until all pass, and the refusal names the failed gate ("Entry blocked: oxygen 18.2% (needs 19.5%+). Ventilate first.").
- **Night report strip.** "Night shrink -12 bu", "Wet holding day 3 of 5", "Silo heating: 21% at 22 °C for 18 h", "Mycotoxin risk 54" as journal lines with a fix link.
- **Structure card.** Condition, storm damage %, flood exposure, inspection due day, repair and sale with proceeds preview.

## Data and server needs

- Project `storageView` (per structure: id, kind, capacity, used, lots with product, bushels, moisture, temperature, days held, prep day, condition, damage, flood exposure) into `TurnContext` and `protocol.ts`.
- Extend `records.ts` `DETAIL_KEYS` (or add a dedicated view) so bins are not just ids.
- Add numeric `details` to `TurnResultView` for shrink, spoilage, grade change and cash so the journal can show them.
- Expose `get_bin_safety_status` as a projected `binSafety` object (O2, crust, harness, observer) so the checklist can be rendered before entry.
- Keep the engine authoritative for entry enforcement; the UI must not invent a gate.

## Accessibility

- Keyboard: fill sliders with arrow keys; the safety checklist is fully keyboard-operable with visible focus.
- Temperature/moisture status uses text plus icon, never colour alone; units bu, %, °C, days, $.
- Charts have a text summary and a data table; gauges have screen-reader labels.
- Reduced motion on gauges (`global.css` handles `fb-rise`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can prep, fill, aerate and sell grain without JSON.
- [ ] Capacity, moisture and mixing are checked before grain moves.
- [ ] Prep freshness and its spoilage multipliers are visible.
- [ ] Unsafe bin entry is refused with each gate's status and a fix.
- [ ] Stored grade reaches the sale price.

## Core dependencies (out of scope)

- Spoilage, shrink, heating and mycotoxin math live in the engine.
- Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate.
- Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly.
- Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them.
