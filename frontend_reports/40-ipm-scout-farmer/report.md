# The IPM threshold-scout farmer

## Verdict
Needs core work: Guided can scout and spray, and More tools now reaches scouting history, paid visits, beneficial releases and work-order activation, but there is no threshold/resistance board, generic weeding or spraying work orders still cannot be created in Guided, and core's open High finding means degree-day pressure never reaches stand infection state, so restraint-based IPM cannot be fully played.

## Player loop
1. Read pest pressure, crop stage, scouting recency, resistance and sensor precision.
2. Scout on schedule (free walk vs paid visit) and compare cost, freshness and zone scope.
3. Check degree-day, leaf-wetness, infection and economic thresholds; decide treat or wait.
4. Treat inside label rules, or release beneficials / weed mechanically when that is cheaper.
5. Rotate modes of action to avoid resistance; watch the same-mode streak.
6. Compare threshold discipline with calendar spraying and a no-treatment control.

## Required actions
- Orientation: `get_field_status`, `get_scouting_history`, `get_observation`.
- Scouting: `scout_field`, `scout_field_visit focus=pest|weed`.
- Treatment: `spray_field`, `activate_work_order`.
- Alternatives: `release_beneficials`, `start_work_order operation=weed tool=weeder|hoe` then activation.
- Trajectory: `fieldMoaResistance` in observation; `projectResistanceTrajectory` has no live caller.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_field_status` | Covered | Yes | Job only | No pest pressure/threshold emphasis |
| `get_scouting_history` | Partial (More tools) | Yes (read-only) | Job only | No scouting timeline or freshness |
| `scout_field` | Covered | Yes | Job only | No advice/recommendation surfaced |
| `scout_field_visit` | Partial (More tools) | Yes, with focus enum | Job only | Paid scout option is a generic form, not a chore |
| `spray_field` | Covered | Yes | Job only | No threshold or resistance warning before spray |
| `activate_work_order` | Partial (More tools) | Yes, work-order picker | Job only | Activation is buried; no queue view |
| `release_beneficials` | Partial (More tools) | Yes | Job only | Field picker; beneficial id typed |
| `start_work_order` (weeder/hoe) | Partial (till only) | Yes | Job only | More tools adds no generic `start_work_order` because the till chore already claims that tool |
| Resistance view | Missing | Partial (raw observation) | Job only | No streak or trajectory display |

## Critical gaps
1. **No IPM decision surface in Guided.** The curated catalog (`src/_astro/src/game/action-catalog.ts:42-338`) has scout and spray but no threshold board, scouting history, paid visit, beneficials or activation chore; those tools appear only as generic More tools entries (`action-catalog.ts:624-640`).
2. **Scouting advice is not connected to treatment.** The scout result is journal text; there is no threshold board showing pressure vs economic threshold, no "treat/wait" recommendation and no one-click path to the right tool.
3. **Work orders are still dead ends in Guided.** `start_work_order` is exposed only as tillage (`action-catalog.ts:53-62`), and because that definition claims the tool name, `buildGameActions` does not add a specialist `start_work_order` entry (`action-catalog.ts:624-640`). `activate_work_order` is now reachable through More tools, but there is no weed/spray order to activate.
4. **No resistance visibility.** `fieldMoaResistance` is hidden in raw observation and the projection has no live caller.
5. **No scouting history surface.** Recency, zone scope and past findings are readable only by opening `get_scouting_history` from More tools and reading the inbox.
6. **The AI cockpit is generic** with no persona configuration or live steering (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add an **IPM board** to Guided: per field, pest pressure, degree-day, infection risk, economic threshold, resistance streak and a Treat / Wait / Scout / Beneficials recommendation.
2. Make scout results produce a recommendation card with the exact next action and its cost.
3. Add a scouting timeline with freshness and compare free vs paid visit.
4. Add release-beneficials and mechanical-weeding chores with target matching and cost.
5. Show a resistance streak badge on the spray dialog and warn on same-mode repeats.
6. Add Activate/Cancel to queued work orders everywhere in Guided, and expose a generic work-order chore rather than only the till variant.
7. Expose zone and pest ids as entity options; Records already supplies zone ids when zones exist.

## Priority
P1 - High. The persona's edge is restraint, and the UI gives no threshold evidence, no alternatives and no way to create the work it can now activate.

## Acceptance script
1. Start a fixed-seed 365-day farm with a planted field.
2. Guided: scout a field and verify the recommendation card shows pressure, threshold and next action.
3. Choose Wait, advance, and re-scout; verify pressure and history update.
4. When pressure crosses threshold, spray from the recommendation and activate the work order.
5. On another field, release beneficials and verify persistence and cost; compare with a spray.
6. Create a weeder work order and activate it; verify labour/fuel/wear cost and a seedbank effect.
7. Spray the same mode twice and verify the resistance warning appears.
8. Manual: run `get_scouting_history` and verify zone/pest pickers exist.
9. AI: launch a generic run and confirm no IPM-persona configuration or live intervention exists.

## Core dependencies (out of scope)
- H-40-1: `pestDegreeDayPressure` has no caller, so advisory pressure never reaches stand infection state.
- M-40-3 (scouting applicability for crops without a pest profile) is reported fixed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`; More tools can open them only when `availableToolsForState` admits them.

## Post-pass update
- **What changed since the first pass:** More tools now reaches `get_scouting_history`, `scout_field_visit`, `release_beneficials` and `activate_work_order`, and Records/entity pickers supply field and zone ids. **The verdict did not move**: the UI still has no threshold or resistance surface, a generic `start_work_order` is still unavailable in Guided, and H-40-1 remains open.
- **What still blocks it:** *Frontend-fixable:* IPM board, scout recommendation card, scouting timeline, resistance badge, generic work-order chore, work-order queue. *Core dependencies:* H-40-1 degree-day pressure reaching infection state, and resistance trajectory exposure.
