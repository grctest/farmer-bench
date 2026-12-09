# The flower-zone specialist farmer (per-zone cuts and lot integrity)

## Verdict
Needs core work: zone tools remain `realism_v1`-gated with no live parity caller, and even though More tools now exposes them when available and Records supplies zone ids, the UI has no zone map or per-zone cut card and Guided still cannot create zone-scoped work orders.

## Player loop
Create or inherit management zones, plant bloom crops by zone, record a cut count and grade for each zone, mint a distinct lot per zone per cut, hold stems without converting them to grain units, and repeat cuts so zone-level parity can be compared. Every cut, unit, quality value, and lot must be attributable to a zone and survive the field rollup without loss.

## Required actions
- Orient: `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status`.
- Zone setup: `define_management_zones` (via the management-zones tool), validated against zone minimum/maximum and acre totals.
- Per-zone planting: `start_work_order` with `zones`/`zoneId`/`zoneIds` (the zone-scope parser lives in `registry-work-order-zones.ts`).
- Per-zone cut: `start_work_order` harvest with the same zone scope.
- Units/lots: `get_inventory`, `manage_storage` `hold_flowers`.
- Observe and advance: `get_zone_alerts`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Discover zones | Partial — More tools `get_management_zones` with field picker, result in Inbox | Yes | Job only | No zone card or map; zones are invisible unless the player runs the read tool |
| Create zones | Partial — More tools `define_management_zones` with a repeatable nested zone object editor | Yes | Job only | No template, no zone acre totals or bounds feedback before submit |
| Select a zone | Partial — scalar `zoneId` gets a picker from Records; `zoneIds` arrays render as comma-separated text | Partial — same form renderer | Job only | No multi-select entity picker |
| Plant by zone | None — Guided "Plant a crop" calls whole-field `plant_field`; Guided till uses `start_work_order` but never renders optional zone scope | Yes — zone scope on work-order creation | Job only | No multi-zone selector; no per-zone seed/acre preview |
| Cut by zone | None — Guided "Harvest a field" is whole-field | Yes — harvest work order with zone scope | Job only | No per-zone cut count, grade, or lot display |
| Per-zone quality/units | Partial — More tools `get_zone_detail` | Yes | Job only | No vase-life or stem-unit row in the HUD |
| Repeat-cut parity | None | No view; compare raw Inbox entries by hand | Job only | No parity table across zones |
| Zone alerts | Partial — More tools `get_zone_alerts` plus generic Journal alerts | Yes | None | Zone alert rows are not linked to an enabling tool in Guided |
| Weather | Partial — HUD weather line | Yes — WeatherCard 7-day outlook | Job only | No zone-level microclimate display |

## Critical gaps
1. **No zone UI exists.** The farm board draws fields, herds, and buildings only (`farm-board.tsx` has no zone references); zones never appear as map shapes, rows, or selectable entities.
2. **Zone scope is not reachable from Guided.** Guided plant and harvest call `plant_field`/`harvest_field` for the whole field (`action-catalog.ts:42-338`); zone-scoped work orders exist only through Manual `start_work_order`, and the till chore's claim on that tool prevents a generic specialist entry (`action-catalog.ts:624-640`).
3. **Zone ids are only partly selectable.** Records now supplies `zoneId`/`zoneIds` entity options when zones exist (`entity-options.ts:69-94`), but array-of-string fields such as `zoneIds` still render as a comma-separated text input (`schema-form.tsx:582-611`).
4. **Per-zone evidence is Inbox-only.** Cut count, grade, and vase life (exposed by zone observability) are readable through `get_zone_detail` but never rendered as a zone table or trend.
5. **The ruleset gate is invisible.** Session creation has no ruleset/realism selector (`protocol.ts:516-531`), so a player cannot know whether zone tools are available in the run they just started; only the AI job form has a difficulty selector.
6. **No repeat-cut comparison.** There is no screen that puts zone A and zone B cuts side by side.

## Recommended UX
- Add a **zone overlay** to the FarmBoard: zones drawn within each field, colour-coded by stand/quality, selectable.
- Add a **Zones card** for the selected field: id, acres/share, soil state, current stand, cut count, grade, vase life remaining, and lot ids, with a per-cut history.
- Add **zone multi-select** to the plant/harvest/irrigate/spray work-order dialogs, showing the resolved acre total and a warning when zones disagree.
- Add `zoneId` to the context selection model and render array zone fields with the same entity picker as scalar ones.
- Add a **repeat-cut parity** table comparing zones by cut number, count, grade, and lot structure.
- Show the active **ruleset/realism** level in the session badge and, if the run API supports it, a selector at creation.

## Priority
- **P0 (core):** zone availability under a selectable ruleset and a live zone-planter parity path. No UI can compensate for a gated engine.
- **P1:** zone map overlay, zone card, zone picker, and zone-scoped Guided actions.
- **P2:** parity table and per-zone P&L.

## Acceptance script
1. Start a farm under the recorded standard ruleset. In Manual mode, search the tool list for `define_management_zones`, `get_management_zones`, and `get_zone_detail`. Record whether they are available or gated.
2. If available, define two zones on one field through the nested zone editor. Confirm no acre-total validation appears before submit.
3. Read zones with `get_management_zones`. Confirm the result lands only in the Inbox.
4. Create a planting work order with `zones: [zone-1]`. Confirm the zones input is a text/JSON field with no multi-select picker.
5. Harvest one zone, then read `get_zone_detail`. Confirm cut count, grade, and vase life appear only in the raw result.
6. Repeat the cut in each zone and try to compare them. Confirm no parity table exists.
7. Confirm the farm board never renders zones and Guided Farm offers no zone-scoped chore.

## Core dependencies (out of scope)
- **ZO-04:** zone tools are `realism_v1`-gated; under the recorded `standard` control the whole-field flower cycle is canonical and `zoneStandPlanterParity` has no live caller. Needs core/ruleset work in `src/farmbench`.
- **AUD-02:** no flower heat branch, so per-zone bloom quality is only generically weighted.
- Any missing stem/bunch unit or zone lot namespace at the core owner is a core dependency, not a frontend fix.

## Post-pass update
- **What changed since the first pass:** More tools exposes the zone tools when the ruleset makes them available, Records/entity options supply zone ids for scalar fields, and the Shop, crew panel and seed entry now exist. **The verdict did not move**: ZO-04 still gates the loop, there is no zone UI, and zone-scoped Guided work is still impossible.
- **What still blocks it:** *Frontend-fixable:* zone overlay/card, multi-select zone inputs, parity table, zone-alert links, a ruleset badge. *Core dependencies:* ZO-04 realism gating and live parity, a ruleset selector on the session API, AUD-02 flower heat quality, and stem/bunch zone units.
