# The pasture and grazing-lease farmer

## Verdict
**Needs core work** - leasing, pasture assignment, grazing, water heating and rotation tools are all reachable through More tools/Manual, but `rotate_pasture` and `fence_check` still cannot receive a paddock id from the form, so a herd cannot be moved through a rotation.

## Player loop
- Orient before grazing: herd forage demand, leased acres/AUM, standing forage, paddock rest and residual, water, fence, and stocking density.
- Take pasture by the acre or by the AUM, then turn the leased field into grazable paddocks.
- Rotate on rest/residual rules, graze the paddock that is ready, and let the vacated one recover.
- Keep water heated and fences checked, winter-feed stored forage when grass stops, and turn grass into herd condition.
- Repeat at least two rotation/rest cycles inside 365 days and settle rent, mortality, and terminal NAV.

## Required actions
- Reads/orientation: `get_herd_status`, `get_field_status`, `manage_pasture action=status`, `check_rotation`, `get_lease_status`, `get_observation`.
- Leasing: `lease_pasture` (acres + rate/acre or AUM + rate/AUM), `negotiate_lease`, `give_lease_notice`, `terminate_lease`.
- Enabling: `assign_pasture`, `establish_paddock`, `fence_check`, `heat_paddock_water`.
- Grazing: `rotate_pasture`, `graze_paddock`.
- Herd and economics: `buy_livestock`, `manage_livestock` feed/water/sell, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Read pasture status | Yes (`manage_pasture`, field target) | Yes | Partial | Guided can only reach `status`; no assign/cut |
| Assign/release pasture acres | Partial (More tools `assign_pasture`) | Yes (action + acres typed) | Partial | Guided pasture dialog has no `action` or `acres` control |
| Take a pasture lease | Partial (More tools `lease_pasture`) | Yes (`lease_pasture` form) | Partial | No Guided entry; no lease card |
| Lease list/rent terms | Partial (More tools `get_lease_status`) | Yes (inbox) | Partial | Output is prose/raw JSON, no lease card |
| Rotation check | Partial (More tools `check_rotation`) | Yes (inbox) | Partial | No rest/residual board anywhere |
| Rotate/graze | Partial (More tools; `rotate_pasture` lacks a paddock field, `graze_paddock` has one) | Partial (same schema) | Partial | Cannot move the herd to the next paddock |
| Paddock fencing/water | Partial (More tools; `fence_check` lacks a paddock field, `heat_paddock_water` has one) | Partial (same schema) | Partial | No paddock field in two forms |
| Herd feed/water/status/sell | Yes | Yes (herd picker) | Partial | Works, but no forage-demand context |
| Rent/lease deadline | Partial | Yes | Partial | Guided deadline line drops `enablingTool` |
| Fixed-seed replay | Yes (seed field) | Yes (seed field) | Yes (seed field) | Fields exist, but there is no grazing-lease preset |

## Critical gaps
1. **Guided "Manage pasture" cannot do what its label promises.** `manage_pasture` is curated with only a `field_id` target and no `extraInputs` (`action-catalog.ts:165-174`), so the dialog renders only the field selector. Confirming submits `{field_id}` and the handler defaults to `action=status`. Assign, release, and hay/silage cut are unreachable from that chore; `assign_pasture` is only a generic More tools entry.
2. **No lease surface.** The lease tools are reachable through More tools, but there is no lease card. Rent appears only as a line in the Deadlines tab (kind, days, amount), with no acres/AUM basis, rate quote, lease id, or link to the lease tool.
3. **No rotation board.** Rest days, residual height, stocking density, paddock water, and fence state are never rendered. `check_rotation` output lands in the inbox as text, and `observation.rotation` is not projected by `TurnContext`.
4. **Paddock and lease ids are still hand-typed, and two forms lack the paddock field.** Records now lists paddock ids and `buildEntityOptions` supplies `paddockId` when a schema names it (`entity-options.ts:69-94`), and `graze_paddock`/`heat_paddock_water` do expose `paddockId`. But `rotate_pasture` (which moves the herd) and `fence_check` do not: `paddockId` is absent from their provider schemas (no per-tool fallback entry; it is not a common key), and `TOOL_FORM_OVERRIDES` has no entry for either (`src/_astro/src/lib/tool-form-overrides.ts:71-115`).
5. **Guided loses the enabling-tool hint.** The Manual AlertList/DeadlineList render `enablingTool` as a clickable chip; the Guided AlertsTab/DeadlinesTab show plain summaries (`journal-panel.tsx:243-285`).
6. **No structured observation viewer.** Lease, forage, and rotation facts are visible only by calling `get_observation` in Manual and reading the inbox text.

## Recommended UX
- Add a **Pasture card** to Guided: leased acres/AUM and rent due, forage kg/ha, paddocks with rest days/residual/water/fence, and buttons Assign, Rotate, Graze, Lease more. Feed it from `get_lease_status`/`check_rotation` output or `observation.rotation`.
- Extend the pasture action with `action` (status/assign/cut) and `acres` inputs, and promote `rotate_pasture`, `graze_paddock`, `fence_check`, and `heat_paddock_water` to first-class chores with field/paddock pickers.
- Add `TOOL_FORM_OVERRIDES` entries for `rotate_pasture` and `fence_check` that inject the paddock field now, and fix the fallback key surface in core.
- Map lease-agreement records to a `leaseId` entity option and add "Use in form" from Records rows.
- Render `enablingTool` as a chip in Guided alerts and deadlines.
- Add a "grazing lease" preset to human session creation.
- Add an observation inspector ("Farm facts") that renders redacted observation sections as tables.

## Priority
**P1** - Manual can lease, assign, graze, and heat water, but cannot move a herd to the next paddock; Guided's pasture action is also misleading. Fix the two missing paddock fields and add the Pasture card before adding more crop breadth.

## Acceptance script
1. Start Guided Farm with the default opening and a 365-day horizon; confirm a seed field is available.
2. Select a field, choose "Manage pasture": the dialog shows only the field selector, no Action or Acres. Confirm and observe the journal reporting pasture status; no acres are assigned.
3. Open More tools, run `lease_pasture` with `acres=40` and `rateCentsPerAcre=1500`, then run `get_lease_status`; the inbox lists the lease id.
4. Run `assign_pasture`, then `check_rotation` and `graze_paddock` (it has a paddock field); each result appears in the inbox. Open `rotate_pasture` and `fence_check`: neither form has a paddock field, so the herd cannot be moved to the next paddock or the fence inspected from the UI.
5. Advance a phase: the Deadlines card shows the rent obligation (Guided: kind/days/amount only; Manual: also the enabling-tool chip).
6. Open `/ai`, launch a run with driver `ai`, provider `mock`, seed `1`; confirm there is no field to load this persona prompt and no way to attach the run to the current session.

## Core dependencies (out of scope)
- No core tool is missing for the loop: `lease_pasture`, `assign_pasture`, `establish_paddock`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`, and `get_lease_status` all exist in `src/farmbench`.
- Generated provider schemas omit the paddock target for `rotate_pasture` and `fence_check`; adding `paddockId` to their fallback key surface (or a frontend form override) is required before the rotation loop can be played.
- Known core issues carried by the scenario notes (not frontend fixes): F1 `pastureIntake` debits only the first eligible leased field while stocking density aggregates all `pastureAcres`; F2 `lease_pasture` lists honored rate inputs in `ignoredArgs`; F3 the 65th paddock throws `TypeError`.

## Post-pass update
- **What changed since the first pass:** the Shop now opens from the Guided header, More tools reaches the pasture, lease and rotation tools, Records/entity pickers expose paddock ids, and both human creation forms accept a seed. **The verdict did not move**: `rotate_pasture`/`fence_check` still have no paddock field and there is still no pasture card.
- **What still blocks it:** *Frontend-fixable:* Pasture card, `action`/`acres` inputs on the pasture chore, `TOOL_FORM_OVERRIDES` for the two paddock forms, enabling-tool chips, observation inspector. *Core dependencies:* `paddockId` in the generated schema surface, F1 pasture-intake allocation, F2 ignored rent args, F3 paddock overflow.
