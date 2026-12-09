# Culvert - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-02-culvert.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The culvert is a real infrastructure asset with inspect/repair/protect tools and failure alerts, but the dashboard never shows the crossing, its two service roles or the flood-protection choice as a card.

## What the prompt asks for

- A `Drainage and crossings` group with a `Culvert C-1` row: `Inspect in N days`, condition, `Lane` service chip.
- A pinned banner when the lane or field is blocked.
- A culvert card with condition ring, due day/overdue, status, `Serves: Lane north, Field 3`, last inspected and a flood-exposure chip.
- An inspection sheet with cost, crew hours, risk band and what failure means for lane and field.
- A storm warning card with event, window, exposed assets, `Protect` price and damage cap, shown before the event.
- A repair sheet with machine, crew, days, cost, condition after and service restored.
- Receipts: flood damage with cap, inspection result, failure notice, repair complete, NAV delta.
- `Records > Infrastructure`, an empty state and an AI cockpit watchlist row per culvert.
- Mastery hooks and clear warnings (`Storm coming`, `Overdue`, `Lane blocked`, `Condition low`).

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Culvert row with condition/due/service chip | no | partial | no | No Buildings & works card; `get_infrastructure_status` gives condition/due/serviceFactor as text |
| Blocked lane/field banner | partial | partial | no | `INFRASTRUCTURE_FAILED` alert in journal (text); `AlertList` in Manual adds the repair tool chip |
| Storm warning with protect price/cap | no | partial | no | `protect_flood_assets` tool; `FLOOD_ASSET_DAMAGE` alert; no warning card or price preview |
| Inspection risk preview | no | partial | no | `inspect_infrastructure_asset` generic form; no risk band display |
| Repair work order preview | no | partial | no | `repair_infrastructure_asset` + construct work orders; generic preview |
| Receipts and NAV delta | no | partial | no | Last-turn card only; local journal; no NAV delta |
| Records > Infrastructure | no | partial | no | `RecordsDialog` shows asset kind + dueDay, no condition/failed |
| AI watchlist | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Drainage and crossings group; `action-catalog.ts` has no culvert verbs.
- No component shows `Serves: Lane north, Field 3`; service factors and field-gate blocks stay inside raw observation.
- Storm exposure is never surfaced before the event; the player cannot make the priced protect choice from the UI.
- `ActionDialog` preview cannot state "a failure would block the lane and derate Field 3 drainage".
- `RecordsDialog` drops condition and failed state for assets.

## Proposed UX

- **Drainage and crossings group**: rows with kind icon, id, condition bar, `Inspect in N days` or `Overdue`, service chips (`Lane`, `Field 3`), status word.
- **Culvert card**: condition ring, due/overdue, status, service list with `Why?`, last inspected, flood-exposure chip.
- **Inspection sheet**: cost, crew hours, risk band, sentence on lane/drainage consequence.
- **Storm warning card** (pinned before the event): event name, expected window, exposed asset list, `Protect assets` price, damage cap, `Protect` and `Dismiss`. Protecting shows the protected ids.
- **Repair sheet**: machine, crew, days, cost, condition after, `Restores: lane access, Field 3 drainage`.
- **Receipts** in the journal: flood damage (cap applied), inspection result, failure notice, repair complete, NAV delta.
- **Primary flow**: (1) row shows inspection due; (2) open card and read services; (3) inspect with risk; (4) storm warning appears; (5) protect with price; (6) storm receipt shows damage/cap; (7) repair; (8) lane chip clears and drainage improves.

## Data and server needs

- Extend the `infrastructure` projection in `TurnContext` with service effects per field/lane, flood exposure, protected flag and last damage cap.
- Expose a storm-protection preview (`protect_flood_assets` price, asset ids, cap) as structured `PreviewResult.details`.
- Include asset condition/failed in `EntityRecordView.detail`.
- Render alert `enablingTool` in the Guided journal.
- Redaction: keep flood exposure and cap; hide seeded event draw internals.

## Accessibility

- Condition and status are words plus numbers plus colour.
- The flood warning uses a game-day countdown, not a real-time flash.
- Service chips have text labels and a list alternative.
- Keyboard path and focus return through inspecting and protecting.
- `culvert` has a one-sentence explanation; amounts use separators and units; reduced motion keeps the card update readable.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a culvert does and why the 120-day inspection matters.
- [ ] The card shows both lane and drainage effects.
- [ ] Flood protection is a real, priced choice shown before the storm.
- [ ] Damage is capped and explained, and NAV moves once.
- [ ] Repair reopens the lane and restores service.
- [ ] A failed asset never silently blocks work.

## Core dependencies (out of scope)

- The service effects on lane access and drainage are engine-owned.
- An assets array in the observation view is needed for the watchlist.
- Weather events must target infrastructure assets and respect protection.
- The damage caps and NAV pricing must come from one engine authority.
- Inspection risk and seeded outcomes are engine rules.
