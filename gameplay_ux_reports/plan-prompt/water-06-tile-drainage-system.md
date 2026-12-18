# Tile drainage system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-06-tile-drainage-system.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a dedicated surface; partially supported as raw state.** The dashboard does show the *symptoms and effects* a drainage system would address: `FieldEnvironmentBoard` renders soil water against field capacity and wilting point, ponding, "Drainage retained N% - basis", trafficability with a plain reason, and season rain against a labelled regional estimate (`src/_astro/src/components/game/field-desk.tsx:1193-1300`). Tile drainage also exists as a *contractor service* — `contractor-desk.tsx:54,63` and `contractor-booking-wizard.tsx:25` list "Tile drainage"/"tiling". But there is no Drainage tab, no install wizard with spacing/depth/coefficient and a price per acre, no condition decay or annual maintenance panel, no blowout banner, and no blocked-outlet control. `water-plan.ts`'s checklist recognises "drain|blowout" as a keyword (`src/_astro/src/game/water-plan.ts:664`) but produces no drainage-system projection. The player can see a wet field and hire a contractor; they cannot lay a grid, watch it dry, or maintain it.

## What the prompt asks for

- Let a student install drainage with a clear price per acre and a validated design, then see the physical benefit.
- Make waterlogging and trafficability visible before and after, with the field's own numbers.
- Teach maintenance: condition decays, annual upkeep, and a blowout or blocked outlet cuts drainage hard.
- Make repair a real, priced work order with a visible recovery.
- Explain the interaction with irrigation and setbacks: too much water in plus a blocked outlet equals a drowned field.
- Guided Farm Drainage chip on wet field cards, Drainage detail screen, suggestion cards, journal/inbox.
- Manual field-detail Drainage tab, `repair_tile`, `manage_water_ops` outlet, Shop field improvements, entity picker for the field.
- AI cockpit Drainage job view with install, inspection, blowout and repair calls and their cash/water effects.
- Spacing/depth/coefficient number inputs with min/max/step and units, defaulted to the validated design; field chosen by name, not id.
- Deal line on confirm and in-dialog receipts for install and maintenance.
- Accessibility: keyboard path, units on every number, words + icons for wetness/condition, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = related state or a generic tool exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wet-field chip / waterlogging badge | partial | yes | no | Trafficability badge + soil-water gauge (`field-desk.tsx:1218-1251`); no waterlogging band label |
| Drainage retained fraction shown | partial | yes | no | "Drainage retained N% - basis" line (`field-desk.tsx:1263-1269`) |
| Trafficability with reason | partial | yes | no | `not trafficable` badge + reason (`field-desk.tsx:1223-1231,1296-1300`) |
| Drainage detail tab / screen | no | no | no | No drainage component; field desk has an environment board only |
| Install wizard (spacing, depth, coefficient, price/acre) | no | partial | no | Tile drainage is a contractor booking (`contractor-booking-wizard.tsx:25`; `contractor-desk.tsx:54,63`) |
| Field picker by name with acres/wetness | no | partial | no | Generic field options append ids (`entity-options.ts:141-156`); no wetness metadata |
| Condition %, effective coefficient, outlet state | no | no | no | No drainage projection in `water-plan.ts` |
| Annual maintenance due / defer with consequence | no | partial | no | `automation-plan.ts:47-57` reads upkeep generically; no drainage maintenance card |
| Blowout banner with penalty and repair price | no | no | no | "blowout" only a checklist keyword (`water-plan.ts:664`) |
| Blocked/unblock outlet control | no | no | no | No outlet action on the desk |
| Irrigation × blocked-drainage compounding warning | no | no | no | Field board shows water and drainage separately (`field-desk.tsx:1233-1269`) |
| Install ends on a receipt with price/acre, total, days | no | no | no | Contractor booking uses generic flow |
| Drainage result in journal/inbox | no | partial | no | Contractor work appears generically |

## Gaps

- **No drainage system object in the UI.** No component projects installed grid, spacing, depth, coefficient, condition or outlet. `water-plan.ts` has no `drainageSystem` export; the only keyword match is inside `winterisationChecklist` (`water-plan.ts:664`). The prompt's core loop ("open the Drainage tab") has no surface to open.
- **Installation is a contractor booking, not a validated design.** `contractor-booking-wizard.tsx:25` offers "Tile drainage" as a service; there is no per-field price-per-acre, no min/max/step inputs, no default validated design and no expected-relief preview.
- **The field dries only in prose.** The field board shows current soil water and drainage retention (`field-desk.tsx:1233-1269`) but no before → after coefficient, no daily dry-down, and no trafficability flip ceremony tied to an installation.
- **No maintenance or decay.** Annual upkeep, condition below 50% and blowout risk are not projected; `automation-plan.ts:47-57` only reads generic upkeep/fee fields, not drainage-specific state.
- **No outlet control.** "Drainage reduced 75% — outlet blocked" has no counterpart in `water-desk.tsx` or `field-desk.tsx`; compounding with irrigation cannot be shown.
- **Raw ids on the surface.** The field board uses `row.fieldId` in mono (`field-desk.tsx:1219`) and the environment board's aria label (`field-desk.tsx:1215`); the prompt wants a field picker by name.
- **No in-dialog receipt.** Neither the contractor booking nor any water action ends on a drainage-specific receipt stage (`game-flows.tsx:216,295`).
- **No suggestion.** `SuggestionsPanel` (`suggestions-panel.tsx:29-49`) shows generic hints; there is no "Field 4 stays wet — install tile drainage?" card.

## Proposed UX

- **Drainage chip on wet field cards** (Guided Farm): a `Drainage` badge on fields whose waterlogging band is `waterlogged`/`ponded`, with a one-line "Field 4 stays wet after rain" and a `View drainage` action. Reuse the existing `Badge`/`Card` vocabulary and the soil-water gauge (`field-desk.tsx:1236-1250`).
- **Drainage detail tab** in the Manual field detail and as a Guided Farm detail screen: an `Installed` yes/no header, grid summary ("15 m spacing, 1.1 m depth, 12 mm/day"), condition %, effective coefficient, last inspection, outlet state (`open`/`blocked`) and annual-maintenance due date. Show waterlogging band (`dry`/`moist`/`waterlogged`/`ponded`) and trafficability badge (`workable`/`soft`/`too wet for machines`) side by side with the field's own numbers.
- **Install wizard** on `ChoreWizard` (`game-flows.tsx:216-295`): field picker by name with acres and wetness band (reuse `entity-options.ts:171-184` but strip ids from labels); spacing, depth and coefficient number inputs with catalog min/max/step and unit chips (`m`, `m`, `mm/day`), each defaulted to the validated design; a map overlay showing the proposed grid; a price-per-acre × acres total and days; and an "expected waterlogging relief" sentence labelled `expected`. Confirm button states "40 acres — 95,000¢/acre — 3,800,000¢ — 6 days." End on a receipt with acres, design, price, total and days, with `View the system`/`Done`.
- **Maintenance card:** "250¢/acre grid + 1,200¢/acre waterway due each year" with `Pay` and `Defer`, and the defer consequence (condition decline, blowout risk) stated on the button faces. End on a receipt with year and amount posted.
- **Blowout banner:** where, when, coefficient penalty, repair price and `Repair now`; repair opens a priced dialog with crew and ends on a receipt that checks whether the waterway is silted, offering `Schedule waterway maintenance`.
- **Blocked outlet state:** "Drainage reduced 75% — outlet blocked" with `Unblock`; when irrigation is also scheduled on the same field, add the compounding line "Irrigation plus a blocked outlet will pond this field" — explanatory, not decorative.
- **Empty state:** "No drainage on this field. Tile drainage lowers the water table and makes wet ground workable."
- **Per mode:** Guided Farm gets the chip, suggestion and a small validated first field; Manual keeps the full wizard, repair and outlet tools; the AI cockpit shows install/inspect/blowout/repair calls with cash and coefficient effects, tool labels via `humanizeTool` (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish a `DrainageView` per field: `installed`, `spacingM`, `depthM`, `coefficientMmPerDay`, `conditionPct`, `lastInspectionDay`, `outletState`, `annualMaintenanceDueDay`, `annualCostCents`, `blowout?: {day, penaltyPct, repairCostCents}`, and a human field label. Source from engine state; the UI never derives the coefficient.
- Publish the validated design defaults and allowed ranges per soil so the wizard can default without guessing.
- Publish waterlogging band and trafficability with reasons (the field board already reads `soilWaterMm`, `pondedMm`, `trafficable`, `trafficabilityReason` at `field-desk.tsx:1233-1300`); add a `wetnessBand` label server-side.
- Return receipts from install, maintenance, blowout repair and outlet changes into the inbox/journal; keep raw ids in `title` attributes only.
- No privacy concern: this is farm infrastructure data; the AI cockpit labels tool calls by autonomy.

## Accessibility

- Keyboard path: field list → Drainage tab → three wizard inputs (typed entry + steppers) → price readout → Confirm; Escape closes the wizard back to the tab with focus restored (`action-dialog.tsx:166,264`).
- Wetness and condition use words + icons as well as colour; units on every number (`mm/day`, `¢/acre`, `acres`); grid summary as a real table (`ui/table.tsx`).
- Reduced motion: field drying is a value change, not an animation (`global.css:216-218,263-264`); tooltips for "spacing", "coefficient", "blowout", "trafficability" (reuse `glossary.ts`).
- At 360 px the wizard and drainage card are one column with no horizontal overflow; inputs and `Repair now` keep 44 px targets; axe-clean with the wizard and blowout banner open; out-of-range inputs keep their other values and show an inline reason.

## Player mental model and learnability

- **Prerequisites:** the student knows a wet field delays planting and machines cannot work soft ground.
- **Likely misconception:** tile drainage makes the field dry all the time. It lowers the water table; irrigation and heavy rain still add water, and a blocked outlet undoes the relief — say so on the card and in the compounding warning.
- **First success:** install drainage on the first wet field, watch the waterlogging bar fall and the trafficability badge turn workable over the following days.
- **Teaching order:** wet-field chip → waterlogging gauge → three wizard inputs → maintenance → outlet → blowout repair.
- **Safe practice:** the first proposal is a small field with a validated default design, so the student can confirm without guessing spacing and depth.

## Usability risks

- **Out-of-range spacing/depth/coefficient** - prevention: allowed range and plain reason beside each input; recovery: inline error keeps other values and the map overlay.
- **Expecting instant drying** - prevention: preview says the field dries over the next days; recovery: card shows effective coefficient and daily progress.
- **Deferring maintenance blindly** - prevention: `Defer` shows condition decline and blowout risk; recovery: pay later from the maintenance card.
- **Trusting a blowout repair when the waterway is silted** - prevention: receipt checks the waterway; recovery: `Schedule waterway maintenance`.
- **Blocked outlet or cold-soil refusal with invisible reason** - prevention: `Unblock` and `Wait for spring` states stay on the card with text reasons ("outlet blocked — drainage reduced 75%", "soil below 2 °C"); recovery: the offered action is one press away.
- **Expected relief dressed as settled** - prevention: label "expected"; recovery: post-install card shows the measured drop each day with a slower-dry-down line.
- **Hire contractor vs install drainage conflated** - prevention: label the contractor path "Custom tile installation" and the owned system "Your drainage"; recovery: the planner shows both, never merged.

## Emotional experience and pacing

- **Before:** frustration at a soggy field that keeps delaying work. **During:** satisfaction of laying a real grid and watching the map dry.
- **After:** pride in a maintained system, with a jolt of urgency at a blowout.
- **Peak and ending:** the field turning workable is the peak; the yearly maintenance receipt is the ending. Remove any feeling that a blowout is unexplained.

## Juice and feedback moments

- **Install confirm** (level 2): grid overlay solidifies on the map, waterlogging bar sinks; reduced motion: bar jumps to new value; sound: none.
- **Trafficability flips to workable** (level 1): badge changes text and icon; reduced motion: same; sound: none.
- **Blowout** (level 2): banner appears with coefficient drop in amber, not alarm red; reduced motion: static banner; sound: none.
- **Maintenance paid** (level 1): due badge clears and receipt posts; reduced motion: same; sound: none.

## Open questions

- Do students read the coefficient as drainage speed, or confuse it with the waterlogging percentage?
- Is a per-acre price enough to judge whether a field is worth draining, or is a payback estimate needed?
- Does yearly maintenance feel like a fair ritual or an annoying tax?
- Should the first wet-field suggestion appear before or after the player has tried to plant and failed?

## Acceptance criteria

- [ ] A student can install drainage on a wet field and see the field dry without reading JSON or a tool name.
- [ ] Price per acre, total and days are previewed and confirmed.
- [ ] Invalid spacing, depth or coefficient is refused inline with the valid range, keeping other inputs.
- [ ] A second installation on the same field is refused clearly.
- [ ] Waterlogging and trafficability change after installation and are shown with numbers.
- [ ] Condition decay and annual maintenance are visible and posted once.
- [ ] A blowout cuts drainage visibly and can be repaired with a price shown first.
- [ ] A blocked outlet is visible with an unblock action; a test names the blocked-outlet case.
- [ ] Irrigation plus blocked drainage compounds, and the UI says so.
- [ ] No raw tool name, JSON, field id or enabling-tool name appears on a player surface.
- [ ] Inputs are bounded, unit-labelled and defaulted; the install wizard ends on a receipt with per-acre price, total and days.
- [ ] At 360 px the wizard has no horizontal overflow, 44 px targets and axe-clean with the wizard and blowout banner open.
- [ ] A test names that expected relief is labelled and that a hit/slow-dry-down field is shown honestly.

## Core dependencies (out of scope)

- Drainage coefficients, condition decay, maintenance rates and blowout probability are engine calibration (`src/farmbench/engine/...`); the UI displays published values.
- The soil-water interaction between drainage and irrigation is engine math; the UI reads the resulting band.
- Storm intensity and soil temperature come from the weather engine; trafficability effects on machine work are engine rules.
- A per-field drainage projection (grid, condition, outlet, blowout, maintenance) and a validated-design catalog must be published before the UI can promise the wizard and maintenance loop described here; this report does not design that engine change.
