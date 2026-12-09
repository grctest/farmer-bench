# The intercrop-grazing farmer

## Verdict
Needs core work. Every intercrop tool is now reachable from Guided's More Tools index and Manual renders the entity fields that used to disappear, so a companion can be entered; but core C-60-1 still makes companion termination unreachable, which blocks the N-credit/residue payoff of the plant-graze-terminate loop.

## Player loop
- Read companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients.
- Plant one companion per field (clover, vetch or cereal rye), graze it within paddock-rest and residual rules, and terminate it for nitrogen credit and residue.
- Feed the herd partly off the companion, track manure return and reserves, and reconcile seed, grazing labor, feed value, nutrient return, competition, termination timing, yield and NAV.

## Required actions
Reads: `get_intercrop_status`, `get_field_status`, `get_herd_status`.
Companion lifecycle: `plant_intercrop` (`fieldId`, closed `companionId`), `graze_cover_crop` (`fieldId`, `herdId`, `days` 1–30), `terminate_intercrop` (`fieldId`).
Herd accounts: `manage_livestock action=feed|reserves`, `get_herd_status`.
Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Intercrop status (`get_intercrop_status`) | More tools (specialist, when available) | Yes: field picker, Inbox text | Job only | No companion card; output is journal/inbox text |
| Field status (`get_field_status`) | Button "Check a field" | Yes | Job only | No companion identity/age in the field summary |
| Herd status (`get_herd_status`) | Button "Check a herd" | Yes | Job only | No feed-reserve-from-companion context |
| Plant companion (`plant_intercrop`) | More tools (required args only) | Yes: `companion_id` renders free text (no closed enum) or a picker if matching records exist | Job only | No clover/vetch/rye selector, profile or seed-cost preview |
| Graze companion (`graze_cover_crop`) | More tools when a herd exists | Yes: field/herd pickers, days | Job only | No rest/residual/forage preview before grazing |
| Terminate companion (`terminate_intercrop`) | More tools | Yes: field picker | Job only | Core C-60-1 blocks termination through the work-order path |
| Feed herd (`manage_livestock action=feed`) | Button "Feed a herd": target only | Yes | Job only | No feed fields in Guided; `action=reserves` has no Guided entry |
| Records / ids | Records dialog lists every published id | Records dialog | n/a | Companion ids may not be published as records |

## Critical gaps
1. **Companion termination is still blocked in core (C-60-1).** `terminate_intercrop` needs a terminate order that `createTerminateWorkOrder` refuses for companion-only fields, so termination, N credit and residue cannot be realized. The UI can submit the tool but cannot complete the loop.
2. **No companion board.** The farm map, selected-entity panel and HUD show crop/stage/acres only; companion identity, age, forage kg, rest days, grazing history and termination credit have no dedicated surface.
3. **No closed companion picker.** `companionId` is accepted as a string. `entity-options.ts:41-98` only offers ids for record kinds present in the turn context, and `companion` is not one of them, so `schema-form.tsx:732-754` falls back to a free-text input. Clover/vetch/cereal rye/oats-nurse/cover mix are never presented with their forage, cost or N-credit profiles. Guided's generic dialog (`action-catalog.ts:544-561`) only shows required schema keys, so optional tuning fields require Manual.
4. **No graze preview or post-graze accounting.** Rest satisfaction, residual floor, days allowed, feed credit and labor cost are not shown before the graze; afterwards the herd feed reserve and manure return appear only in generic journal text or the "Since last turn" summary.
5. **Required entity fields can still block Manual staging.** `missingRequired` in `src/_astro/src/lib/tool-schema.ts:89-111` refuses to stage a required entity key when no matching records are published, even though the field itself now renders.
6. **AI cockpit remains generic.** It accepts a seed and model but no companion-integration brief or stance, so the strategy cannot be briefed.

## Recommended UX
- Add a companion chip to the field tile and a companion section to the selected-entity panel (identity, age, forage kg, rest days, grazing history, termination readiness and expected N credit).
- Publish the closed companion set with profiles and render it as an enum select (clover, vetch, cereal rye, oats-nurse, cover mix), with seed cost and initial forage in the hint.
- Before grazing, show a preview: rest satisfied, residual floor, days allowed, feed credit and labor cost; after the graze, show herd reserve and manure return in the delta.
- Let Guided's dialog show all schema fields (or add an "all fields" disclosure) instead of required-only, and don't block staging on an empty entity-option list.
- Keep `action=reserves` reachable in Guided, either as a curated herd chore or via a generic `manage_livestock` entry.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: core C-60-1 termination path. P1: companion board, closed companion picker and graze preview. P2: guided all-fields disclosure, herd-reserve action, AI brief.

## Acceptance script
1. Start a farm with a herd, then open More tools and search `plant_intercrop`; confirm the action opens with its required inputs.
2. In Manual, select `plant_intercrop`; confirm `companion_id` renders (free text or picker) instead of disappearing.
3. Enter a companion and submit; read the dispatcher result in the journal (no runtime claim is made here).
4. Open Records and confirm which companion/intercrop ids the farm publishes.
5. Open More tools, run `get_intercrop_status`, and confirm the output lands in the journal/inbox text.
6. Attempt `terminate_intercrop` and confirm the core C-60-1 termination block rather than an N-credit result.

## Core dependencies (out of scope)
- C-60-1 (Critical): `terminate_intercrop` requires a terminate order that `createTerminateWorkOrder` refuses for companion-only fields, so termination, N credit and residue payoff are unreachable. This must be fixed in core.
- M-60-1 is resolved: `fieldDecisionProjection` emits `field:*:cover_ready` with `requires terminate_intercrop` and `intercropAlerts` is published; the remaining count-only readout is L-60-1r.
- `manureHandlingEconomics` is only useful once it has a live settlement caller; that is engine-side.
- Opening-scenario/ruleset selection is still absent from the human session form, so a fixed-seed run can be configured but not a named opening scenario.

## Post-pass update
- **What changed since the first pass:** Guided gained a searchable More Tools index that lists every available tool (`GameScreen.tsx:816-824`, `tool-index-dialog.tsx:26-40`), including the intercrop tools through the specialist fallback in `action-catalog.ts:624-640`. Entity fields are no longer hidden: `schema-form.tsx:732-754` renders a hinted free-text input when no records exist and `:676-730` renders a picker when they do. Shop, Records, Crew and a session seed input are also now reachable. The verdict moved from **Not playable** to **Needs core work** because the frontend blocker is gone while the core termination blocker remains.
- **What still blocks it:**
  - Frontend-fixable: no companion board or detail card; no closed companion selector with profiles; no graze preview or post-graze reserve/manure delta; Guided shows required-only fields for specialist tools; a required entity key with no published records cannot be staged in Manual.
  - Core dependencies: C-60-1 termination for companion-only fields; `manureHandlingEconomics` settlement caller; opening-scenario/ruleset selection if reproducible persona setup is required.
