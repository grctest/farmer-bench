# Culvert - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-02-culvert.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a culvert is a real asset with a 120-day inspection clock, lane-access and drainage service effects, flood protection and NAV pricing, but the dashboard shows it only as a generic drainage row: no lane chip, no flood warning, no protection action, no repair path and no storm receipt.

## What the prompt asks for

- Make a hidden asset understandable: a water crossing with condition, a 120-day inspection clock and a clear service role.
- Show two consequences in one card: lane access and drainage.
- Make flood damage feel fair: capped, explained and preventable with a priced protection action.
- Let a student repair through a construct work order and see the water go down and the lane reopen.
- Keep the asset in NAV honestly: a failed culvert costs value once, and repair restores it.
- Guided Farm: a `Drainage and crossings` group with an `Inspect in N days` row, condition, a `Lane` service chip, a pinned banner for a blocked lane or field, and `Protect assets` on storm warnings.
- Manual: an asset picker with inspect, repair, construct and protect actions, plus a service-effects panel listing the lane and fields served.
- AI cockpit: an Infrastructure watchlist row per culvert with condition, due day, flood exposure, the model's calls and the resulting notices.
- Screens: culvert card, inspection sheet, storm warning card, repair sheet, receipts, Records > Infrastructure and an empty state.
- Feedback: risk and cost before inspection, a named failure notice, `Protected - damage reduced` or capped damage, one repair cost, and no silent NAV writes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Culvert shown with id, condition, due day, status | partial | partial | no | the Drainage card lists every asset whose kind matches `ditch\|culvert\|drain\|tile\|outlet\|entrance\|lane` with a gauge, `failed` badge and due day (`water-desk.tsx:366-373`, `water-desk.tsx:1169-1210`) |
| Lane service chip and field list | no | partial | no | `infrastructureFieldGate` returns failed ids and kinds (`infrastructure-service.ts:319-360`); `assetWatch` for a culvert is `kind: ditch` with `affects: field_access, drainage` (`observe-views.ts:1947-1985`); neither is rendered |
| Drainage effect visible | partial | partial | no | `get_drainage_status` reports per-field `infrastructureServiceFactor` and blowout probability (`registry/infrastructure.ts:915-985`); the Drainage card shows only asset condition, not the field effect |
| 120-day inspection rhythm taught | no | no | no | `infrastructureDueDay('culvert') = 120` (`infrastructure-service.ts:51-53`); no tutorial or hint mentions it |
| `Inspect` action | no | partial | no | `inspect_infrastructure_asset` (`registry/infrastructure.ts:234-273`); risk is condition plus overdue driven (`infrastructure-assets.ts:915-930`) |
| `Repair` through a construct work order | no | partial | no | `repair_infrastructure_asset` accepts a completed construct order id (`registry/infrastructure.ts:274-390`); construct gain is 10% (`infrastructure-assets.ts:110`) |
| Flood protection as a priced choice | no | no | no | `protect_flood_assets` charges $250 outside a flood window (`registry/infrastructure.ts:818-915`, `infrastructure-assets.ts:157`); `floodProtected` stamps exist on the asset (`infrastructure-assets.ts:203-208`, `infrastructure-assets.ts:1680-1720`) |
| Damage capped and explained | no | no | no | caps exist (`infrastructure-assets.ts:122-128`); no receipt or warning reaches the UI |
| NAV moves once and recovers | no | no | no | `infrastructureAssetNavCents` (`infrastructure-service.ts:378-400`); no UI line |
| Records > Infrastructure table | partial | partial | no | assets appear as generic records and in the Drainage card (`water-desk.tsx:1143-1214`); no dedicated table with history |
| Inbox reminder and Deadline wall item | no | no | no | no culvert due-day deadline is produced (`observe-alerts.ts:517-680`); the `lane_culvert_check` chore exists (`task-assignments.ts:146-149`) but is not linked |
| Cockpit watchlist row and replay | no | no | partial | `AIScreen.tsx:167-213` log text; decision trace only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The culvert renders as a bare asset row: the card does not say `Serves: Lane north, Field 3`, has no lane chip, no flood-exposure chip and no `Why?` note (`water-desk.tsx:1169-1210`).
- `assetWatch` already projects a culvert as `kind: ditch` with both `field_access` and `drainage` affects (`observe-views.ts:1947-1985`, `observe-views.ts:2124-2148`), but the desk never reads it; worse, grouping by `kind` would file culverts under ditches, so a watchlist needs `assetId`/asset kind rather than the watch kind alone.
- No inspect, repair, construct or protect buttons: the action catalog has no infrastructure entries, and the water desk quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`).
- Storm exposure is invisible: there is no frontend surface for a flood or storm warning at all, so the player cannot choose to protect before the event even though `protect_flood_assets` is priced and `floodProtected` is persisted.
- No damage receipt with the cap, the protected reduction and the NAV delta; the journal shows only generic turn results (`journal-panel.tsx:135-279`).
- The lane block is never connected to the field: a failed culvert pauses work through the gate (`infrastructure-service.ts:319-360`), but no banner names the lane and offers `Repair` or `Use another route`.
- There is no reminder for the 120-day due day in the Inbox or on the Deadline wall; `observe-alerts.ts:517-680` has no infrastructure loop.
- The `maintenanceDue` infrastructure check (`shop.ts:271-283`) uses a raw `dueDay < day` comparison that ignores the year, disagreeing with `infrastructureOverdueDays` (`infrastructure-service.ts:103-121`).
- The empty state (`water-desk.tsx:1146-1149`) does not explain what a culvert does; the glossary has no `culvert`, `crossing`, `service factor` or `flood protection` entry; `explainCode` has no `INSPECTION_DEFECT` copy (`language.ts:47-57`).

## Proposed UX

- **Farm board > `Buildings & works` > `Drainage and crossings`:** a `Culvert C-1` row with a condition ring and number, a status word (`Due in 18 days`, `Overdue`, `Failed`), a `Lane` chip and a `Drains Field 3` chip.
- **Culvert card:** id, condition ring, due day and countdown, status pill, `Serves: Lane north, Field 3`, last inspected, flood-exposure chip (`Flood risk: high tonight`), repair cost estimate, and a `Why?` note per service.
- **Inspection sheet:** cost, crew hours, risk band, and one sentence - "A failed culvert can hold water on the field and close the lane." - then `Inspect`.
- **Storm warning card:** event name, expected window, exposed asset ids, `Protect` price and the damage cap, with the choice made before the event.
- **Repair sheet:** machine and crew, days, cost, condition after, and the service restored (`Lane north reopens`, `Field 3 drainage +X%`).
- **Receipts:** flood damage with the cap, `Protected - damage reduced`, inspection result, failure notice, repair complete, NAV delta - one card each.
- **Blocked banner:** `Lane north is blocked - culvert C-1 failed.` with `Repair`, `Inspect` and `Use another route` (only when a route exists).
- **Records > Infrastructure:** all crossings with status, condition, due day and history.
- **Empty state:** "No culvert yet. A culvert carries water under a lane. Add one to improve drainage and keep access open."
- **Manual:** an asset picker filtered to crossings, `Inspect`, `Repair`, `Construct` and `Protect from flood` as separate verbs, and a read-only service panel listing lane and fields.
- **AI cockpit:** a watchlist row per culvert with asset id, condition, due day, flood exposure, service state, the model's calls and the notices produced; group by asset kind, not by watch kind.

## Data and server needs

- Render `assetWatch` rows keyed by `assetId` with the underlying asset kind; for a culvert the watch kind is `ditch`, so the UI must not use it as the display kind (`observe-views.ts:1947-1963`).
- Extend the asset slice with `lastInspectedDay`, `overdueDays`, `daysUntilDue`, `repairCostCents`, `serviceFactor`, `fieldGate` and `floodProtectedThroughDay` from `get_infrastructure_status` (`registry/infrastructure.ts:391-440`).
- Project the flood/storm exposure (event id, window, exposed asset ids, protection price, cap) so the storm card is honest; protection and damage are already engine-owned (`infrastructure-assets.ts:122-131`, `infrastructure-assets.ts:1680-1720`).
- Surface `get_drainage_status` field rows (effective drainage, service factor, blowout probability) in the water desk rather than a raw tool call (`registry/infrastructure.ts:915-985`).
- Push culvert due days into the named deadline list with `inspect_infrastructure_asset` as the enabling tool (`observe-alerts.ts:517-680`).
- Add catalog actions `infrastructure-inspect`, `infrastructure-repair`, `infrastructure-construct` and `protect-flood-assets` with property keys the ActionDialog can prefill.
- Expose the NAV basis and write-down step so the receipt matches scoring (`infrastructure-service.ts:378-400`).

## Accessibility

- Condition and status are a number, a word and a shape, never colour alone; the ring exposes an `aria-valuetext`.
- The flood warning uses a countdown in game days, not a real-time flash.
- Service chips have text and a list alternative (`Lane north: blocked`, `Field 3: drainage 62%`).
- Keyboard path card → inspect/repair sheet → confirm with focus return; `Escape` cancels without spending cash.
- Amounts use separators and units; `culvert` is explained in one sentence in the card and the glossary.
- Reduced motion keeps the card update readable and instant.

## Player mental model and learnability

- **Prerequisites:** the student knows water crosses under roads and that a lane carries machines.
- **Likely misconception:** the culvert is invisible, so it is unimportant. One card must show both lane access and drainage; the service chips are the visible face of a hidden asset.
- **First success:** inspect one culvert before its 120-day due day, then protect it before a storm.
- **Teaching order:** what a culvert does, condition and due day, inspect, lane and field effects, flood protection, repair.
- **Safe practice:** a first storm with a low-cost protection option makes the choice reversible.

## Usability risks

- **Skipping the inspection** - prevention: the due-day chip and the storm-window warning sit on the card; recovery: `Culvert overdue` explains the risk and offers `Inspect`.
- **Ignoring the flood warning** - prevention: the storm card lists exposed assets, the protection price and the damage cap before the event; recovery: unprotected damage is applied up to the cap and explained.
- **Blocked lane with no route** - prevention: the failure banner names the lane and field; recovery: `Repair` or `Use another route` when one exists.
- **Trust risk: duplicate storm damage** - prevention: the damage receipt is read-only once applied; recovery: the journal shows the single NAV change.

## Emotional experience and pacing

- **Before:** low awareness of an unseen asset.
- **During:** discovery and a satisfying protect-before-storm choice.
- **After:** relief that the lane stayed open.
- **Peak and ending:** the storm passing with reduced damage is the peak; the repair receipt and NAV recovery are the ending.

## Juice and feedback moments

- **Inspection** (level 2): the condition ring updates and the lane chip refreshes; reduced motion: instant; sound: none.
- **Storm protection** (level 1): protected asset chips lock in before the event; reduced motion: same; sound: none.
- **Storm receipt** (level 2): damage and cap appear in one card; reduced motion: static receipt; sound: none.
- **Lane reopens** (level 3, milestone): the blocked banner clears and the queued work starts; reduced motion: final state; sound: none.

## Open questions

- Does an invisible asset ever feel worth caring for without a failure first?
- Is flood protection priced so a student can rationally say yes?
- Should the culvert card lead with the lane or with the drainage effect?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a culvert does and why the 120-day inspection matters.
- [ ] The card shows both lane and drainage effects.
- [ ] Flood protection is a real, priced choice shown before the storm.
- [ ] Damage is capped and explained, and NAV moves once.
- [ ] Repair reopens the lane and restores service.
- [ ] A failed asset never silently blocks work.

## Core dependencies (out of scope)

- The service effects on lane access and drainage are engine-owned (`infrastructure-service.ts:210-360`).
- An assets array in the observation view is needed for the watchlist (`observe-views.ts:2079-2230`).
- Weather events must target infrastructure assets and respect the protection action (`infrastructure-assets.ts:1308-1720`).
- The damage caps and NAV pricing must come from one engine authority (`infrastructure-service.ts:378-400`).
- Inspection risk and seeded outcomes are engine rules (`infrastructure-assets.ts:915-930`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - infrastructure watch
- **Still open** (this report's own Gaps):
  - The culvert renders as a bare asset row: the card does not say `Serves: Lane north, Field 3`, has no lane chip, no flood-exposure chip and no `Why?` note (`water-desk.tsx:1169-1210`). - still open
  - `assetWatch` already projects a culvert as `kind: ditch` with both `field_access` and `drainage` affects (`observe-views.ts:1947-1985`, `observe-views.ts:2124-2148`), but the desk never reads it; worse, grouping by `kind` would file culverts under ditches, so a watchlist needs `assetId`/asset kind rather than the watch kind alone. - still open
  - No inspect, repair, construct or protect buttons: the action catalog has no infrastructure entries, and the water desk quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`). - still open
  - Storm exposure is invisible: there is no frontend surface for a flood or storm warning at all, so the player cannot choose to protect before the event even though `protect_flood_assets` is priced and `floodProtected` is persisted. - still open
  - No damage receipt with the cap, the protected reduction and the NAV delta; the journal shows only generic turn results (`journal-panel.tsx:135-279`). - still open
  - The lane block is never connected to the field: a failed culvert pauses work through the gate (`infrastructure-service.ts:319-360`), but no banner names the lane and offers `Repair` or `Use another route`. - still open
  - There is no reminder for the 120-day due day in the Inbox or on the Deadline wall; `observe-alerts.ts:517-680` has no infrastructure loop. - still open
  - The `maintenanceDue` infrastructure check (`shop.ts:271-283`) uses a raw `dueDay < day` comparison that ignores the year, disagreeing with `infrastructureOverdueDays` (`infrastructure-service.ts:103-121`). - still open
  - The empty state (`water-desk.tsx:1146-1149`) does not explain what a culvert does; the glossary has no `culvert`, `crossing`, `service factor` or `flood protection` entry; `explainCode` has no `INSPECTION_DEFECT` copy (`language.ts:47-57`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
