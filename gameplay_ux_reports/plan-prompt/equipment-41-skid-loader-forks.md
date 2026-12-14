# Skid loader pallet forks - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-41-skid-loader-forks.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the forks exist as a priced catalog attachment and can be bought, mounted and used for lift/carry construction through machinery tools, but the dashboard never presents them as the precise material-handling tool, never shows the load limit, and never resolves a queued job into a readable pass card.

## What the prompt asks for

- A distinct machine: new $1,650, used $825, lease $44/month, instant delivery.
- Mount/switch (0.5 h, 8 kph) and self-propelled operation with the loader.
- Bound `construct` orders add 10% structure condition, once per order.
- Wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale.
- Condition, hours, attachment state and next action exposed.
- Material handling as the forks' signature work ("Handle materials" in the Plan queue, structure quick action).
- Guided Farm: Shop card "Skid loader pallet forks", Inbox job report, journal, Holdings.
- Manual: machinery tools and attachment picker; construct work-order form.
- AI cockpit: trace of the forks chosen, materials moved, condition gain and sale.
- Before/after: gain preview, switch time, fuel estimate; then "+10% structure condition", fuel and wear lines.
- Warnings: wrong attachment, wet/grounded site, reserve fuel.
- Distinctness: own Holdings row and NAV line, parent loader named.
- Tutorial chain: mount → move materials → one construct job → service → sell; later keep it serviceable, compare lease vs buy, avoid a breakdown.
- Failure recovery: no loader, wrong attachment, wet/grounded, empty tank, breakdown, lien-blocked sale.
- Operator required; batch mount/handle/construct/service; queued work resolves at Night.
- Accessibility: keyboard pickers, text+icon status, units m/h/L/%/$, reduced motion, screen-reader labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forks as their own buyable asset with three prices | partial | partial | no | Catalog row with new/used/lease prices and 1.2 m width (`equipment.json:499-526`); the shop shows one generic "Buy machinery" button (`shop-dialog.tsx:124-133`) |
| Mount / switch with 0.5 h and 8 kph shown | no | partial | no | `configure_machine` exists (`machinery-configure.ts:37`) and prices the switch (`machinery.ts:990-1012`) but no screen shows the current binding or its hours |
| Construct order adds 10% exactly once | no | partial | no | Engine stamps and caps the gain (`registry-work-orders.ts:445-457`, `infrastructure-assets.ts:1094`); no receipt or repeat refusal in the UI |
| Lift/carry suitability and load limit | no | no | no | Forks are `['lift','carry']` with `ratedLoadT 1.0` (`application-constraints.ts:1998-2003`, `equipment.json:519`); overload returns `LOADER_OVERLOAD` (`application-constraints.ts:2047-2060`) with nobody naming it before submit |
| Material-handling verb | no | no | no | No `handle materials` operation exists; lift/carry are construct sub-tasks only (`application-constraints.ts:1979`), and the construct verb is absent from the human action catalog |
| Wear and site wear shown | no | partial | no | Wear math (`machinery.ts:300-330`); only field-condition warnings appear when a field is linked (`equipment-desk.tsx:866-899`) |
| Fuel from the loader's 70 L tank at 5 L/h | partial | partial | no | Loader tank and burn (`equipment.json:411-438`), reserve (`machinery.ts:1461`), attachment tank stamped at acquisition (`registry/machinery.ts:131-150`), dossier gauge (`equipment-desk.tsx:775-787`) |
| Condition, hours, service, last job, next action | partial | partial | no | Dossier (`equipment-desk.tsx:758-977`) and resume rows (`equipment-desk.tsx:1041-1074`); no per-attachment next action |
| Forks distinct from loader in Holdings and NAV | partial | partial | no | Parts-table row (`equipment-desk.tsx:1076-1143`); Holdings machine list (`holdings-card.tsx:64-80`) has no parent link or NAV line |
| Queued job resolved at Night is readable | partial | partial | no | Booking board and resume rows show status (`equipment-desk.tsx:1145-1191`); the pass result lives in inbox text and the journal |
| AI trace of the forks job and sale | no | no | no | Trace groups rounds and domains only (`decision-trace.ts:166-241`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The forks' identity is a parts-table row under the loader (`equipment-desk.tsx:1076-1143`), so the narrowest, most precise attachment reads as an accessory, not an asset.
- The load limit is invisible. `ratedLoadT` is 1.0 for the forks (`equipment.json:519`) and the overload gate is an engine refusal (`application-constraints.ts:2047-2060`); a player learns the limit only by being refused.
- "Handle materials" is not a game verb: lift/carry exist only as construct sub-tasks (`application-constraints.ts:1979`), and `construct` has no action-catalog entry, so the forks' signature work starts in the all-tools index.
- The mount state is a raw field: `attachmentId` is read into `machineFields` (`equipment-desk.tsx:432-442`); there is no slot view, no mounted pill and no switch cost.
- The shop card does not exist and the three prices are not comparable anywhere in the player surface; used condition 58 (`machinery.ts:691-692`) and the 12-month lease with no buyout (`machinery.ts:1689-1710`) are never explained side by side.
- Wrong-attachment and wet-site refusals are post-submit engine checks (`scheduler/machine-capability.ts:376-421`, `application-constraints.ts:2021-2046`); the form shows neither the required sub-task nor the site state.
- A queued job's Night resolution is not presented as a pass card: the player must reconstruct fuel, wear and result from inbox text and the journal.
- Holdings lists machines without the parent loader (`holdings-card.tsx:64-80`), so the attachment/loader relationship is lost exactly where the prompt wants it kept distinct but linked.
- The loader operator certification (`scheduler/machine-capability.ts:448-450`) is not surfaced in the crew panel when a construct job is planned.

## Proposed UX

- **Loader bay** with three slots: `Bucket`, `Blade`, `Forks` (mounted highlighted). Each slot shows condition, rated load ("Forks · lift/carry · 1.0 t") and the `Switch: 0.5 h · 8 km/h` pill.
- **Attachment detail** for the forks: condition gauge, engine hours, service due, "Fuel: loader tank 70 L · 5 L/h · 5 L reserve", rated load, last job and one next-action line.
- **Shop card**: `1.2 m · narrowest`, `Material handling / construction`, `Delivers immediately`, `New $1,650 / Used $825 · condition 58% / Lease $44/mo · 12 months, no buyout`, and "Works with your skid loader".
- **Material-handling job card**: sub-task picker `lift` / `carry`, load in tonnes with the 1.0 t rating gauge, structure and material target, preview of hours, fuel and wear, and an inline `Overload` warning before binding.
- **Queue card**: after confirming, the job stays visible with `queued · resolves at Night`, then becomes a pass card: `WO-21 · lift 0.6 t · 2.4 h · diesel 12 L · forks -1% · structure +10%`.
- **Refusal copy**: "Forks lift and carry; this job needs the blade to grade. Switch? (0.5 h)" and "Load 1.4 t exceeds the forks' 1.0 t rating - use the bucket or split the load."
- **Holdings row**: `Forks · mounted on SL-1 · condition 61% · value $1,090`, with the loader named and a separate NAV line.
- **Primary flow:** notice a material pile or structure → open the loader bay → mount the forks → choose lift/carry → read the load gauge and preview → confirm → Night pass → read the pass card → service or sell.
- **Mode labels:** Guided Farm shows `Guided Farm · Human`; a leased attachment shows a lease chip; the AI replay reads `AI`.

## Data and server needs

- Extend `MachineView` (`protocol.ts:1018-1050`) with attachment slots, parent loader id, rated load, supported sub-tasks, switch hours/km and tank source.
- Project a `ConstructJobView` from the `start_work_order` dry run (scheduler is dry-runnable, `registry.ts:218-230`) with sub-task, load, required attachment, condition gain, hours, fuel, wear and queue state; the dry run already returns the order (`registry-work-orders.ts:1136-1185`).
- Surface `ATTACHMENT_CONSTRUCT_SUITABILITY`, `CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT`, `LOADER_OVERLOAD` thresholds and `FUEL_TANK_RESERVE_L` in the payload instead of duplicating them in the client.
- Carry the Night resolution (pass result, fuel, wear, condition gain) into the session inbox or a typed `workOrderResults` projection so the pass card is not reconstructed from prose.
- Keep the parent-loader link on the machine record and the Holdings projection so the attachment/NAV line can name the base.
- Keep the lien check on sale in the preview so a blocked sale names the lien.
- No new route: the context and machinery tools carry the data.

## Accessibility

- Keyboard: slot radio group, sub-task radio, load number input with step buttons, confirm and cancel; focus returns to the slot after the dialog closes.
- Load and condition are text plus meter ("Load 0.6 t of 1.0 t", "Condition 61%"), never colour alone.
- Units are explicit: t, m, h, L, L/h, %, $.
- Status is icon plus word (`Mounted`, `Queued`, `Resolves at Night`, `Overloaded`).
- Reduced motion: slot highlight and load meter update instantly; no pallet slide animation is required for meaning.
- The pass card and refusal are announced in a polite live region; the load meter exposes `role="meter"`.

## Player mental model and learnability

- **Prerequisites:** the student knows materials must be moved and that one loader mounts one attachment at a time.
- **Likely misconception:** the forks are just a narrower bucket, so anything the bucket does the forks do more precisely. Forks lift and carry; they do not dig or grade.
- **First success:** mount the forks and complete one lift or carry job with a pass card showing the load, hours and 10% condition gain.
- **Teaching order:** forks as an asset → three prices → mount and switch → lift versus carry → load limit → fuel and wear → service and sale.
- **Safe practice:** one light pallet on level ground before a structure job, with the load gauge visible.

## Usability risks

- **Overloading the forks** - prevention: the load gauge shows 1.0 t and turns amber at 90%; recovery: the refusal names the bucket or a split load, and the order is not created.
- **Using the forks for a grading job** - prevention: the job card shows the sub-task and the forks' suitability; recovery: "This job needs the blade to grade" with a switch shortcut.
- **Losing a queued job in the Night resolve** - prevention: the queue card persists with its state and the pass card appears in the inbox; recovery: the journal keeps fuel, wear and result.
- **Trust risk: reading the forks as a separate machine with its own tank** - prevention: the detail names the parent loader and the tank source; recovery: the Holdings row and NAV line stay linked but distinct.

## Emotional experience and pacing

- **Before:** the practical satisfaction of having the right tool for heavy things.
- **During:** careful, precise moves - the narrowest attachment should feel the most exact.
- **After:** a tidy stack, a pass card and a service line.
- **Peak and ending:** a clean material move is the peak; the condition-and-service line is the ending. Remove the feeling that the forks are interchangeable with the bucket.

## Juice and feedback moments

- **Fork mount** (level 2): the tines slide into the bay and the mount pill shows 0.5 h; reduced motion: instant swap; sound: pin click, opt-in.
- **Material move** (level 2): the pallet snaps to the tines and settles on the pad; reduced motion: instant placement; sound: none.
- **Construct complete** (level 3, milestone): the structure bar gains its segment and the pass card stamps; reduced motion: final bar; sound: wood creak, opt-in.
- **Wear chip** (level 1, decision surface): condition text updates with an icon; reduced motion: same; sound: none.

## Open questions

- Do students ever choose the forks over the bucket for construction, or is the bucket always first?
- Is the 1.2 m narrowness felt anywhere on the map, or is it only a shop number?
- How should three attachments share one loader's tank in the UI without implying three separate tanks?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the forks without JSON.
- [ ] The forks are distinct from the loader in Holdings and NAV, with the parent named.
- [ ] New, used and lease prices are labelled and comparable.
- [ ] The switch time is visible.
- [ ] The 1.0 t load rating is shown before an overload is refused.
- [ ] A construct order adds 10% exactly once and the receipt says so.
- [ ] Fuel is labelled as the loader tank with the reserve respected.
- [ ] A queued job resolves into a readable pass card.
- [ ] Refusals are specific and non-destructive.

## Core dependencies (out of scope)

- Construction condition gain, wear and overload math live in the engine.
- A first-class material-handling operation (beyond construct lift/carry) is an engine/scheduler dependency.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
- Used-equipment condition and lease terms are catalog and engine facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - loader bay
- **Still open** (this report's own Gaps):
  - The forks' identity is a parts-table row under the loader (`equipment-desk.tsx:1076-1143`), so the narrowest, most precise attachment reads as an accessory, not an asset. - _likely addressed - verify_ (wave: "loader bay")
  - The load limit is invisible. `ratedLoadT` is 1.0 for the forks (`equipment.json:519`) and the overload gate is an engine refusal (`application-constraints.ts:2047-2060`); a player learns the limit only by being refused. - still open
  - "Handle materials" is not a game verb: lift/carry exist only as construct sub-tasks (`application-constraints.ts:1979`), and `construct` has no action-catalog entry, so the forks' signature work starts in the all-tools index. - still open
  - The mount state is a raw field: `attachmentId` is read into `machineFields` (`equipment-desk.tsx:432-442`); there is no slot view, no mounted pill and no switch cost. - still open
  - The shop card does not exist and the three prices are not comparable anywhere in the player surface; used condition 58 (`machinery.ts:691-692`) and the 12-month lease with no buyout (`machinery.ts:1689-1710`) are never explained side by side. - still open
  - Wrong-attachment and wet-site refusals are post-submit engine checks (`scheduler/machine-capability.ts:376-421`, `application-constraints.ts:2021-2046`); the form shows neither the required sub-task nor the site state. - still open
  - A queued job's Night resolution is not presented as a pass card: the player must reconstruct fuel, wear and result from inbox text and the journal. - still open
  - Holdings lists machines without the parent loader (`holdings-card.tsx:64-80`), so the attachment/loader relationship is lost exactly where the prompt wants it kept distinct but linked. - _likely addressed - verify_ (wave: "loader bay")
  - The loader operator certification (`scheduler/machine-capability.ts:448-450`) is not surfaced in the crew panel when a construct job is planned. - _likely addressed - verify_ (wave: "loader bay")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
