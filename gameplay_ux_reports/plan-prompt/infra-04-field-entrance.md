# Field entrance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-04-field-entrance.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a failed field entrance really does pause field work and the engine names the asset, but the dashboard buries entrances in the generic Drainage card with no blocked-work banner, served-field list, repair verb or inspection countdown, so the "last mile" story never reaches the player.

## What the prompt asks for

- Treat the field entrance as the visible last mile of access: a small asset with a big consequence.
- Show condition, the 180-day inspection clock and the fields and work orders the entrance gates.
- Let the player repair through a real construct job and see a blocked work order become executable.
- Teach that maintenance is cheaper than a missed planting or harvest window.
- Keep NAV and storm damage honest and single-posted.
- Guided Farm: a `Buildings & works` > `Roads and access` row per entrance (`Field 7 entrance - condition 71% - inspect in 12 days`), a blocked banner (`Field 7 work blocked - entrance needs repair`) and paused plan entries.
- Manual: `More tools` > `Infrastructure`, an asset picker, inspect/repair/construct, and a service panel listing served fields and queued work orders.
- AI cockpit: an `Access watchlist` with condition, due day, blocked work orders and the model's calls.
- A repair preview that names the orders it will resume, plus inspection, failure, storm, repair and resume receipts and a teaching empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Entrance inventory with condition and due day | partial | partial | no | the Drainage card renders `id`, `kind`, condition gauge, `failed` badge and raw `due day` (`water-desk.tsx:1169-1210`) from `desks.infrastructure.assets` (`observe-views.ts:2288-2296`); no overdue chip, last-inspected day or year-aware countdown |
| Failed entrance blocks field work | yes | yes | no | `infrastructureFieldGate` names failed ids and `FIELD_BLOCKED_BY_FIELD_ENTRANCE` (`infrastructure-service.ts:319-344`); `infrastructureBlocksField` (`infrastructure-assets.ts:1249-1259`); scheduler pause (`scheduler/index.ts:960-995`) |
| Blocked-work banner naming the entrance | no | no | no | the pause emits a notice/alert string only; no component renders a pinned banner or an action link |
| Paused plan entries keep their place | no | no | no | `PlanTray` is pre-submit staging of player chores (`plan-tray.tsx:35-119`); it has no work-order status or paused state |
| Served fields list | no | no | no | the field gate computes `failedAssetIds`/`scope` per field (`infrastructure-service.ts:335-340`) but no desk renders field ids per asset |
| `Inspect` action | no | no | no | `inspect_infrastructure_asset` exists (`registry/infrastructure.ts:234-273`) but has no catalog entry (`action-catalog.ts` `DEFINITIONS`) |
| `Repair` / construct action | no | no | no | `repair_infrastructure_asset` and construct binding exist (`registry/infrastructure.ts:274-390`); no UI verb calls them |
| Repair preview naming resumed orders | no | no | no | `assetWatch.pausedWorkOrderIds` is projected (`observe-views.ts:2157-2230`) but never rendered, so no preview can list them |
| Inspection scheduling and deadline | no | no | no | the 180-day clock is engine-only (`infrastructure-service.ts:55-56`); the `lane_culvert_check` chore exists (`task-assignments.ts:146-149`) but no deadline is pushed for it |
| Failure, storm, repair receipts with NAV | partial | partial | no | generic Inbox/alert lines (`journal-panel.tsx:346-362`); NAV write-down is silent (`scoring-nav-helpers.ts:35-48`) |
| Empty state teaching what an entrance is | no | no | no | the Drainage card says only `No drainage records reported.` (`water-desk.tsx:1146-1149`) |
| Access watchlist and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no access panel exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The entrance row never says which field it serves, even though `fieldId` is on the asset and the gate already resolves it (`infrastructure-service.ts:319-344`); `Serves: Field 7` has no home.
- The pause is stored as `paused_weather` (`scheduler/index.ts:977-984`) even when the reason is `field blocked by field_entrance asset(s) ...`; `machine-dossier.ts:516-517` then prints "paused by weather - resume when conditions clear", pointing the student at the sky.
- No banner connects the paused order to the entrance and offers `Repair entrance` / `Resume work`; the notice carries `enablingTool` (`infrastructure-assets.ts:3358-3368`) but the Inbox/Alerts tabs drop it (`journal-panel.tsx:346-362`).
- No `Inspect`, `Repair` or `Construct` buttons anywhere: the action catalog has no infrastructure definitions at all (`action-catalog.ts` `DEFINITIONS`), and the Water desk quick actions can only filter catalog actions (`water-desk.tsx:421-430`).
- `desks.infrastructure.assetWatch` is projected into every turn (`observe-views.ts:2253`) and never consumed; a grep for `assetWatch` in `src/_astro` returns nothing.
- `get_infrastructure_status` already returns `overdueDays`, `daysUntilDue`, `serviceFactor`, `blockingCode` and `enablingTool` (`registry/infrastructure.ts:391-443`), but the observation slice exposes only five raw fields (`observe-views.ts:2288-2296`).
- No deadline item or Inbox reminder for the entrance inspection, no harvest-window warning, and no calendar comparing a planned repair with planting.
- NAV loss on failure and recovery on repair never appear as a readable line; the value is folded into the aggregate (`scoring-nav-helpers.ts:35-48`).
- The empty state and glossary never explain an entrance: `GLOSSARY` has no `entrance`, `inspection`, `work order paused` or `field access` term (`glossary.ts:18-430`), and `explainCode` has no copy for `INFRASTRUCTURE_FAILED_*`, `FIELD_BLOCKED_BY_*` or `WORK_ORDER_PAUSED` (`language.ts:3-30`).
- The 180-day clock is longer than a season, so a student can finish a run without ever meeting the entrance; nothing surfaces it before it fails.

## Proposed UX

- **Buildings & works > Roads and access (Guided Farm):** one compact row per entrance - `Field 7 entrance`, a condition bar with `Condition 71%`, `Inspect in 12 days` or an `Overdue 4 d` chip, `Serves: Field 7`, and a chevron into the entrance card. Failed rows pin to the top with a `Blocked` chip.
- **Entrance card:** id, condition bar, due day and countdown, status word, served fields, last inspected, a `Field access` chip, and two primary buttons: `Inspect` and `Repair`.
- **Blocked-work banner (field board and plan/inbox):** `Field 7 work is paused - entrance E-2 needs repair.` with `Repair entrance`, `Resume work` and `Choose another field`. Never the word "weather" for an access pause.
- **Repair sheet (preview before commit):** machine, crew, days, cost, `Condition after 92%`, and `Will resume: Plant corn on Field 7 (WO-118)` by id and crop. A `No machine available` state offers `Queue repair` with the day it would start.
- **Paused work order row:** amber entry that keeps its queue position, shows `Why paused: entrance E-2 failed`, and exposes `Resume` once the repair completes.
- **Service panel:** each served field with `reachable` / `blocked`, its waiting orders, and the shared entrance when one asset serves several fields.
- **Receipts:** inspection (condition and risk result), failure (asset, fields, paused orders), storm damage (cap and NAV line), repair complete (cost vs days of access restored), and `Work resumed` (order id and start day).
- **Empty state:** "No field entrances yet. Every field needs a safe way in for machines - add one from the Shop or Infrastructure."
- **Primary flow:** stage planting -> order comes back paused with the entrance named -> open banner -> entrance card shows condition and due day -> `Repair` previews cost, days and resumed orders -> confirm -> job completes -> entry turns green and starts -> receipt shows the cost against the days saved.
- **Manual:** an asset picker filtered to `field_entrance` with `Inspect`, `Repair`, `Construct` and `Schedule inspection`, plus a service table of fields, orders and due days.
- **AI cockpit:** an Access watchlist row per entrance with condition, due day, blocked order ids, `serviceState`, the model's last call and the queue transition after repair - read-only, no celebration.

## Data and server needs

- Render `desks.infrastructure.assetWatch` for entrance rows (`observe-views.ts:2079-2231`); it already carries `serviceState`, `affects`, `enablingTool` and `pausedWorkOrderIds`.
- Extend the `assets` slice with `overdueDays`, `daysUntilDue`, `lastInspectedDay`, `repairCostCents`, `serviceFactor` and the `blockingCode`/`failedAssetIds` gate from `get_infrastructure_status` (`registry/infrastructure.ts:391-443`).
- Expose paused orders per field with their resume condition, and distinguish an access pause from a weather pause in the work-order status projection (`scheduler/index.ts:977-984`).
- Push entrance due days and harvest-window proximity into the named deadline list with an `enablingTool`, as other duties do (`observe-alerts.ts:860-900`).
- Add catalog actions `infrastructure-inspect`, `infrastructure-repair`, `infrastructure-construct`, `resume-work-order` and `schedule-inspection` with property keys the ActionDialog can prefill.
- Surface the NAV delta on failure and repair as one journal line derived from `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:35-48`).

## Accessibility

- Condition and status are a number plus a word (`Condition 71% - degraded`), never a bar colour alone; the red/amber palette is backed by text.
- The blocked banner is `aria-live="polite"`, keyboard reachable, and focus returns to the paused order after a repair.
- The service list is a real list/table with field names and order ids as text alternatives to any map badge.
- Money and condition carry units and thousands separators; the pause reason is a sentence, not `FIELD_BLOCKED_BY_FIELD_ENTRANCE`.
- Reduced motion removes the resume animation but keeps the state change and the receipt.

## Player mental model and learnability

- **Prerequisites:** the student knows a field needs a way in for machines and that a work order needs a field.
- **Likely misconception:** the entrance is cosmetic once the lane reaches the field. The entrance itself gates the order, so the paused entry and banner must name it before any condition number.
- **First success:** inspect an entrance before its 180-day due day and repair it to resume a paused planting order.
- **Teaching order:** what an entrance is, condition and due day, blocked work orders, repair and resume, then maintenance versus a missed window.
- **Safe practice:** one entrance serving one small field lets the first failure pause a low-stakes order rather than a harvest.

## Usability risks

- **Not realizing which asset paused the order** - prevention: `Why paused` names the entrance and its field; recovery: the banner offers `Repair entrance` and `Resume work`.
- **Repairing without seeing what resumes** - prevention: the repair sheet lists the exact work orders and crops that will resume; recovery: the plan entry turns green and starts after the job.
- **Waiting for the inspection to be due** - prevention: the countdown chip and low-condition warning appear early; recovery: an `Overdue inspection` panel explains the added failure risk.
- **Trust risk: a silent NAV drop** - prevention: the failure and repair receipts each show one NAV line; recovery: the journal keeps the line and the asset card shows book value.

## Emotional experience and pacing

- **Before:** momentum toward planting or harvest, with the last mile invisible.
- **During:** the small frustration of a bottleneck, then a focused fix with cost and days in view.
- **After:** satisfaction as the job starts again and the field is reachable.
- **Peak and ending:** the paused work order turning executable is the peak; the receipt comparing cost with days saved is the ending.

## Juice and feedback moments

- **Work order pauses** (level 1 in Manual, 2 in Guided Farm): the plan entry turns amber with the entrance reason; reduced motion: static entry; sound: none.
- **Inspection** (level 2): condition and due day update on the card and the last-inspected line; reduced motion: instant; sound: none.
- **Repair resumes work** (level 3, milestone): the entry turns green and the order starts; reduced motion: instant state plus receipt; sound: engine start, opt-in.
- **Storm damage** (level 2): the cap and NAV line land in one receipt; reduced motion: static receipt; sound: none.

## Open questions

- Does a paused work order teach faster than a failed one, and should the first entrance failure be scripted to pause rather than fail?
- Is 180 days so long that students only meet the entrance when it breaks; should the first inspection be due inside a season?
- Should the entrance appear on the field row before it blocks anything, and would that pre-teach the dependency?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a field entrance is and why it blocks work orders.
- [ ] The repair preview names the work orders that will resume.
- [ ] A paused work order never disappears or silently fails.
- [ ] The entrance is inspectable on its 180-day clock with condition and due day.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned (`infrastructure-assets.ts:1249-1259`).
- The asset list and paused-work-order list must be exposed in the observation or session view.
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1358-1440`, `scoring-nav-helpers.ts:35-48`).
- The 180-day inspection clock and seeded risk are engine rules (`infrastructure-service.ts:55-56`).
- Resume-on-repair must be engine state, not a browser assumption.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - The entrance row never says which field it serves, even though `fieldId` is on the asset and the gate already resolves it (`infrastructure-service.ts:319-344`); `Serves: Field 7` has no home. - still open
  - The pause is stored as `paused_weather` (`scheduler/index.ts:977-984`) even when the reason is `field blocked by field_entrance asset(s) ...`; `machine-dossier.ts:516-517` then prints "paused by weather - resume when conditions clear", pointing the student at the sky. - still open
  - No banner connects the paused order to the entrance and offers `Repair entrance` / `Resume work`; the notice carries `enablingTool` (`infrastructure-assets.ts:3358-3368`) but the Inbox/Alerts tabs drop it (`journal-panel.tsx:346-362`). - still open
  - No `Inspect`, `Repair` or `Construct` buttons anywhere: the action catalog has no infrastructure definitions at all (`action-catalog.ts` `DEFINITIONS`), and the Water desk quick actions can only filter catalog actions (`water-desk.tsx:421-430`). - still open
  - `desks.infrastructure.assetWatch` is projected into every turn (`observe-views.ts:2253`) and never consumed; a grep for `assetWatch` in `src/_astro` returns nothing. - still open
  - `get_infrastructure_status` already returns `overdueDays`, `daysUntilDue`, `serviceFactor`, `blockingCode` and `enablingTool` (`registry/infrastructure.ts:391-443`), but the observation slice exposes only five raw fields (`observe-views.ts:2288-2296`). - still open
  - No deadline item or Inbox reminder for the entrance inspection, no harvest-window warning, and no calendar comparing a planned repair with planting. - still open
  - NAV loss on failure and recovery on repair never appear as a readable line; the value is folded into the aggregate (`scoring-nav-helpers.ts:35-48`). - still open
  - The empty state and glossary never explain an entrance: `GLOSSARY` has no `entrance`, `inspection`, `work order paused` or `field access` term (`glossary.ts:18-430`), and `explainCode` has no copy for `INFRASTRUCTURE_FAILED_*`, `FIELD_BLOCKED_BY_*` or `WORK_ORDER_PAUSED` (`language.ts:3-30`). - still open
  - The 180-day clock is longer than a season, so a student can finish a run without ever meeting the entrance; nothing surfaces it before it fails. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
