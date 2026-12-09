# Lane - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-03-lane.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Lane assets, inspection, repair and access gating exist in the engine with alert and Manual tool access, but there is no lane row, blocked-work banner or service panel.

## What the prompt asks for

- A `Roads and access` group with a lane row showing condition and `Inspect in N days`, a `Field access` chip, and the inspection day on the deadline wall.
- A blocked-work-order banner naming the field and lane, with `Repair lane`, `Queue work`, `Choose another field`.
- A lane card: id, condition bar, due day, overdue chip, `Serves: Field 5, Field 6`, last inspected, calendar marker.
- A repair sheet: machine, crew, days, cost, condition after, `Days of access this restores`, and the queued work it unblocks.
- A service panel listing each field as `reachable` or `blocked` and the waiting work orders.
- A calendar view comparing inspection/repair with planting and harvest windows.
- Paused work orders that keep their place in the queue and resume after repair; receipts for inspection, failure, storm, repair, NAV.
- An AI cockpit access watchlist with the model's calls and resumed work.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lane row with condition/due/access chip | no | partial | no | No Roads and access group; `get_infrastructure_status` gives condition/due/service text |
| Blocked-work banner with next actions | no | no | no | Work orders are listed (`EntityList` / `workOrders`) but blocked state and queue/resume are not surfaced |
| Lane card with served fields | no | partial | no | Status tool has field gate fields per field; no card |
| Repair preview (`Days of access restored`) | no | partial | no | `repair_infrastructure_asset` generic form/preview |
| Service panel reachable/blocked | no | no | no | No per-field access panel |
| Calendar view | no | no | no | Only generic `DeadlineList` grouping |
| Receipts / NAV | no | partial | no | Last-turn card; no NAV line |
| AI access watchlist | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Roads and access group and no blocked-work banner; `action-catalog.ts` has no lane verbs.
- `TurnContext.workOrders` is a raw array shown as a summarized list in Manual only; the Guided Farm never shows paused work orders.
- The field-access block exists in `get_infrastructure_status` output only when the tool is called; it is not projected into `TurnContext`.
- There is no calendar or deadline-wall view tying lane inspection to planting/harvest windows.
- `RecordsDialog` shows lane ids without condition or blocked state.

## Proposed UX

- **Roads and access group**: lane rows `Lane L-2 · condition 48% · inspect in 6 days · Field access`, with `Inspect`, `Repair`, `Improve`.
- **Blocked-work banner** above chores: `Field 5 cannot be reached: lane L-2 has failed.` Buttons `Repair lane`, `Queue work`, `Choose another field`. Queuing puts the work order in a `Paused` section of the plan tray.
- **Lane card**: condition bar, due day, overdue chip, served fields with reachable/blocked words, last inspected, calendar marker.
- **Repair sheet**: machine, crew, days, cost, condition after, `Days of access this restores`, list of queued orders that will resume.
- **Service panel**: per field `reachable` / `blocked`, with waiting work orders.
- **Calendar strip**: inspection due and planned repair plotted against planting and harvest windows (text list alternative).
- **Primary flow**: (1) row shows due soon; (2) try to start field work and see it paused with the banner; (3) inspect; (4) repair preview; (5) confirm; (6) job completes, plan entry turns active; (7) receipt shows cost vs lost days.

## Data and server needs

- Add an `access` projection to `TurnContext`: lane assets with condition/due/failed, served field ids, reachable/blocked, and paused work order ids with reason and resume order.
- Expose work-order pause/resume state as structured fields (status, blocking asset, queued position), not just a raw array.
- Include lane inspection deadlines with `enablingTool` in the Guided journal/deadline wall.
- Expose a repair preview with access restored and work orders resumed.
- Redaction: keep access status and dates; hide seeded risk inputs.

## Accessibility

- Condition is a number and a word, not colour alone.
- The blocked banner is announced politely and is keyboard reachable.
- The calendar has a list alternative.
- Amounts and days carry units and separators.
- `prefers-reduced-motion` keeps the access change instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a failed lane stops field work.
- [ ] The lane card shows condition, due day and served fields.
- [ ] Repair visibly reopens access and resumes queued work.
- [ ] The blocked banner always names the lane and offers a next action.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned.
- The observation projection needs an asset list for the watchlist.
- Work-order pause and resume on access must be engine state, not a UI trick.
- Storm damage and NAV pricing come from the engine.
- The 150-day inspection clock and its risk are engine rules.
