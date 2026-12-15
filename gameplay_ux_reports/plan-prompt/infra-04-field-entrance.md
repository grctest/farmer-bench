# Field entrance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-04-field-entrance.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a field entrance is a registered infrastructure asset with a 180-day inspection clock, a condition-derived field-access derate and a repair tool, and the Water desk already renders its watch row, a blocked-access banner and a repair button; but no card names the field an entrance serves, inspection and resume are not offered where the block appears, no Guided Farm path creates a construct job, and no receipt or NAV line closes the loop.

## What the prompt asks for

- Treat the entrance as the visible "last mile" of access: a small asset with a large consequence.
- Show condition, the 180-day inspection clock (due day, overdue state) and the fields and work orders it gates.
- Let the player inspect for a risk result, then repair through a real construct job with machine, crew, days and cost.
- Preview exactly which paused work orders will resume, and make the plan entry turn green and start after the job.
- Teach that maintenance is cheaper than a missed planting or harvest window.
- Keep storm/flood damage bounded and explained, and NAV honest and single-posted.
- Guided Farm: a `Buildings & works` card with a `Roads and access` group, one row per entrance (`Field 7 entrance - condition 71% - inspect in 12 days`), a blocked-work banner and paused plan entries.
- Manual: `More tools` -> `Infrastructure`, an asset picker, inspect/repair/construct and a service panel listing the field and queued work orders.
- AI cockpit: an `Access watchlist` with condition, due day, blocked work orders and the model's calls.
- Screens: entrance card, blocked-work panel with `Why paused`, repair sheet with condition-after and resumed orders, a service map (entrance + lane badges, list alternative), receipts (inspection, failure, storm, repair, resumed work) and an empty state that teaches.
- No hidden block: every paused work order names the entrance; a disabled `Resume work` shows its reason and links to repair.
- Progression: unlock with the first field work-order tutorial, with mastery badges for an on-time repair and a season without blocked orders.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Entrance row with condition and due day | partial | partial | partial | watch rows print kind, id, service state, `condition N%`, due day and an in/past-due countdown over `water-desk.tsx:2031-2084` reading `water-plan.ts:1208-1250`; projection `observe-views.ts:2556-2698` |
| The field it serves (`Serves: Field 7`) | no | no | no | `fieldId` exists on the asset (`infrastructure-assets.ts:181-186`) but the desk asset slice publishes only id, kind, condition, due day, failed and flood flags (`protocol.ts:2175-2187`) |
| 180-day clock and overdue state | partial | partial | no | year-aware overdue is `infrastructureOverdueDays` (`infrastructure-service.ts:103-115`); the client countdown is `dueDay - context.session.day` (`water-desk.tsx:2044-2048`), which ignores the year index |
| Blocked work-order banner | partial | no | partial | a `role="alert"` strip names the watch kind and id when `serviceState === 'blocked'` and `affects` includes `field_access` (`water-desk.tsx:1986-2029`; `water-plan.ts:1253-1266`), only on the Water desk |
| Paused order keeps its place and names the entrance | partial | partial | partial | carry-over rows carry paused days and auto-cancel (`work-orders-desk.tsx:26-57`, `384-456`); `pausedReason` prints on the order line (`work-orders-desk.tsx:137-139`); watch rows hold paused ids (`observe-views.ts:2643-2671`) |
| Inspect with a risk result, in context | no | partial | partial | `inspect_infrastructure_asset` exists (`registry/infrastructure.ts:263-297`) but is only a specialist chip with no inspect button on the row or banner |
| Repair with preview of resumed work | partial | partial | partial | the row and banner open `repair_infrastructure_asset` prefilled with the asset (`water-desk.tsx:2011-2021`, `2105-2115`; `registry/infrastructure.ts:303-414`); the preview is the generic dry-run envelope (`action-dialog.tsx:427-520`) with no "will resume" list |
| Construct improvement in steps | no | partial | partial | construct work orders accept `assetId` (`registry-work-orders.ts:407-430`) and `applyInfrastructureConstruction` restores condition (`infrastructure-assets.ts:1074`); no Guided verb creates the order |
| Resume work re-checks access | no | partial | partial | `resume_work_order` exists as a tool, but the paused rail offers no per-row resume (`work-orders-desk.tsx:384-456`) |
| Schedule inspection and assign crew | no | no | no | only raw tool inputs exist (`registry/infrastructure.ts:263-297`); no day or crew surface |
| Receipts and NAV line | partial | partial | no | failure notices carry codes and enabling tools (`infrastructure-service.ts:291-295`; `language.ts:213-214`, `374-385`); NAV is priced (`infrastructure-service.ts:353-359`) but no frontend line shows the write-down or recovery |
| Teaching: tutorial, glossary, empty state | no | no | no | `tutorial.ts:104-167` has no access step; the glossary covers ditch, culvert, lane, pump and standby power but no entrance (`glossary.ts:496-537`); empty states are `water-desk.tsx:1911`, `2033` |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The watch row is not an entrance card: it never prints the served field, last inspection day or repair price even though `fieldId` and `lastInspectedDay` exist on the asset (`infrastructure-assets.ts:181-216`) and only id/kind/condition/dueDay reach the desk (`protocol.ts:2175-2187`; `observe-views.ts:2861-2870`).
- The countdown can disagree with the engine after a year rollover because the client subtracts a day-of-year from the session day (`water-desk.tsx:2044-2048`) while the engine is year-aware (`infrastructure-service.ts:103-115`).
- Inspection is not offered where the problem is met: no `Inspect` on the row, the banner or a card; the player must find the specialist chip in the tool index.
- Repair is a cash repair in context: the construct path needs a completed `construct` work order id (`registry/infrastructure.ts:318-377`), but nothing in Guided Farm stages that order, so the "real construct job" is unreachable from the entrance.
- The repair preview cannot name what resumes: paused ids sit on the watch row (`observe-views.ts:2643-2671`) and the plan entries sit in the tray, but the dialog shows only the generic envelope (`action-dialog.tsx:427-520`).
- The blocked banner lives only on the Water desk; the Field desk (`farm-desk.tsx`) and the Home tray show nothing when a field is blocked.
- No entrance-specific receipt ties inspection, repair cost and the resumed order together; the journal receives the failure code and a generic turn result (`language.ts:213-214`; `journal-panel.tsx`).
- Nothing teaches the 180-day rhythm: no tutorial step, objective, hint or glossary entry mentions an entrance (`tutorial.ts:104-167`; `glossary.ts:496-537`; `hints.ts`).

## Proposed UX

- **Field tile access badge:** a small diegetic badge on each field tile (`✓ access ok`, `⚠ access blocked`) sourced from the field's infrastructure factor, opening one popover line: `Field 7 access: entrance E-3, condition 71%, inspected day 20 of 180`.
- **`Roads and access` group in the Water & infrastructure desk:** one row per entrance with a condition ring and number, a status word (`Healthy`, `Inspect in 12 days`, `Overdue 3 days`, `Failed`), a `Serves Field 7` chip, an `Access` chip when the kind is in `DRAINAGE_ASSET_KINDS` and a chevron into the entrance card.
- **Entrance card (side sheet):** field name and id, condition ring, due day with a word countdown, last inspected, `Why this matters` ("Machines cannot reach Field 7 while this entrance is failed."), the paused work orders with operation and planned day, and the current NAV line.
- **Blocked-work strip:** `Field 7 work blocked - entrance E-3 needs repair` with `Inspect`, `Repair` and `Choose another field`; each paused row shows `Why paused: field blocked by field_entrance asset E-3` as visible text.
- **Inspection sheet:** crew, hours, cost, a risk band and one sentence ("An overdue entrance is more likely to fail at Night; an inspection can drop condition by up to 15 points"), then `Inspect`.
- **Repair sheet:** machine and crew, days, cost, condition before → after, `Will resume: Plant corn on Field 7` and `Cash after`; one cost line on confirm.
- **Construct sheet:** job type (`Repair to 100%`, `Add condition +10%`), machine, crew, days and cost, with the condition step drawn as a before → after ring.
- **Primary flow:** the player stages planting → the entry pauses amber with `Why paused` → the strip names the entrance → the card shows condition, due day and the exact paused orders → `Inspect` returns a risk band → `Repair` previews machine, crew, days, cost and the orders that resume → confirm → the entry turns green and starts → a receipt contrasts cost with paused days.
- **Receipts in the journal:** inspection (risk, result, new due day), failure (asset, field, repair tool), storm (condition lost, cap, NAV change), repair complete (cost, condition, resumed orders) and resumed work (entry green).
- **Empty state:** "No field entrances yet. Each field needs a safe way in for machines. Register one from the Infrastructure tools."

## Data and server needs

- Extend the desk asset slice with `fieldId`, `lastInspectedDay`, `lastInspectedYearIndex`, `overdueDays`, `daysUntilDue`, `repairCostCents`, `serviceFactor` and `blockingCode` (`protocol.ts:2175-2187`; `observe-views.ts:2861-2870`).
- Project the year-aware countdown from `infrastructureOverdueDays` instead of letting the client subtract a day-of-year from the session day (`water-desk.tsx:2044-2048`; `infrastructure-service.ts:103-115`).
- Attach each paused order's operation and field to the asset row, not only its id (`observe-views.ts:2673-2698`).
- Expose a construct prefill for `start_work_order` (`operation: construct`, `assetId`, `machineId`, `operator`) so the guided flow can stage the order (`registry-work-orders.ts:407-430`).
- Add catalog verbs `infrastructure-inspect`, `infrastructure-repair`, `infrastructure-construct` and `infrastructure-resume` with the asset target and prefillable keys (`action-catalog.ts` DEFINITIONS; `buildGameActions` at `action-catalog.ts:2605`).
- Surface `infrastructureAssetNavCents` on the asset slice so the receipt matches scoring (`infrastructure-service.ts:353-359`).
- Keep storm write-down, the flood cap and the seeded inspection risk in the engine; the UI reads them (`infrastructure-assets.ts:913`, `1007`).

## Accessibility

- Condition is a number, a word and a ring shape, never colour alone; the status word carries the meaning.
- The blocked strip is a `role="alert"` with a text list of paused orders; `Why paused` is visible text, not a hover title.
- Keyboard path: field tile → entrance card → inspect sheet → confirm, with focus returned to the row that opened it and `Escape` closing without spending cash.
- Numbers carry units and separators (`180 days`, `$1,250`, `71%`); the NAV line is labelled estimate or settled.
- Reduced motion keeps the condition and resumed state; only the ring fill and the green transition are removed (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows a field needs machines and that a work order targets a field.
- **Likely misconception:** the entrance is cosmetic once the lane reaches the field. The card must say the entrance itself gates access and pause a low-stakes planting order to prove it.
- **First success:** inspect an entrance before its due day, repair it, and watch the paused planting order start.
- **Teaching order:** what an entrance is, condition and due day, why the order paused, repair and resume, then maintenance versus a missed window.
- **Safe practice:** one entrance serving one small field, so the first failure pauses a low-stakes order rather than a harvest.

## Usability risks

- **Not knowing which asset paused the order** - prevention: the paused row names the entrance in `Why paused`; recovery: the strip offers `Repair` and `Resume`.
- **Repairing without knowing what resumes** - prevention: the repair sheet lists the exact orders; recovery: the plan entry turns green and starts after the job.
- **Waiting for the inspection to be due** - prevention: the due-day countdown and low-condition warning appear early; recovery: an `Overdue inspection` sheet explains the higher failure risk.
- **Trust risk: the row contradicting the engine after a year rollover** - prevention: one year-aware countdown authority; recovery: the row shows `Overdue` whenever the engine does (`infrastructure-service.ts:103-115`).

## Emotional experience and pacing

- **Before:** momentum toward planting, with a quiet assumption that access is fine.
- **During:** a small jolt when the order pauses, then focused diagnosis on one card.
- **After:** satisfaction when the repair completes and the order starts.
- **Peak and ending:** the paused entry turning executable is the peak; the receipt contrasting repair cost with paused days is the ending.

## Juice and feedback moments

- **Work order pauses** (level 2): the plan entry turns amber with the reason and the entrance row gets a dot; reduced motion: static amber; sound: none.
- **Inspection result** (level 2): condition and due day update on the ring and in text; reduced motion: instant values; sound: none.
- **Repair resumes work** (level 3, milestone): the entry turns green and the strip clears; reduced motion: instant state; sound: a short engine start, opt-in.

## Open questions

- Does a paused order teach faster than a failed order, or does it read as a bug?
- Is 180 days so long that a student only meets the entrance when it breaks?
- Should the entrance appear on the field tile before it blocks anything?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what a field entrance is and why it blocks work orders.
- [ ] The repair preview names the work orders that will resume.
- [ ] A paused work order never disappears or silently fails.
- [ ] The entrance is inspectable on its 180-day clock with condition and due day.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.
- [ ] A test names the behaviour: repairing an entrance resumes exactly the listed orders.

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned (`infrastructure-service.ts:319-344`; `scheduler/index.ts:1006`).
- The asset list and paused-work-order list must be exposed in the observation or session view (`observe-views.ts:2556-2698`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1369-1421`; `infrastructure-service.ts:353-359`).
- The 180-day inspection clock and seeded risk are engine rules (`infrastructure-service.ts:47-76`; `infrastructure-assets.ts:913`).
- Resume-on-repair must be engine state, not a browser assumption.
