# Ditch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-01-ditch.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Ditch assets, inspect/repair tools, failure alerts and flood protection exist in the engine and Manual tool list, but the Guided Farm has no ditch card, service chips or blocked-field banner.

## What the prompt asks for

- A `Buildings & works` → `Drainage` group with a ditch row showing a condition meter and `Inspect in N days` / `Overdue`.
- A pinned banner naming the blocked field when a ditch fails.
- A ditch card with condition ring/number, due day, status (`healthy/due/overdue/failed`), service chips (`Field 4 drainage`, `Field 4 access`), last inspected and a season sparkline.
- An inspection sheet with cost, crew hours, risk band and what a failure would mean before confirming.
- A repair sheet previewing the work order, machine and crew, days, condition after, cost and `What this prevents`; a `Protect from flood` action with its price.
- Receipts for inspection, night failure, storm damage with the cap, repair and NAV change.
- `Records > Infrastructure` and warnings for overdue, low condition, blocked field and storms.
- Mastery/progression hooks and an AI cockpit infrastructure watchlist.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ditch row with condition and due day | no | partial | no | No Buildings & works card; `get_infrastructure_status` returns condition/dueDay/overdue as inbox text |
| Service chips (drainage, access) | no | partial | no | Status tool returns `serviceFactor`/`serviceAvailable` and field-gate fields; no chips or list UI |
| Failed-ditch blocked-field banner | partial | partial | no | `INFRASTRUCTURE_FAILED` alert carries message + `repair_infrastructure_asset`; Guided alerts tab shows summary text only |
| Inspection preview (cost, risk) | no | partial | no | `inspect_infrastructure_asset` via `SchemaForm`; `PreviewResults` shows code/sections, not risk band |
| Repair work order preview | no | partial | no | `repair_infrastructure_asset` plus construct work orders; generic form and preview |
| Storm protection | no | partial | no | `protect_flood_assets` tool; `FLOOD_ASSET_DAMAGE` alert points to it |
| Receipts / NAV delta | no | partial | no | Tool results in last-turn card; local journal only; no NAV delta line |
| Records > Infrastructure | no | partial | no | `RecordsDialog` lists `asset` id + kind + dueDay; no condition or failed state |
| AI watchlist | no | no | partial | `AIScreen` log + `RunDetail` transcript |

## Gaps

- `GameScreen` has no Buildings & works card and `action-catalog.ts` has no ditch verbs; ditch tools surface only as generic `specialist` chores or in `ToolIndexDialog`.
- `FarmBoard` renders fields, herds and housing only; infrastructure has no tile or row anywhere.
- `TurnContext` does not project `infrastructure.assets`, service factors or field-gate blocks; they exist in the raw observation (`observe-views.ts:1873`) but `buildTurnContext` drops them.
- `ActionDialog` cannot show the risk band, crew hours or `What this prevents`; `PreviewResults` only lists changed sections and primitive details.
- `RecordsDialog` loses `conditionPct` and `failed` because `DETAIL_KEYS` does not match the asset field names.
- `JournalPanel` alerts show message text but not the repair tool chip that `AlertList` in Manual provides.

## Proposed UX

- **Drainage group** in a Buildings & works card: one row per asset `Ditch D-2 · condition 62% · inspect in 3 days · Overdue` with a small condition bar and status word. Row actions `Inspect`, `Repair`, `Improve`, `Protect`.
- **Ditch card dialog**: header id/name, condition ring with number, `Due day 42` / `Overdue by 3 days`, status pill, service chip list (`Field 4 drainage -12%`, `Field 4 access blocked`), last inspected and a season sparkline.
- **Inspection sheet**: cost, crew hours, risk band, plain sentence about an overdue uninspected ditch failing at night, `Preview` and `Inspect now`.
- **Repair sheet**: work order summary, machine/crew, estimated days, condition after, cost, `What this prevents`, confirm. If a construct order is needed, show its id and remaining steps.
- **Blocked-field banner** pinned above chores: `Field 4 work is blocked - ditch D-2 has failed.` with `Repair ditch`, `Inspect`, `Choose another field`.
- **Primary flow**: (1) row shows due soon; (2) open and read services; (3) inspect with risk preview; (4) if failed, banner appears; (5) repair via work order; (6) field reopens and the NAV line updates.

## Data and server needs

- Add an `infrastructure` projection to `TurnContext`: per asset id, kind, fieldId, conditionPct, dueDay, overdueDays, failed, repairCostCents, last inspected, serviceFactor, serviceAvailable, blocking code/failed asset ids and `enablingTool`.
- Include asset ids in `EntityRecordView.detail` with `condition`/`failed` fields the records dialog can display.
- Add `enablingTool` to the Guided alerts/deadlines rendering (engine already provides it).
- Expose storm-protection price and protected ids from `protect_flood_assets` as structured data.
- Redaction: keep condition and service effects; hide seeded inspection draw inputs.

## Accessibility

- Condition is a number, a word and a shape, not colour alone.
- Due day is a day number plus countdown words.
- Service chips have an accessible list alternative.
- Keyboard path card → inspect → confirm with focus return; money and condition use separators and units.
- `prefers-reduced-motion` removes the ring animation but keeps the value.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the 90-day inspection rhythm and why overdue is risky.
- [ ] Condition, due day and failed state are visible without opening a report.
- [ ] A failed ditch blocks the named field with a reason and a repair path.
- [ ] Repairing restores condition and visibly reopens the field.
- [ ] Storm damage is capped, explained and reflected once in NAV.
- [ ] A rejected action never changes condition, cash or access.

## Core dependencies (out of scope)

- The service effect from ditch condition to drainage and field access is engine-owned.
- An asset list in the observation projection is needed for a watchlist; status reads alone are not enough.
- Storm and flood damage must target infrastructure assets in the engine.
- NAV must price the asset from one authority.
- Inspection risk and seeded outcomes are engine rules.
