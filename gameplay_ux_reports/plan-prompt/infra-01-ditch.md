# Ditch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-01-ditch.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a ditch is a real paid asset with a 90-day inspection clock, condition-driven drainage and field-access derates, inspect/repair tools and a read-only drainage card; but Guided Farm offers no inspect or repair action, no service chips, no blocked-field banner, no storm protection and no receipts.

## What the prompt asks for

- Make a decaying asset visible: condition, inspection due day, overdue days and failed state, always in plain numbers.
- Teach the 90-day rhythm: inspect before it is due, because an uninspected, overdue ditch is where failures come from.
- Connect condition to service: a failing ditch lowers drainage and can block field work, and repair restores both.
- Make repair real work: a construct job with crew, machine, time and money, not a magic button.
- Keep storm and flood damage bounded and explained, and let NAV move with condition.
- Reward planning: the cost of maintenance against the loss it prevents.
- Guided Farm: a `Buildings & works` card with a `Drainage` group, a condition meter, `Inspect in N days` or `Overdue`, and a pinned banner naming the blocked field when it fails.
- Manual: an asset picker with `Inspect`, `Repair` and `Construct`, a read-only service-effects panel, and work orders in the work-order list.
- AI cockpit: an Infrastructure watchlist with condition, due day, failed state, service derate, the model's calls and the notices they generated.
- Screens: ditch card, inspection sheet, repair sheet, blocked-field banner, service-effects panel, receipts, Records > Infrastructure and an empty state.
- Feedback: risk and cost before inspecting, the condition change and new due day after, a never-silent night failure, a capped storm receipt and one repair cost line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ditch shown with condition, due day and failed state | partial | partial | no | the Drainage card renders each asset's kind, id, condition gauge, `failed` badge and due day from `infrastructure.assets` (`water-desk.tsx:1143-1214`, projection `observe-views.ts:2290-2298`) |
| Overdue days and status words (`healthy`, `due`, `overdue`, `failed`) | no | partial | no | only `get_infrastructure_status` computes `overdueDays`, `daysUntilDue` and the enabling tool (`registry/infrastructure.ts:391-440`); the asset slice carries no last-inspected or overdue fields |
| 90-day inspection rhythm taught | no | no | no | the due day is `infrastructureDueDay('ditch') = 90` (`infrastructure-service.ts:47-50`); no tutorial, objective or hint mentions it |
| Service chips for drainage and field access | no | partial | no | `drainageAssetServiceFactor` (`infrastructure-service.ts:210-230`) and `infrastructureFieldGate` (`infrastructure-service.ts:319-360`) exist; `assetWatch.affects` is projected (`observe-views.ts:2079-2230`) but never rendered |
| `Inspect` action | no | partial | no | `inspect_infrastructure_asset` (`registry/infrastructure.ts:234-273`) rolls failure from condition and overdue days (`infrastructure-assets.ts:915-930`) |
| `Repair` as a real work order | no | partial | no | `repair_infrastructure_asset` pays cash or restores through a completed construct order (`registry/infrastructure.ts:274-390`); construct adds 10% condition (`infrastructure-assets.ts:110`, `infrastructure-assets.ts:1063-1150`) |
| Storm and flood damage bounded and explained | no | no | no | weather damage and caps exist (`infrastructure-assets.ts:122-131`, `infrastructure-assets.ts:1308-1420`); `protect_flood_assets` is priced at $250 (`registry/infrastructure.ts:818-915`, `infrastructure-assets.ts:157`); no frontend storm surface exists |
| NAV moves with condition | no | no | no | `infrastructureAssetNavCents` prices the asset from one authority (`infrastructure-service.ts:378-400`); no UI shows the write-down or recovery |
| Blocked-field banner with a repair path | no | no | no | the gate returns the failed asset ids, kinds and `repair_infrastructure_asset` (`infrastructure-service.ts:319-360`); it is only visible in a tool result |
| Receipts for inspection, night failure, storm, repair, NAV | partial | partial | no | the journal shows generic turn results and notices (`journal-panel.tsx:135-279`); no asset-specific receipt |
| Records > Infrastructure table | partial | partial | no | assets also appear as generic records (`records.ts`), listed in the Drainage card and searchable at `water-desk.tsx:1216-1260`; no dedicated table with status and history |
| Inbox reminder and Deadline wall item | no | no | no | named deadlines cover contracts, insurance, certifications and term loans but not asset due days (`observe-alerts.ts:517-680`) |
| Cockpit watchlist and replay | no | no | partial | `AIScreen.tsx:167-213` log text; decision trace only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The `assetWatch` projection already carries `serviceState`, `affects`, `enablingTool` and paused work-order ids (`observe-views.ts:2079-2230`), but `water-desk.tsx` only reads the thinner `assets` slice (`water-desk.tsx:366-373`), so the service story is invisible.
- The Drainage card shows a gauge and a `failed` badge but no status word, no `last inspected`, no overdue count, no season sparkline and no repair cost - all of which exist in state (`infrastructure-assets.ts:180-215`).
- No `Inspect` or `Repair` buttons: the action catalog has no infrastructure entries, and the water desk's quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`), so `inspect_infrastructure_asset` and `repair_infrastructure_asset` are unreachable in Guided Farm.
- The blocked-field connection is never shown: `infrastructureFieldGate` names the ditch and field, but the player only meets it as an error inside a work-order tool.
- No storm warning card, no protection price, no damage cap and no NAV delta anywhere in the frontend; nothing explains why NAV moved.
- No inbox or Deadline wall reminder for the 90-day inspection: `shop.ts:271-283` computes infrastructure maintenance due but only for the shop payload, and its `asset.dueDay < state.clock.day` check ignores the year, disagreeing with the `infrastructureOverdueDays` authority (`infrastructure-service.ts:103-121`).
- The empty state says `No drainage records reported` (`water-desk.tsx:1146-1149`) - it does not teach what a ditch does or how to add one.
- The ditch mowing chore exists (`task-assignments.ts:140-145`) but nothing links it to the asset card or explains what it prevents.
- `explainCode` has no copy for `INSPECTION_DEFECT`, `INFRASTRUCTURE_FAILED_DITCH` or `INSUFFICIENT_CASH` (`language.ts:47-57`), and the glossary has no `ditch`, `service factor`, `construct` or `NAV write-down` entry.

## Proposed UX

- **Farm board > `Buildings & works` card > `Drainage` group:** each ditch as a row with a condition ring and number, a status word (`Healthy`, `Due in 12 days`, `Overdue by 3 days`, `Failed`), service chips (`Field 4 drainage`, `Field 4 access`), and a chevron into the ditch card.
- **Ditch card (detail sheet):** name and id, condition ring with the number, due day and word countdown, status pill, last inspected, a small season sparkline, repair cost estimate, and the service list with `Why?` notes.
- **Inspection sheet:** cost, crew hours, risk band and one plain sentence - "A poor inspection can cost condition; an uninspected overdue ditch is more likely to fail at night." - then `Inspect`.
- **Repair sheet:** work-order summary, machine and crew needed, estimated days, condition after, cost, and `What this prevents` (field access, drainage loss, NAV write-down) before `Confirm`.
- **Blocked-field banner:** `Field 4 work is blocked - ditch D-2 has failed.` with `Repair ditch`, `Inspect` and `Choose another field`.
- **Service-effects panel:** field list with `drainage -X%` and `access blocked` badges, each with a `Why?` note sourced from the service factor.
- **Receipts:** inspection result (condition change, new due day), night failure (asset, field, repair tool), storm damage (condition lost, cap, NAV change), repair completion (cost, condition, field reopened) - each one card in the journal.
- **Records > Infrastructure:** a table of all assets with kind, condition, due day, status, last action and a link to the receipt.
- **Empty state:** "No drainage assets yet. Ditches move water off fields and keep access open. Add one from the Shop or the Buildings & works card."
- **Manual:** an asset picker that groups by kind and field, with `Inspect`, `Repair`, `Construct` and `Protect from flood` as separate verbs, and a read-only service panel beside the form.
- **AI cockpit:** an Infrastructure watchlist row per ditch with condition, due day, failed state, service derate, the model's inspect/repair calls and the notices each produced, built from `assetWatch` and the transcript.

## Data and server needs

- Surface `assetWatch` (`serviceState`, `affects`, `enablingTool`, `pausedWorkOrderIds`) in the water desk view; it is already in the observation (`observe-views.ts:2253`).
- Extend the `infrastructure.assets` projection with `lastInspectedDay`, `lastInspectedYearIndex`, `overdueDays`, `daysUntilDue`, `repairCostCents`, `serviceFactor` and `fieldGate` from `get_infrastructure_status` (`registry/infrastructure.ts:391-440`).
- Publish the inspection risk band and the seeded outcome basis so the sheet can preview honestly instead of promising a roll (`infrastructure-assets.ts:915-930`).
- Push asset due days into the named deadline list with an enabling tool, and use `infrastructureOverdueDays` as the single authority (`observe-alerts.ts:517-680`, `infrastructure-service.ts:103-121`).
- Project storm exposure (event id, window, exposed asset ids, protection price, damage cap) for the protection card.
- Add NAV basis and the write-down step to the asset slice so the receipt can show the same number scoring uses (`infrastructure-service.ts:378-400`).
- Add catalog actions `infrastructure-inspect`, `infrastructure-repair`, `infrastructure-construct` and `protect-flood-assets` with property keys the ActionDialog can prefill.

## Accessibility

- Condition is a number, a word and a shape (ring plus text), never only a colour.
- The due day is written as a day number plus a countdown in words (`Overdue by 3 days`).
- Service chips have text labels and an accessible list alternative; the ring has an `aria-valuetext` like `62% condition, due`.
- Keyboard path card → inspect sheet → confirm, with focus returning to the card; `Escape` closes without spending cash.
- Money and condition use separators and units; `construct` is explained as "hire a crew and machine to do the work".
- Reduced motion removes the ring animation but keeps the value and the status word.

## Player mental model and learnability

- **Prerequisites:** the student knows water must leave a field and that machines need access.
- **Likely misconception:** a ditch is static map decoration. It decays, has a 90-day inspection clock and can fail at night; the card must show condition, due day and service chips.
- **First success:** inspect one ditch before its due day and see the condition and next due day update.
- **Teaching order:** condition and due day, inspect, service effects, failure and blocked field, then repair with a work order.
- **Safe practice:** a starter ditch far from harvest lets the first overdue inspection be survivable.

## Usability risks

- **Letting the inspection go overdue** - prevention: the due-day countdown, Inbox reminder and Deadline wall item; recovery: `Inspection overdue` explains the higher failure risk and offers `Inspect now`.
- **Repairing without a machine or crew** - prevention: the repair sheet shows the machine and crew before confirm; recovery: `No machine available` offers `Assign another machine` or `Queue the work order`.
- **Reading a field block as a crop problem** - prevention: the blocked banner names `ditch D-2` and links to the card; recovery: the banner offers `Repair ditch`, `Inspect` and `Choose another field`.
- **Trust risk: treating storm damage as random** - prevention: the receipt states condition lost, the cap and the NAV change; recovery: the protection action is offered before the next storm.

## Emotional experience and pacing

- **Before:** stewardship and quiet awareness of the drainage.
- **During:** a satisfying inspection rhythm with a little risk, in a calm card.
- **After:** relief when a field reopens; responsibility when a failure was avoidable.
- **Peak and ending:** the repaired field banner clearing is the peak; the receipt with avoided loss is the ending.

## Juice and feedback moments

- **Inspection receipt** (level 2): the condition ring moves and the new due day prints; reduced motion: instant ring; sound: none.
- **Failure at night** (level 2): the card turns red and the field banner appears; reduced motion: static banner; sound: none.
- **Repair complete** (level 3, milestone): the condition ring refills and the blocked banner clears; reduced motion: final state; sound: gravel, opt-in.
- **Storm protection** (level 1): the protection price and covered ids show before the event; reduced motion: same; sound: none.

## Open questions

- Is 90 days long enough that students forget, and is the reminder the only thing saving them?
- Does a failed ditch read as fair when the inspection was overdue?
- Should the service effect be a percentage or a plain `field blocked` state?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the 90-day inspection rhythm and why overdue is risky.
- [ ] Condition, due day and failed state are visible without opening a report.
- [ ] A failed ditch blocks the named field with a reason and a repair path.
- [ ] Repairing restores condition and visibly reopens the field.
- [ ] Storm damage is capped, explained and reflected once in NAV.
- [ ] A rejected action never changes condition, cash or access.

## Core dependencies (out of scope)

- A live service effect from ditch condition to drainage and field access is engine-owned; the UI cannot invent it (`infrastructure-service.ts:210-360`).
- An asset list in the observation projection is needed for a watchlist; status reads alone are not enough (`observe-views.ts:2079-2230`).
- Storm and flood damage must target infrastructure assets in the engine (`infrastructure-assets.ts:1308-1420`).
- NAV must price the asset from one authority, and the UI must read that value rather than guess (`infrastructure-service.ts:378-400`).
- Inspection risk and seeded outcomes are engine rules; the UI can only preview and explain them (`infrastructure-assets.ts:915-930`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - infrastructure watch
- **Still open** (this report's own Gaps):
  - The `assetWatch` projection already carries `serviceState`, `affects`, `enablingTool` and paused work-order ids (`observe-views.ts:2079-2230`), but `water-desk.tsx` only reads the thinner `assets` slice (`water-desk.tsx:366-373`), so the service story is invisible. - still open
  - The Drainage card shows a gauge and a `failed` badge but no status word, no `last inspected`, no overdue count, no season sparkline and no repair cost - all of which exist in state (`infrastructure-assets.ts:180-215`). - still open
  - No `Inspect` or `Repair` buttons: the action catalog has no infrastructure entries, and the water desk's quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`), so `inspect_infrastructure_asset` and `repair_infrastructure_asset` are unreachable in Guided Farm. - still open
  - The blocked-field connection is never shown: `infrastructureFieldGate` names the ditch and field, but the player only meets it as an error inside a work-order tool. - still open
  - No storm warning card, no protection price, no damage cap and no NAV delta anywhere in the frontend; nothing explains why NAV moved. - still open
  - No inbox or Deadline wall reminder for the 90-day inspection: `shop.ts:271-283` computes infrastructure maintenance due but only for the shop payload, and its `asset.dueDay < state.clock.day` check ignores the year, disagreeing with the `infrastructureOverdueDays` authority (`infrastructure-service.ts:103-121`). - still open
  - The empty state says `No drainage records reported` (`water-desk.tsx:1146-1149`) - it does not teach what a ditch does or how to add one. - still open
  - The ditch mowing chore exists (`task-assignments.ts:140-145`) but nothing links it to the asset card or explains what it prevents. - still open
  - `explainCode` has no copy for `INSPECTION_DEFECT`, `INFRASTRUCTURE_FAILED_DITCH` or `INSUFFICIENT_CASH` (`language.ts:47-57`), and the glossary has no `ditch`, `service factor`, `construct` or `NAV write-down` entry. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
