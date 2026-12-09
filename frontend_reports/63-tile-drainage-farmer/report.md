# The tile-drainage farmer

## Verdict
Playable with manual fallback: Guided Farm covers only generic field work, but Manual can install tile, set outlets, repair blowouts and read drainage status; infrastructure asset maintenance is the part still blocked.

## Player loop
1. Read waterlogging, outlets, blowouts, condition and inspection dues per field.
2. Install tile where it pays, respecting spacing/depth/coefficient bounds and frozen-ground and cash gates.
3. Operate controlled drainage (outlet mode, block/unblock) and watch trafficability and work windows.
4. Repair storm blowouts promptly and keep ditches, culverts, lanes and entrances inspected.
5. Work fields earlier, harvest, and compare tiled versus neglected fields through yield, maintenance cash and NAV.

## Required actions
- Orientation: `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, `get_infrastructure_status`.
- Installation and operation: `install_tile`, `repair_tile`, `manage_water_ops action=outlet|block|unblock`.
- Infrastructure: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`.
- Field payoff and settlement: `start_work_order` (tillage/planting), `harvest_field`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Drainage status | Missing | Yes (read-only) | Job only | No drainage card; output lands in Inbox |
| Install tile | Missing | Yes (`fieldId` plus design fields) | Job only | No Guided action; no cost/design preview |
| Repair tile | Missing | Yes (`fieldId`, machine, operator) | Job only | No blowout list or repair prompt |
| Water outlet / block | Missing | Yes (`fieldId`, mode/verb) | Job only | No outlet control on the field card |
| Infrastructure register/inspect/repair | Missing | Blocked | Job only | `asset_id` is hidden; no asset picker |
| Field tillage / planting | Yes (`start_work_order`, operation=till) | Yes | Job only | No trafficability reason shown when refused |
| Time advance | Yes | Yes | n/a | No frozen-ground or work-window prompt |

## Critical gaps
1. **Guided has no drainage surface.** `action-catalog.ts:41` contains no tile, outlet, repair or infrastructure action; only the generic till action reaches `start_work_order`.
2. **Infrastructure asset ids are unreachable in Manual.** `schema-form.tsx:378` hides optional entity fields with no records, and `PlayScreen.tsx:239-274` has no `assetId` options, so register/inspect/repair asset forms cannot name an asset.
3. **No drainage board.** Waterlogging, outlet mode, blowout state, condition and inspection dues are not summarised; the player must read raw Inbox text.
4. **No design or cost preview.** Spacing, depth and coefficient enter as bare numbers with no catalog cost or expected trafficability gain.
5. **No seed control.** Fixed-seed comparison of tiled, neglected and blocked-outlet fields is not configurable from the session form.

## Recommended UX
1. Add Guided chores **Install tile**, **Set drainage outlet**, **Repair tile** and **Inspect infrastructure** with field/asset targets and engine-derived cost previews.
2. Add a **Drainage** card per field: waterlogging, outlet mode, blowout flag, condition, next inspection, and a one-click repair.
3. Populate infrastructure assets from `get_infrastructure_status` as session entities, or render a hinted free-text id instead of hiding the field.
4. Show the trafficability/work-window reason when a field operation is refused, with a link to the drainage action.
5. Add seed input to the session forms.

## Priority
P1: infrastructure asset picker (blocks register/inspect/repair). P2: Guided tile/outlet/repair chores and drainage card. P3: design preview and seed input.

## Acceptance script
1. Start a farm and open a wet field; confirm no drainage chore exists (current) or open Install tile after the fix.
2. Enter spacing/depth/coefficient; the dialog shows catalog cost and expected drainage gain.
3. Install; the Drainage card shows tile, outlet mode and condition.
4. Block the outlet, advance a rainy phase, and confirm waterlogging rises and a field operation is refused with a drainage link.
5. Repair a blowout and confirm the work order and condition recover.
6. Open `/play`, select `inspect_infrastructure_asset`, and confirm the asset selector renders.
7. Compare tiled and neglected fields over the same seed.

## Core dependencies (out of scope)
- M-63-1: storm blowout work orders are unbound and lack a `repair_tile` activation alias, so drainage stays throttled at 15%.
- M-63-2: no drainage lens in the affected audit surface.
- All required tools exist in `TOOL_REGISTRY`.
