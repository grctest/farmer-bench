# Forage cutter/mower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-27-forage-cutter.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Harvest is a Guided chore and the forage operations exist in Manual, but there is no quality gauge, windrow card, crop-scope disclosure or storage panel.

## What the prompt asks for

- Make the cutting window tangible: a quality gauge with the early-cut premium and the rain haircut.
- Teach that this machine is forage-specific: alfalfa and cover mixes only, with four distinct operations.
- Make windrows and storage part of the flow: cut, rake, store, and know when storage is full.
- Make weather a real gate: cut in the dry, cure in the forecast, react to rain.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every cut traceable by field, date, quality and lot.
- Provide a "Cut alfalfa" card, Forage Planner with operation choice, rain alert, storage-full notice, cover-termination card, quality gauge, crop-scope chips, windrow card, storage panel and forage log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mow forage | no | partial | no | `mow_forage` work-order operation; no Guided action |
| Rake forage | no | partial | no | `rake_forage` work-order operation |
| Harvest / store forage | yes | yes | no | Harvest maps to `harvest_field` (`action-catalog.ts:102-110`); `use:"forage"` is a schema field |
| Terminate cover | partial | partial | no | Guided Terminate maps to `terminate_crop`; the cutter's `terminate_cover` operation is separate |
| Crop-scope disclosure | no | no | no | `crop_scope` is a catalog value (`equipment.json`) not shown anywhere |
| Quality gauge / early-cut premium | no | no | no | `forageStage`, stand age and cut index are observed (`observe-views.ts:1950-1990`) but not rendered as quality |
| Rain alert on a curing windrow | no | partial | no | Weather card shows the outlook (`weather-card.tsx`); no windrow-linked alert |
| Storage capacity / full notice | no | partial | no | Inventory aggregates only (`holdings-card.tsx:119-138`); no capacity bar |
| Condition / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Forage log by field and lot | partial | partial | no | Local journal + generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Only harvest is Guided.** Mowing, raking and cover termination through the cutter are Manual-only work orders with no card or planner.
- **No quality gauge.** The alfalfa forage stage and cut index are computed in the observation but not shown as a 0-100 quality with premium/haircut markers.
- **Crop scope is undisclosed.** The player is not told the cutter is alfalfa/cover-mix only until a `CROP_SCOPE_MISMATCH` rejection.
- **No windrow card.** Windrow width, drying days, rain exposure and the rake action are absent.
- **No storage panel.** Capacity, lot quality and a full-store notice with next actions do not exist.
- **Rain is not actionable.** The forecast is visible but not tied to the curing windrow with "rake/harvest now" versus "accept the haircut".
- **No asset page or shop compare** (7-day lead, 75 hp, 4.6 m, 5.5 ac/h).

## Proposed UX

- **"Cut alfalfa" card** on a standing alfalfa or cover-mix field: quality gauge, rain in N days, and the recommended operation.
- **Forage Planner:** field picker with crop (alfalfa or cover mix only), stand stage, moisture, quality and forecast; operation tabs (Mow, Rake, Harvest, Terminate cover); preview of acres, hours, diesel, quality, premium/haircut and cost.
- **Quality gauge:** 0-100 with the early-cut premium marker and a rain-haircut band, plus a plain verdict ("Cut now: premium" / "Wait: quality rising" / "Rain coming: cut or risk it").
- **Crop-scope chips:** Alfalfa and Cover mix active; other crops greyed with "not for this machine".
- **Windrow card:** width, drying days, rain exposure, rake action.
- **Storage panel:** capacity bars for hay/forage lots, quality by lot, and a full-store notice with sell/move actions.
- **Forage cutter asset page** and **shop compare card** (7-day lead, 75 hp, 4.6 m, 5.5 ac/h, crop scope).
- **Primary flow:** field card "Alfalfa - quality 92% - rain in 2 days" -> planner -> operation -> preview premium vs haircut -> run -> lot enters storage with a grade.

## Data and server needs

- Surface alfalfa stand age, forage stage, cut index and expected cuts (`observe-views.ts:1950-1990`) as a quality view in the field projection.
- Expose windrow state (width, drying days, rain exposure) and storage capacity/lot quality in `TurnContext`.
- Add crop scope and catalog specs to the shop compare and the planner's crop picker.
- Return typed preview details for `mow_forage`, `rake_forage`, `bale_forage` and `harvest_field use:"forage"` (acres, hours, diesel, quality, premium/haircut, storage warning).
- Record forage lots with field, date, quality, premium/haircut and storage in typed records.

## Accessibility

- Operation tabs are reachable by keyboard; the field picker is searchable; the primary action follows the preview.
- The quality gauge uses labels and a marker, not colour alone.
- Rain alerts use icon + text and persist until resolved.
- Reduced motion removes windrow and gauge animation.
- Units are shown (ac, ac/h, %, h, L, hp, m, t); money uses separators.
- Storage tables have headers and readable rows.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The early-cut premium and the rain haircut are visible before confirming.
- [ ] The crop scope is explicit, and an out-of-scope crop is refused with a suggestion.
- [ ] Rain on a curing windrow produces a visible alert with actionable choices.
- [ ] Storage capacity and lot quality are inspectable.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Cover termination books its N and residue in the same flow.
- [ ] Retrying a rejected job does not double-charge or double-cut.

## Core dependencies (out of scope)

- The exact quality, premium, rain-loss, storage and feed-value math, fuel burn and drying model are engine-owned.
- Crop scope, working width, tractor requirement, operations and lead time come from the catalog.
- Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI reflects the actual rule rather than promising a block the simulation does not enforce.
- Repair quotes, downtime and auction economics are engine numbers.
