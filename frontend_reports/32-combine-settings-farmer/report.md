# The combine-settings farmer

## Verdict
Needs core work: V32-01 still makes the tuning levers ineffective, and Guided still cannot collect them because the optional combine-settings fields are not rendered; More Tools now lists the machinery tools and Shop/Crew are reachable, but the machinery dialogs open with no controls and there is no header or loss feedback. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Read field maturity/trafficability, machine condition, operator qualification and work-window readiness.
2. Service and refuel the machine; repair breakdowns; keep the header matched to the crop.
3. Harvest with per-crop/per-condition settings (cylinder/concave, fan, ground speed, rotor, sieve).
4. Watch rotor loss, cracked grain, rock ingestion and downtime; adjust next pass.
5. Settle loss-adjusted yield, grade and dockage, then repair/wear the fleet for the next field.

## Required actions
- Orientation: `get_field_status`, `get_machinery_status`, `get_action_capacity`, `get_work_orders`.
- Readiness: `schedule_maintenance`, `repair_machine`, `manage_shop`, `calibrate_equipment`, `refuel`.
- Tuning: `harvest_field` with `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`.
- Header/rocks: `configure_machine` or the harvest order's `headerId`.
- Timing and settlement: harvest completion, cracked-grain/grade report, fuel/wear/repair ledger, NAV.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_field_status` | Covered | Yes | Job only | No work-window/frost badge |
| `get_machinery_status` | More tools (read; no inputs) | Yes (read-only tool) | Job only | Machines appear only as form pickers; no machine panel |
| `get_action_capacity` | More tools | Yes | Job only | No crew/round capacity view |
| `get_work_orders` | More tools | Yes (list + tool) | Job only | Guided never shows queued harvest orders |
| `schedule_maintenance`, `manage_shop` | Listed in More tools; dialogs have no controls; the Shop equipment tab only routes to buy-machine | Yes | Job only | No service planning form in Guided |
| `repair_machine` | Listed in More tools; dialog has no controls | Yes (dealer defaults) | Job only | No repair action even when a machine is down |
| `calibrate_equipment`, `refuel` | Listed in More tools; dialogs have no controls | Yes | Job only | No calibration or fuel in Guided |
| `harvest_field` settings | Partial (only machine/operator) | Yes (all numeric fields render under More options) | Job only | Tuning fields never render in Guided; V32-01 rejects them in core |
| Header selection (`headerId`, `configure_machine`) | `configure_machine` listed but dialog empty | Partial (`header_id` free text) | Job only | No header catalog picker |

## Critical gaps
1. **Combine settings are unreachable in Guided.** The harvest chore (`src/_astro/src/game/action-catalog.ts:101-110`) adds only `machine_id` and `operator`; `deriveInputs` renders required keys plus those extras (`:544-561`). The tuning fields are optional and never appear. Core V32-01 also rejects them at validation, so even Manual cannot make them effective.
2. **No machinery management surface.** Guided has no machinery card; More Tools lists repair, service, calibrate, refuel and configure (`action-catalog.ts:624-640`), but those tools have no required argument groups, so each dialog renders no machine picker or fields (`:544-561`). The Crew panel manages workers, not machines (`workforce-panel.tsx:12-17`).
3. **No header/rock feedback.** `headerId` is not supplied with options by `entity-options.ts:41-99`, and nothing in either UI shows rock-trap state, stone load or header mismatch before the attempt; Manual falls back to a text input (`schema-form.tsx:732-754`).
4. **No work-window or timing evidence.** The HUD shows today's weather (`src/_astro/src/game/view-model.ts`), but the combine's window, frost risk and trafficability are not surfaced at the harvest decision.
5. **Loss feedback is a one-line journal entry.** Rotor loss, cracked grain and downtime arrive as result text in the journal, with no before/after comparison to tune the next pass.
6. **The AI cockpit runs a generic agent.** It cannot be configured with the combine persona or intervene in a live run (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Machinery** card to Guided: condition, fuel, out-of-service, repair days, header fitted, with Repair, Service, Calibrate and Refuel actions backed by the existing tools.
2. In the harvest dialog, add an **Advanced combine settings** disclosure with bounded numeric inputs and catalog-derived defaults, plus a live dry-run estimate of loss/cracked-grain tradeoffs (only once core accepts them).
3. Add a header picker sourced from the machine/header catalog instead of a free-text id.
4. Show a work-window badge (trafficable / frost risk / moisture) on each field row and in the harvest dialog.
5. After harvest, show a loss breakdown card (rotor, cracked, header, rocks) with "adjust and re-harvest" suggestions for the next field.
6. Surface queued harvest work orders with activate/cancel controls in Guided.
7. Let specialist dialogs expand optional fields so the machinery tools are usable from More Tools.

## Priority
P1 - High. Machine tuning is the persona's entire edge, and the UI currently exposes neither the levers nor the recovery actions; V32-01 means core must move first for the settings path.

## Acceptance script
1. Start a fixed-seed 365-day farm (seed and horizon inputs now exist).
2. Open More tools and search `repair_machine`; confirm the dialog has no machine control (current) or the new Machinery card after the fix.
3. In Manual, open `repair_machine`; confirm the machine picker renders.
4. Open Harvest; confirm only machine/operator are offered and no cylinder/fan/speed/rotor/sieve fields appear.
5. In Manual, open `harvest_field`; confirm the tuning fields render under More options and note that core V32-01 blocks them.
6. Open Shop → Equipment; confirm the buy-machine form is reachable.
7. Open the Crew panel; confirm worker hire/manage/train shortcuts exist but no machine service.
8. In the AI cockpit, launch a generic run and confirm no combine-specific configuration or live intervention exists.

## Core dependencies (out of scope)
- V32-01: combine settings are unreachable at validation, so the advertised tuning levers cannot change harvest results. This is the blocking core issue.
- Header mismatch was reported fixed; the double-count guard stays Low.
- All required tools exist in `TOOL_REGISTRY`.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are reachable in Guided (`GameScreen.tsx:606-629`, `:810-835`), the Crew panel exposes hire/manage/train (`workforce-panel.tsx:12-17`, `:130-143`), and tillage actions were added to the chore catalog (`action-catalog.ts:53-62`, `:156-164`). Manual renders all schema fields with entity pickers or hinted text (`schema-form.tsx:676-730`, `:732-754`, `:889-927`). Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The two old frontend gaps "Shop unreachable" and "no seed control" are resolved. The verdict is unchanged at **Needs core work**.
- **What still blocks it:**
  - Frontend-fixable: no Machinery card; specialist machinery dialogs show no optional fields; no combine-settings disclosure; no header picker; no work-window badge or loss breakdown.
  - Core dependencies: V32-01 rejects combine settings at validation.
