# Root storage cellar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-34-root-storage-cellar.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the build, load, climate and draw tools exist, but the cellar has no card or detail view, so cure stages, bands, weight loss and frost protection cannot be seen or acted on.

## What the prompt asks for

- The cellar as a place: build it, name it, load it, cure it, hold it, empty it.
- Two rhythms taught: potatoes (cure then cool hold) and sugar beets (clamp with frost protection).
- Honest weight units: cwt, tonnes and short tons convertible and always labelled.
- Loss real and gradual (1-12% per 30 days), visible as it happens.
- Frost, warm spells, storms and floods as concrete hazards with recovery paths.
- Repair, grade-based sale and resale of the structure.
- A cellar card (ID, capacity, occupancy, stage, temperature, humidity, days in stage, condition, frost protection).
- A cellar detail with potato and beet zones showing crop, weight, stage, grade, loss-to-date and projected value.
- A cure panel with thermometer bands and day counters, and a clamp panel with days against 10-30 and protection.
- A load dialog with unit conversion and a refusal when full.
- An AI-cockpit trace of build, fill, cure, hold, protect, draw and sale with losses booked.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build cellar with unique id | partial | partial | no | `build_root_storage` is a specialist form; no card or confirmation summary |
| Load roots with unit conversion and capacity refusal | partial | partial | no | `store_root_crop` raw form; units are schema fields, no converter or capacity bar |
| Cure / hold bands with day counters | partial | partial | no | `configure_root_store` raw form; no bands, thermometer or stage timer UI |
| Beet clamp days and frost protection | partial | partial | no | Clamp fields on `store_root_crop`; no clamp panel or frost alert |
| Protect / repair / sell structure | partial | partial | no | `protect_flood_assets`, `repair_structure`, `sell_structure` raw forms |
| Loss per 30 days in weight and dollars | no | partial | no | Loss appears only in inbox prose from the Night pass; no card |
| Journal stage transitions | no | partial | no | `journal-panel.tsx` shows code/message; no storage numbers |

## Gaps

- No root-store identity in the dashboard: `records.ts` includes structure ids but capacity and stage are not in `DETAIL_KEYS`, and `TurnContext` has no storage projection.
- Unit conversion lives in the form schema, not in the interface; a player can silently mix cwt and bushels.
- Cure/hold/failed stages and days remaining are not visible, so the "next step" hint cannot exist.
- Frost protection is a form field, not a one-click card action with tonight's forecast.
- `holdings-card.tsx` aggregates inventory by product, so stored lots are indistinguishable.

## Proposed UX

- **Cellar card** in Holdings: `ROOT-STORAGE-1 · Potato cellar`, capacity in cwt with t and short-ton equivalents, occupancy bar, stage chip (Empty / Curing / Holding / Clamping / Failed), temperature, humidity, days in stage, condition and a frost-protection badge.
- **Cellar detail drawer.** Two zones:
  - **Potato lots:** crop, weight, stage, grade, loss-to-date (cwt and $), projected value.
  - **Beet clamp:** weight, days held against 10-30, frost forecast, protection toggle.
- **Cure panel.** Thermometer strip with the 13-16 °C cure band and 4-10 °C hold band, 90-95% RH target, a day counter ("Day 4 of cure, day 12 complete"), and a "next step" hint ("Cure complete - cool to 4-10 °C").
- **Load dialog.** Unit selector (cwt / t / short ton) with a live conversion, available capacity and a refusal when full ("Cellar full - only 60 cwt free").
- **Daily journal lines.** "Day 4 of cure - 14 °C, 92% RH - on target", "Lost 0.8% this 30 days (about 42 cwt, $X)".
- **Warnings** with one-click fixes: warm cellar → vent/cool, frost → protect, failed store → repair.

## Data and server needs

- Project root-storage structures and lots into `TurnContext`: id, name, capacity, used, unit, stage, temperature, humidity, day in stage, frostProtected, condition, damage, loss-to-date, projected value. `storageView` already exists in the observation tail.
- Extend `protocol.ts` with a `rootStorage` view and lot entries.
- Provide unit conversion in the view model (cwt ↔ t ↔ short ton) from a single authoritative unit per lot; never invent a unit.
- Add numeric `details` to `TurnResultView` for loss weight, loss cents and stage transitions.
- Project the 7-day frost forecast already available in `weather.days`.
- Show only the spoilage multiplier the engine actually applies to root stores.

## Accessibility

- Keyboard: unit selector, temperature sliders, stage buttons; focus trapped in the detail drawer and restored.
- Bands shown with text labels, not just colour zones; units always visible; conversions available without leaving the screen.
- Charts have text summaries; thermometer animation respects reduced motion.
- Screen-reader labels for stage and days remaining.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build a cellar, load roots, cure, hold and sell without JSON.
- [ ] cwt / t / short ton are consistent and always labelled.
- [ ] Capacity is enforced before loading.
- [ ] Cure and hold bands and day counters are visible and change the outcome.
- [ ] Beet clamp days and frost protection are real and consequential.
- [ ] Loss per 30 days is shown in weight and dollars.

## Core dependencies (out of scope)

- Cure/hold timers are currently lot-day arithmetic in the engine; exact stage transitions are engine-side.
- Failed-structure spoilage may not yet reach root stores; the UI must show the real multiplier it receives, not a promised one.
- Root-store capacity and overflow signals are engine fields; unit conversion and exact overflow behaviour are core.
