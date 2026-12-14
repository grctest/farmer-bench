# Forage harvest and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/07-forage-harvest-and-storage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk lists baled forage lots with moisture, quality and combustion badges, and storage guidance classifies hay correctly, but there is no forage planner, no cut-window strip, no moisture verdict, no herd feed-cover card and no storage isolation flow.

## What the prompt asks for

- Forage tiles for `baler_hay_equipment`, `forage_cutter`, `roller` and `mulcher` with condition, hours, service, calibration chip and tractor pairing.
- Named limits: 75 hp for all four implements, 1.5 m baler, 4.6 m cutter at 5.5 ac/h, 6.1 m roller, 4.6 m mulcher at 8 ac/h, and the `alfalfa` / `cover_mix` scopes.
- A cut-window strip with optimal, late and rain-risk bands, today marked and the crop stage shown.
- A moisture card with the bale moisture estimate, the severe threshold and a plain verdict - "safe to store" or "will heat".
- A forage lot list with kg, moisture, grade, storage kind, days stored, combustion risk band and a blocked-sale reason.
- A herd feed-cover card: days of feed on hand against the herd and the purchased-feed fallback with cost.
- A storage risk card per structure: lots inside, highest risk and an isolation option.
- Actions: mow, rake, bale, mulch, roll, store bales, test lot, dry or move, feed forage and repair implement.
- Warnings for a closing window, imminent rain, moisture above the severe threshold, combustion risk, full storage, feed cover below a week, a broken implement and unterminated cover.
- Disclosures that a wet bale is blocked rather than merely risky, that rot continues in storage, and that rain-lost grade cannot be re-earned by drying.
- Accessibility: keyboard path, icon-plus-text states, kg/bales/acres/%/°C, reduced motion and tooltips for wither, severe moisture, combustion, co-storage and cover termination.
- An AI cockpit job view with the forage call, lot kg and grade deltas, and any refused bale or scope with its code.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage implement tiles | partial | partial | partial | Generic `MachineRow` (`equipment-desk.tsx:233-274`) and dossier; no forage-specific tile or calibration chip |
| Cut-window strip | no | no | no | `forageCutWindow` exists (`forage.ts:1208-1221`); no frontend reader |
| Moisture verdict card | partial | partial | no | Moisture shown per lot (`equipment-desk.tsx:1503-1507`); no severe-threshold verdict; threshold `forage.ts:157` |
| Forage lot list | partial | partial | partial | `equipment-desk.tsx:1488-1524` shows id, crop, kg, moisture, Q, heating/combustion badges and value; no storage kind, days stored or blocked-sale reason |
| Herd feed-cover card | partial | partial | no | Reserve meters only (`herd-plan.ts:352-421`; `animals-desk.tsx:701-708`); `forageCoverDays` (`forage.ts:1462`) is not shown |
| Storage risk card with isolation | partial | partial | no | Structure risk badges (`storage-desk.tsx:349-358`); no per-forage isolation action |
| Forage planner (mow/rake/bale/mulch/roll) | no | partial | no | `manage_forage` (`registry-work-order-forage.ts:38-43`) is reachable only from All tools; no action-catalog entry |
| Store bales / test lot / move | no | partial | no | Generic tools; no guided store, test or move flow in the dashboard |
| Winter feed budget | no | partial | no | `setForageBudget` (`forage.ts:1385`) and `forageBudgetClosure` (`:1511`); no UI |
| Sell forage | yes | yes | partial | `sell-forage` action (`action-catalog.ts:880-885`) -> `sell_forage` (`markets.ts:688-693`) |
| Warnings with ids and action | partial | partial | partial | Heating/combustion badges only (`equipment-desk.tsx:1508-1516`); `forageAlerts` (`forage.ts:1595`) not surfaced |
| Manual implement/field/bale pickers | n/a | partial | n/a | Generic prefill only; no forage-specific choices in `entity-choices.ts` |

## Gaps

- No forage planner: `manage_forage` (`registry-work-order-forage.ts:38-43`) schedules mow/rake/bale work orders but is absent from the action catalog and from both the Equipment and Field desk filters (`equipment-desk.tsx:49-50`, `field-desk.tsx:13-14`), so it is All-tools-only.
- No cut-window strip even though `forageCutWindow` (`forage.ts:1208-1221`) returns a `canCut` verdict and a plain detail string from the three-day forecast.
- The moisture card is a raw number in a lot row (`equipment-desk.tsx:1505-1506`); the severe threshold (`forage.ts:157`) and the "will heat" verdict are never computed in the UI.
- Forage lots omit storage kind, days stored and the sale block: `ForageLotView` (`protocol.ts:1138-1150`) carries none of them, and `forageLotSaleBlockReason` (`forage.ts:325`) is not projected.
- No feed-cover card: `forageCoverDays` (`forage.ts:1462`) and the winter budget closure (`:1511-1590`) exist in the engine, while the UI shows only a kg reserve meter with a per-head estimate (`herd-plan.ts:371-421`).
- No storage risk card with isolation: the structure badge says "heating" but there is no list of lots inside, no highest-risk value and no isolate action; `coStorageIsolationOnceKey` (`drying.ts:1496`) has no UI.
- No empty state for forage: the equipment section simply says "No baled forage on hand" (`equipment-desk.tsx:1493`).
- No forage-specific warnings: `forageAlerts` (`forage.ts:1595`) and the bale-blocked notice (`forage.ts:1169`) never reach the alert lane.
- The four forage implements are just machine rows; their calibration stamps and tractor pairing are available in the dossier but not summarised on a tile.

## Proposed UX

- **Forage strip on the Equipment desk**, above the fleet list: four small tiles (baler, cutter, roller, mulcher) with condition, hours, service chip, calibration chip and the paired tractor. An unpaired or out-of-service implement shows the blocking reason.
- **Cut-window strip:** a three-day ribbon with today marked, a sun or rain icon per day, the crop stage, and one sentence - "Next three days are dry enough to cut" or "2 wet days; defer mowing." The strip is read-only and links to the mow action.
- **Moisture card** after baling: bale moisture, the severe threshold, a verdict chip ("Safe to store" / "Will heat - blocked"), and the next action (ventilate, re-bale, move to the barn).
- **Forage lot list** grouped by storage kind (under roof, field stack, wrapped bag, silage bunker) with kg, moisture, quality, days stored, value, a combustion band and a blocked-sale reason with the enabling action.
- **Herd feed-cover card** on the Animals desk: days of cover, head count, kg on hand, a bar against a one-week line, and the purchased-feed fallback with cost per day. A shortfall shows the engine's own emergency-feed notice.
- **Storage risk card** per structure: lots inside, highest risk, and an Isolate action with its cost.
- **Forage planner** as a three-step wizard: operation (mow / rake / bale / mulch / roll) -> field -> review (acres, expected bales or kg, moisture estimate, storage destination, fuel). Every projection labelled.
- **Test-lot sheet:** lot picker, fee and three-day turnaround, and the result as a quality line with its confidence.

## Data and server needs

- Project the cut-window verdict (`forageCutWindow`) and the crop stage into the equipment or field desk view.
- Add `storageKind`, `daysStored`, `saleBlockedReason`, `enablingTool` and `testResult` to `ForageLotView` (`protocol.ts:1138-1150`); the projection is `forageLotsView` (`observation.ts:785-795`).
- Expose `forageCoverDays`, the winter budget closure and the purchased-feed cost as a herd or desk projection.
- Surface `forageAlerts` and the bale-blocked notice in `context.alerts` with ids, so the shared alert lane can carry them.
- Add mow/rake/bale/mulch/roll and bale/test/move actions to `action-catalog.ts` so they appear outside the All tools dialog.
- Add forage field, lot and storage-kind pickers to `entity-choices.ts`.

## Accessibility

- Keyboard path: forage card -> planner -> operation -> field -> review -> confirm.
- Moisture, combustion and blocked states are icon plus text with numbers; a red badge is never the only signal.
- kg, bales, acres, moisture % and temperature °C with tabular figures and explicit units.
- Reduced motion: the bale counter settles instantly; no flicker on a combustion warning.
- Wither, severe moisture, combustion, co-storage and cover termination have plain-language tooltips.
- The cut-window ribbon has a text summary for screen readers, not colour alone.

## Player mental model and learnability

- **Prerequisites:** forage must be dry enough to store; animals eat it through the winter; rain damages quality; some residue should be left or removed for the next crop.
- **Likely misconception:** "if it is baled, it is stored." The moisture card must show that a wet bale is blocked and dangerous, not just lower quality.
- **First success:** putting a dry, well-graded lot in the barn and watching feed-cover days rise.
- **Teaching order:** mow and window -> moisture and baling -> storage and rot -> feed cover -> rain and grade -> cover termination -> combustion.
- **Safe practice:** practice mode; lots can be tested before feeding; storage moves are reversible before combustion.

## Usability risks

- **A wet bale is stored because the barn had space** - prevention: the moisture verdict blocks the store action and explains why; recovery: dry or ventilate with the next action named.
- **Feed cover runs out with no early signal** - prevention: the herd card shows days of cover and the purchased-feed cost from day one; recovery: buy feed or cut more.
- **Rain damage is blamed on the bale rather than the window** - prevention: the lot card records the weather during the window; recovery: the history tab shows the cause.
- **A combustion warning is ignored as a colour** - prevention: the card says "Heating - move this lot" with the action; recovery: isolate and cool.

## Emotional experience and pacing

- **Before:** a calm, busy window with an eye on the sky.
- **During:** rhythmic satisfaction in mowing, raking and baling; a held breath when the bales come out wet.
- **After:** contentment with a full mow, or the practical worry of a heating pile.
- **Peak and ending:** the peak is a barn full of dry hay before the rain; the ending is winter feed cover. Remove panic: a wet bale should feel like a problem to solve, not a failure.

## Juice and feedback moments

- **Baling completes** (level 2): bales appear in the field and the lot counter ticks up; reduced motion: final count; sound: a soft baler thump, opt-in.
- **Barn filled with dry hay** (level 3): the storage card fills and feed cover rises to settled days; reduced motion: final card; sound: a warm rustle, opt-in.
- **Combustion warning** (level 3): the storage card holds amber with the lot ids and the move action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should bale moisture be visible at baling or only after a test?
- How much of the multi-season weed legacy should be shown before it shows up?
- Should the herd's feed cover be a hard gate or a soft warning with purchased feed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bale above the severe moisture threshold is blocked from storage with the reason and the next action.
- [ ] Rain damage is visible on the lot and cannot be restored.
- [ ] Feed cover days and the purchased-feed fallback are visible before the herd runs short.
- [ ] Combustion risk and co-storage spread are shown per structure with an isolation action.
- [ ] Failed cover termination is recorded and persists into the next season.
- [ ] Lot kg, testing, repair and feed reconcile once in the ledger.

## Core dependencies (out of scope)

- Moisture, heating, combustion, rot, feed quality and cover termination are engine models (`forage.ts:680-1595`); the UI displays them.
- Forage price factors, testing cost and turnaround, storage capacity and settlement are engine/catalog truth (`forage-constants.ts:7-35`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No forage planner: `manage_forage` (`registry-work-order-forage.ts:38-43`) schedules mow/rake/bale work orders but is absent from the action catalog and from both the Equipment and Field desk filters (`equipment-desk.tsx:49-50`, `field-desk.tsx:13-14`), so it is All-tools-only.
  - No cut-window strip even though `forageCutWindow` (`forage.ts:1208-1221`) returns a `canCut` verdict and a plain detail string from the three-day forecast.
  - The moisture card is a raw number in a lot row (`equipment-desk.tsx:1505-1506`); the severe threshold (`forage.ts:157`) and the "will heat" verdict are never computed in the UI.
  - Forage lots omit storage kind, days stored and the sale block: `ForageLotView` (`protocol.ts:1138-1150`) carries none of them, and `forageLotSaleBlockReason` (`forage.ts:325`) is not projected.
  - No feed-cover card: `forageCoverDays` (`forage.ts:1462`) and the winter budget closure (`:1511-1590`) exist in the engine, while the UI shows only a kg reserve meter with a per-head estimate (`herd-plan.ts:371-421`).
  - No storage risk card with isolation: the structure badge says "heating" but there is no list of lots inside, no highest-risk value and no isolate action; `coStorageIsolationOnceKey` (`drying.ts:1496`) has no UI.
  - No empty state for forage: the equipment section simply says "No baled forage on hand" (`equipment-desk.tsx:1493`).
  - No forage-specific warnings: `forageAlerts` (`forage.ts:1595`) and the bale-blocked notice (`forage.ts:1169`) never reach the alert lane.
  - The four forage implements are just machine rows; their calibration stamps and tractor pairing are available in the dossier but not summarised on a tile.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
