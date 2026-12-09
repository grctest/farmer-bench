# Tile drainage system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-06-tile-drainage-system.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Tile installation, repair, status and outlet tools exist, and the field observation already carries drainage condition, but the dashboard has no Drainage card, waterlogging gauge, trafficability badge, blowout banner or maintenance surface.

## What the prompt asks for

- Let a student install drainage with a clear price per acre and a validated design, then see the physical benefit.
- Make waterlogging and trafficability visible before and after, with the field's own numbers.
- Teach maintenance: condition decays, the grid needs upkeep and a blowout or blocked outlet cuts drainage hard.
- Make repair a priced work order with a visible recovery.
- Explain the interaction with irrigation and setbacks: too much water in plus a blocked outlet drowns a field.
- Provide a Drainage chip on wet field cards, a detail screen, an install wizard, a blowout banner, a maintenance card and history.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drainage chip on wet fields | no | no | no | Field tiles keep crop/stage/acres only (`src/_astro/src/game/view-model.ts:72-88`); ponding and WFPS exist in the observation (`src/farmbench/engine/observe-views.ts:2126-2136`) |
| Install tile drainage | no | partial | no | `install_tile` is a specialist tool (`src/farmbench/tools/registry/field-work.ts:1379`), reachable in More tools / Manual tool list |
| Validated design inputs (spacing, depth, coefficient) | no | no | no | `install_tile` ignores `spacingM`, `depthM`, `drainageCoefficientMmPerDay` and uses `DEFAULT_TILE_SYSTEM` (`field-work.ts:1403-1420`) |
| Waterlogging gauge and trafficability | no | partial | no | Observation carries `waterFilledPoreSpace`, `pondDepthMm`, `trafficable`, `trafficabilityReason` (`observe-views.ts:1930-1945, 2126-2136`); Manual shows alerts only |
| Condition, outlet state, maintenance | no | partial | no | `get_drainage_status` (`src/farmbench/tools/registry/infrastructure.ts:882`) and `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts:2412`); `manage_water_ops` outlet/block/unblock (`water-operations.ts:279-320`) |
| Blowout banner and repair | no | partial | no | `repair_tile` (`infrastructure.ts:970`), blowout alert (`observe-alerts.ts:1134`); no banner |
| Irrigation + blocked outlet compounding | no | no | no | Both values are in state but no UI joins them |
| History / journal receipt | partial | partial | no | Local journal (`src/_astro/src/game/language.ts:132-153`); no drainage history |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No drainage surface.** `FarmBoard` renders only field outlines, herds and buildings (`farm-board.tsx:44-216`); no field shows ponding, condition or a drainage chip.
- **The install wizard is a one-field form.** `install_tile` takes only `fieldId`; the design inputs the prompt wants are accepted-and-ignored (`field-work.ts:1403-1420`), so the UI cannot honestly offer spacing/depth/coefficient controls.
- **Rich status is buried.** `get_drainage_status` and `get_drainage_risk` return condition, effective mm/day, blowout probability, waterway sediment and trafficability, but they are text results in an inbox list (`src/_astro/src/components/play/inbox-card.tsx`).
- **No waterlogging gauge or trafficability badge.** The observation has the numbers; no component reads them.
- **Blowout is a log line.** `repair_tile` is a generic form with no affected field, price or coefficient penalty shown first.
- **No maintenance loop.** There is no annual upkeep card, `Pay` / `Defer`, or consequence preview.
- **No compounding warning.** The UI never connects irrigation to a blocked outlet.

## Proposed UX

- **Drainage chip on the field tile:** `Wet` / `Tile 62%` / `Blowout` with an icon. The field drawer gets a `Drainage` tab.
- **Drainage card** (field drawer):
  - `Installed: yes` and a grid summary (`15 m spacing, 1.1 m depth, 12 mm/day`).
  - Condition bar with `%`, effective coefficient, last inspection, outlet state (`open`, `blocked`), and annual maintenance due.
  - A waterlogging gauge with bands (`dry`, `moist`, `waterlogged`, `ponded`) and a trafficability badge (`workable`, `soft`, `too wet for machines`).
- **Install panel:** field map with the proposed grid, the available inputs with their valid ranges, `Price per acre x acres = total`, estimated days and an expected-relief sentence. If the engine uses a fixed default design, say so plainly ("The crew installs the standard grid") instead of showing dead inputs.
- **Blowout banner** on the field card: where, when, the coefficient penalty, the repair price and `Repair now`.
- **Maintenance card:** `250¢/acre grid + 1,200¢/acre waterway due each year` with `Pay` and `Defer` (and the consequence of deferring).
- **Compounding warning** in the irrigation dialog: `This field's outlet is blocked - watering now would pond the field` with `Unblock outlet` and `Irrigate anyway`.
- **Primary flow:** (1) the field chip turns wet after rain; (2) the player opens Drainage and sees the gauge and a ponded band; (3) they install the standard grid with a price preview; (4) over the next days the gauge falls and the trafficability badge turns workable; (5) a storm produces a blowout banner with a priced repair.

## Data and server needs

- Project drainage into `TurnContext.fields` (or a typed `drainage` block): `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl`, `pondDepthMm`, `waterFilledPoreSpace`, `trafficable`, `trafficabilityReason`, `blowoutProbability` and `maintenanceDueCents`.
- Add `install_tile` design inputs to the engine or return the fixed design in the result so the UI can show what was actually built.
- Include drainage assets in `EntityRecordView.detail` (`src/_elysia/app/src/sessions/records.ts:45-62`) or a dedicated view.
- Return structured repair data (`costCents`, `coefficientBefore`, `coefficientAfter`) and a trafficability delta.
- Surface the annual maintenance posting as a deadline/notice with `Pay` and `Defer` paths.
- Add an outlet block/unblock control with immediate state feedback in the Water card or field drawer.

## Accessibility

- Keyboard path field list -> Drainage tab -> install/repair -> confirm.
- Wetness and condition use words and icons as well as colour.
- Every number carries a unit (`mm/day`, `¢/acre`, `acres`); the grid summary has a table alternative.
- Reduced motion: field drying is a value change, not an animation.
- Tooltips explain `spacing`, `coefficient`, `blowout` and `trafficability`.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can install drainage on a wet field and see it dry without reading JSON or a tool name.
- [ ] The install price per acre, total and days are previewed and confirmed.
- [ ] Invalid spacing, depth or coefficient is refused inline with the valid range.
- [ ] A second installation on the same field is refused clearly.
- [ ] Waterlogging and trafficability change after installation and are shown with numbers.
- [ ] Condition decay and annual maintenance are visible and posted once.
- [ ] A blowout cuts drainage visibly and can be repaired with a price shown first.
- [ ] A blocked outlet is visible with an unblock action.
- [ ] Irrigation plus blocked drainage compounds, and the UI says so.

## Core dependencies (out of scope)

- Drainage coefficients, condition decay, maintenance rates and blowout probability are engine calibration.
- The soil-water interaction between drainage and irrigation is engine math.
- Storm intensity and soil temperature come from the weather engine.
- The trafficability effect on machine work is engine rules; the UI reads the resulting status.
