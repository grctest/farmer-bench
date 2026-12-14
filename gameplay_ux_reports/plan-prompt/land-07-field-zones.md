# Field zones - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-07-field-zones.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a complete 1-6 zone model with deterministic ids, an atomic writer, per-zone detail, alerts and zone-scoped planting/spraying/harvesting tools, but the dashboard has no zone board, zone editor, zone overlay or zone-aware work-order preview.

## What the prompt asks for

- Zones visible everywhere: on the map, the field card and work orders.
- Create zones from soil samples or draw them by hand, bounded to 1-6 whose acres add up to the field.
- Show each zone's soil and yield potential as a readable band, not a raw number.
- Allow zone-scoped planting, spraying and harvesting without silently becoming a whole-field order.
- Keep a heterogeneous field honest: the rollup exposes the lagging zone instead of averaging it away.
- Explain blocked zone work in plain language (spray interval, re-entry, plant-back, buffer).
- Persist zones, zone soil and zone history across seasons.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See zones on the field card | no | no | no | Field desk hints cover crop, moisture, nutrients, pests only (`field-desk.tsx:80-229`); the map draws one rect per field (`farm-board.tsx:167-234`) |
| Create zones from samples or a plan | no | partial | no | `define_management_zones` validates 1-6 zones, deterministic ids, acres tolerance, yield 0-200 (`advanced-systems.ts:2474-2580`); it is reachable only through the tool index (`tool-index-dialog.tsx:7-70`) |
| Edit zones by hand | no | no | no | No zone editor or map overlay; the only plan input is a raw JSON/array form field (`advanced-systems.ts:2490-2530`) |
| Show soil and yield potential as a band | no | partial | no | `get_management_zones` returns `yieldPotentialPct`, `soilClass`, share and prescriptions (`advanced-systems.ts:2582-2690`); no band words exist in the UI |
| Zone-scoped plant/spray/harvest | no | partial | no | Tools accept zone scope (`field-work.ts:645-678`); the target picker only knows field and herd (`action-dialog.tsx:153-185`), and no zone options exist (`entity-options.ts:46-140`) |
| Never silently widen to whole field | no | partial | no | The engine refuses mismatch (`field-work.ts:645-652`); the UI preview does not show zone chips or total acres, only generic detail rows (`action-dialog.tsx:249-330`) |
| Heterogeneous rollup names the lagging zone | no | no | no | Field conditions show a single stress-chip row per field (`crop-desk.tsx:975-1065`); `get_zone_alerts` exists server-side (`observability.ts:1528-1570`) but is not in any desk |
| Blocked zone reason in plain language | no | partial | no | Engine refusal text can surface through `OutcomeBanner` (`outcome-banner.tsx:190-260`); no next-valid-date or alternative-zone suggestion is rendered |
| Persist zone history across seasons | no | no | no | Zone history exists in state (`crop-zone-commit.ts:200-240`); no history view exists in the dashboard |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- Zones never reach `TurnContext`. The field observation is built by `projectFieldBlocks` (`observe-views.ts:2732-2870`) and carries no zones; zone data only exists inside tool results (`get_field_status`, `get_management_zones`, `get_zone_detail`).
- No zone board. Nothing renders zone name, acres, texture, yield band, crop, stage, moisture, trafficability or an alert chip in one place.
- No zone editor. The 1-6 count and acre-total validation is engine-side only (`advanced-systems.ts:2280-2400`); the player types a plan array into a generic form and learns about the gap from a refusal code.
- No map overlay or zone chips; zones cannot be selected, compared or inspected from the farm map.
- Zone-scoped work is recall-based: the player must type a zone id into a tool form. The 14-field target picker in `action-dialog.tsx:153-185` has no zone option, and `deriveInputs` falls back to a plain text input.
- The work-order preview does not show zone chips, per-zone acres, seed or product, cost, or a blocked zone with its reason.
- The rollup is averaged away: a lagging zone is not named anywhere, and `ZONE_STRESS_ALERT` cause chains (`observability.ts:1528-1570`) are never surfaced.
- No per-zone journal lines; a batch result is one envelope per tool call (`language.ts:66-76`).

## Proposed UX

- **Zones tab** on every field detail, with a zone board as a real table (caption, headers, one row per zone) and a compact card view on narrow widths.
- **Zone row**: zone name, acres, soil texture, a yield-potential bar with a band word (Excellent / Good / Fair / Poor), current crop and stage, moisture and trafficability, last scouted, and an alert chip that is text plus icon.
- **Rollup banner** above the table: "Field average 82% - but Zone 3 is at 41%. Inspect Zone 3." The outlier is always named; the average never hides it.
- **Zone editor**: the field outline with draggable zone shapes and a table underneath; a live acre counter against the field total; a zone-count chip against 1-6; a yield slider per zone; "Reset to samples".
- **Sample import**: paste or pick sample points, preview the derived zones, then commit. The preview names the source (samples vs plan) and the deterministic ids.
- **Zone-scoped work**: a "Work zones" entry point on the board that opens the existing action dialog with zone chips preselected, a total acres line, seed/product and estimated cost per zone, and any blocked zone with its reason and next valid date.
- **Zone briefing** in the inbox when a zone diverges: stage, next action, weather and the next enabling tool.
- **Empty state**: "This field has no zones yet. Create them from a soil sample or draw them by hand."
- Primary flow: notice an alert -> open the zone board -> compare zones -> select one or more -> preview -> commit -> read per-zone journal lines -> next season.
- **Map overlay** toggled from the field card, with a pattern-plus-label encoding and a keyboard table alternative.

## Data and server needs

- A `FieldZoneView` projection on `TurnContext`: zone id, name, acres, soil class/texture, yield potential, crop, stage, moisture, trafficability, alerts, last scouted, prescriptions. Today it only exists in tool payloads (`advanced-systems.ts:2650-2690`).
- A `ZoneAlertView` built from `buildZoneAlerts` (`observability.ts:1528-1570`) delivered to the inbox and the board.
- Zone-scoped target options (`zoneIds`) in `entity-options.ts`, and `zoneId` targets in the action dialog.
- Preview support that returns per-zone acres, cost, seed/product and block reasons for `plant_field`, `spray_field` and `harvest_field` (`field-work.ts:645-678`).
- Per-zone journal entries linking to a zone id, so the field rollup can reconcile.
- Zone history rows (past crops, yields, prescriptions) across seasons, sourced from the persisted zone state (`crop-zone-commit.ts:200-240`).

## Accessibility

- Zones use labels and hatch patterns as well as colour; the overlay is optional and never the only representation.
- The board is a semantic table with headers and a caption; dragging is never required - the editor table supports numeric acre edits.
- Yield potential is announced as a number with its band word; acre totals announce the gap to the field total.
- Keyboard path: field card -> Zones tab -> zone row -> action dialog; focus returns to the row.
- Reduced motion removes hover and overlay animation; the briefing updates statically.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can vary across its acres and that ordinary orders apply to the whole field.
- **Likely misconception:** zones are a cosmetic overlay. The board must show that a zone-scoped order changes acres, seed, cost and blocks, and the rollup must name the lagging zone.
- **First success:** create zones from samples, plant one zone, and see a per-zone journal line with the field total beneath it.
- **Teaching order:** view a sample-based zone set, edit one boundary, plant one zone, harvest one zone, read the rollup.
- **Safe practice:** the editor validates count and acre total before saving, and a refused zone order leaves every zone unchanged with the reason shown.

## Usability risks

- **Saving zones whose acres do not match the field** - prevention: a live acre counter against the field total and a 1-6 count chip; recovery: the counter highlights the gap and the draft stays open.
- **A zone order silently becoming whole-field** - prevention: the preview shows zone chips and total acres; recovery: the review requires an explicit whole-field choice.
- **A blocked zone spray with no reason** - prevention: the blocked zone names the interval, re-entry, plant-back or buffer; recovery: the preview shows the next valid date or another product.
- **Trusting the field average** - prevention: the rollup always names the divergent zone; recovery: one click opens that zone's history.

## Emotional experience and pacing

- **Before:** the field looks flat and simple.
- **During:** discovery and precision - reshaping the field into a neighbourhood.
- **After:** a sense of control when each zone gets what it needs.
- **Peak and ending:** the first per-zone harvest is the peak; the honest rollup that names the outlier is the ending.

## Juice and feedback moments

- **Zone created** (level 2): the zone rows appear with acres and a band label, and the acre counter settles to the field total; reduced motion: instant rows; sound: none.
- **Zone order committed** (level 2): per-zone journal lines post with the field total below; reduced motion: instant lines; sound: none.
- **Rollup flags a lagging zone** (level 1): the summary names Zone 3 and links to it, in plain words rather than an alarm; reduced motion: same; sound: none.

## Open questions

- Should yield potential be player-set, sample-derived, or both, and which wins when they disagree?
- How many zones are useful before management becomes fiddly - is six too many?
- Should a zone with no soil record block planting, or only warn?

## Acceptance criteria

- [ ] A student can create, edit and use zones without reading JSON or a tool name.
- [ ] The zone count and acre total are validated before the plan is saved.
- [ ] Each zone shows its soil, yield potential and current state.
- [ ] A zone-scoped order never becomes a whole-field order without an explicit choice.
- [ ] A blocked zone spray names the reason and the next valid date or zone.
- [ ] The field rollup names any lagging zone instead of hiding it in an average.
- [ ] Zone histories survive into the next season.
- [ ] Zones are readable by keyboard and screen reader.
- [ ] The AI trace shows the model's zone choices and zone-scoped calls as separate events.

## Core dependencies (out of scope)

- Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models (`crop-zones.ts`, `field-zones.ts`).
- Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules.
- Per-zone weather and microclimate come from the weather system; the UI displays them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - Zones never reach `TurnContext`. The field observation is built by `projectFieldBlocks` (`observe-views.ts:2732-2870`) and carries no zones; zone data only exists inside tool results (`get_field_status`, `get_management_zones`, `get_zone_detail`). - still open
  - No zone board. Nothing renders zone name, acres, texture, yield band, crop, stage, moisture, trafficability or an alert chip in one place. - still open
  - No zone editor. The 1-6 count and acre-total validation is engine-side only (`advanced-systems.ts:2280-2400`); the player types a plan array into a generic form and learns about the gap from a refusal code. - still open
  - No map overlay or zone chips; zones cannot be selected, compared or inspected from the farm map. - still open
  - Zone-scoped work is recall-based: the player must type a zone id into a tool form. The 14-field target picker in `action-dialog.tsx:153-185` has no zone option, and `deriveInputs` falls back to a plain text input. - still open
  - The work-order preview does not show zone chips, per-zone acres, seed or product, cost, or a blocked zone with its reason. - still open
  - The rollup is averaged away: a lagging zone is not named anywhere, and `ZONE_STRESS_ALERT` cause chains (`observability.ts:1528-1570`) are never surfaced. - still open
  - No per-zone journal lines; a batch result is one envelope per tool call (`language.ts:66-76`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
