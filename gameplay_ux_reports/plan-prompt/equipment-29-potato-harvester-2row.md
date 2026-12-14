# Potato harvester (2-row trailed) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-29-potato-harvester-2row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the harvester is a catalog machine and the harvest, root-store, clamp, service and sale tools exist, with a strong Storage desk for cellar capacity, wet holding and lot quality, but there is no pre-lift dialog, no pass card, no cure/grade panel on the lot, no stone/frost/bruise summary before commitment, and no honest contractor comparison for the potato lift.

## What the prompt asks for

- Weigh owning, leasing or hiring the lift, with the 35-day lead made obvious.
- Legible potato-only scope, 150 hp tractor and 2 ac/h pace before committing.
- Storage as the real bottleneck: a full cellar blocks lifting and the player sees why.
- Stone, frost, mud and bruise risk visible before the pass; grade loss visible after.
- A full machine life: acquire, lift, cure, store, service, repair, winter lay-up, resell.
- A shop card with 2-row trailed badge, 1.8 m width, 2 ac/h, potato-only, 150 hp, three labelled prices, 35-day pill and a "Compare with hiring" button.
- A pre-lift dialog with acres, expected tonnes/cwt, soil moisture, stone class, frost forecast, bruise-risk meter, storage destination and free capacity, pass hours and cost preview.
- A pass card with tonnes lifted, storage fill and a stop that respects the field boundary.
- A cure/grade panel (cure stage, temperature band, grade chips, damage reasons, projected sale value) and a storage handoff with block reasons.
- A journal entry with acres, tonnes, grade, damage, fuel, hours, condition and cash.
- Specific non-destructive refusals and an honest "not available yet" state when no potato-lift contractor exists.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvester shop card with three prices, 35-day pill, potato scope, 150 hp, 2 ac/h | no | no | no | `shop-dialog.tsx:124-133` is one button; catalog data in `equipment.json:864-889` |
| Buy / lease with arrival date | partial | partial | no | `buy_machine` (`machinery.ts:848`), `lease_machine` (`machinery.ts:1689`); `availableDay`/`leadTimeDays` in `protocol.ts:1037-1039` |
| 35-day lead checked against the lifting window | partial | partial | no | `liftingWindowRefusal` (`machinery.ts:184-219`) is wired only for `beet_defoliator_lifter` (`machinery.ts:126-128`); potato falls through |
| Compare own vs lease vs hire | no | partial | no | contractor market has `combine_harvest` but no potato-lift service (`contractor-capacity.ts:18-33`); `get_contractor_market` (`machinery.ts:1957`) is a raw form |
| Configure harvester + tractor | partial | partial | no | `configure_machine` (`machinery-configure.ts:37`); power check in `equipment-desk.tsx:809-848` |
| Storage destination and free capacity before lifting | partial | partial | no | `StorageDeskView.structures` (`protocol.ts:819-836`, card `storage-desk.tsx:319-362`); `store_root_crop` is a separate later form (`storage.ts:2793`) |
| Stone / mud / frost / bruise risk before the pass | partial | partial | no | stone survey rows in `field-pass-planner.tsx:53-114`; field warnings `machine-dossier.ts:1147-1229`; no bruise meter |
| Lift with pass card, storage fill, boundary stop | partial | partial | no | harvest action (`action-catalog.ts:135-143`); booking board `equipment-desk.tsx:1145-1191`; no pass card |
| Cure and grade on the lot | partial | partial | no | root-store quality in `crop-quality.ts:248-344`; lot passport `lot-quality.ts:354-452`; sale wizard estimate `grain-sale-wizard.tsx:39,82` |
| Journal with tonnes, grade, damage, cash | no | partial | no | `journal-panel.tsx` code+lines; `crop-desk.tsx:568-700` attributes harvest lots and loss factors |
| Service / repair / lay-up / resale | partial | partial | no | workshop tools `machinery.ts:1477,1620`, `machinery-repair.ts:55`; workshop buttons `equipment-desk.tsx:1266-1330` |
| AI trace of lift decision and outcome | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) shows calls and rejections |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **No potato-lift window guard.** `EQUIPMENT_LIFTING_CROP` (`machinery.ts:126-128`) names only the beet set, so a 35-day potato harvester order can arrive after the potato harvest window (`potato.json:45-55`) without a warning or refusal.
- **No bruise/stone story in one place.** `stoneSurvey` lives in the field-pass planner (`field-pass-planner.tsx:53-114`) and moisture warnings in the machine dossier (`machine-dossier.ts:1147-1229`), but nothing joins them to the harvester or estimates grade risk.
- **Storage is a later, separate action.** The harvest form has no destination field; a student lifts first and only then discovers a full cellar in `store_root_crop`.
- **No cure/grade panel.** The lot passport shows moisture, grade and storability, but not a cure stage, temperature band, damage reasons, or projected value as the prompt asks.
- **No pass card.** There is no tonnes-lifted count-up, storage fill during the pass, or boundary-aware stop.
- **No honest hire comparison.** The contractor market is grain-oriented; the UI does not say "no potato-lift contractor" - the service simply is not listed.
- **Journal cannot reconcile.** No tonnes, grade, damage, fuel, hours, condition and cash deltas in one entry.

## Proposed UX

- **Shop card.** 2-row trailed badge, 1.8 m width, 2 ac/h, "Potato only", 150 hp, and the three price rows (Buy $68,000 / Resale $35,700 / Lease $1,530 per month) with a 35-day delivery pill. "Compare with hiring" opens a sheet that honestly shows custom combine harvest as the only published service, states that no potato-lift contractor exists in the catalog, and offers own or lease.
- **Delivery tracker.** Reuse the Equipment desk Delivery section (`equipment-desk.tsx:901-931`) but add the potato lifting window; amber when arrival is after the window, with "Plan next season" and "Keep an eye on frost".
- **Pre-lift dialog.** Field card (acres, expected tonnes/cwt, soil moisture, stone class from the survey, frost forecast, bruise-risk meter), storage destination with free capacity and a block reason when full, pass hours at 2 ac/h, and a cost preview (fuel, labour, wear). Confirm is disabled until the destination has room or the player chooses "store after selling".
- **Pass card.** Tonnes lifted, storage fill bar, "slow pass · 2 ac/h" note, and Stop at the last completed boundary.
- **Cure/grade panel.** On the stored lot: cure stage (curing / holding), temperature band, grade chips (US No. 1 / No. 2 / cull), damage reasons (stones, bruise, frost, disease), and projected sale value that links to the sale wizard.
- **Storage handoff.** Structure, capacity before/after, and a block reason when full with a link to the enabling action (`StorageStructureView.enablingTool`, `protocol.ts:835`).
- **Journal.** Acres, tonnes, grade, damage, fuel, hours, condition and cash in one entry with a plain sentence first.
- **Machine dossier.** Add a harvester-specific block to `equipment-desk.tsx:758-1263`: stones seen, last grade, last field, condition trend, and next best action.

## Data and server needs

- Project the equipment catalog into the client so the shop card is data-driven; `equipmentId` is currently free text because `entity-options.ts:45-62` has no equipment entry.
- Extend `liftingWindowRefusal` to the potato harvester, or return the lifting window in `MachineView` so the delivery tracker can warn client-side.
- Add bruise/stone/frost inputs to a harvest preview: `harvest_field` accepts `frostOverride`, `trafficOverride` and settings (`field-work.ts:650-659`), so the preview can price them.
- Expose cure stage and grade projections for root lots (engine `crop-quality.ts:248-344` already computes sugar/tare and storability; the projection needs to reach `StorageLotView`, `protocol.ts:838-858`).
- Surface a root-store capacity block before lifting: `store_root_crop` already refuses over-capacity (`storage.ts:2793-2830`), so return the same numbers in the pre-lift preview.
- Keep dry-run: `harvest_field` and `store_root_crop` are in dry-run domains (`registry.ts:218-230`).

## Accessibility

- Keyboard path field → action → storage → confirm; keep the `ActionDialog` focus trap and restore focus to the launching row.
- Grade and damage use text plus colour; storage fill bars are labelled meters ("Cellar: 820 of 1,000 cwt").
- Quantities always carry units (ac, cwt, t, %, h, L) with tabular figures.
- Reduced motion: no shaking or animated damage; progress updates discretely.
- Warnings are full sentences with a cause and a fix, readable by a screen reader.

## Player mental model and learnability

- **Prerequisites:** the student has grown potatoes, knows they are stored before sale, and that the harvester is potato-only.
- **Likely misconception:** the harvester is the bottleneck. Storage is: a full cellar blocks lifting, and the 35-day lead means the machine must be planned before the frost window closes.
- **First success:** lift one field with storage space free, then see the cure/grade panel and the stored lot.
- **Teaching order:** compare own vs lease vs hire, storage capacity, pre-lift risks (stone, frost, mud), the pass, then cure and grade.
- **Safe practice:** every refusal is non-destructive - no potatoes half-lifted, no cash moved - and the pass stops at the field boundary.

## Usability risks

- **Lifting into a nearly full cellar** - prevention: the pre-lift dialog shows destination and free capacity, and a full store blocks with "Sell, move or expand storage first"; recovery: the enabling tool is linked.
- **Ignoring stone, frost or mud risk** - prevention: each warning states its effect ("Mud increases wear ×2.5 and can ground the machine"); recovery: wait, choose another field, or accept with a damage warning.
- **Treating grade as a flag rather than money** - prevention: damage and grade show as cwt and dollars; recovery: the projected sale value on the lot reconciles with the wizard.
- **Trusting a contractor option that does not exist** - prevention: the compare sheet says "no potato-lift contractor in this market yet"; recovery: own or lease is offered.

## Emotional experience and pacing

- **Before:** protective tension - the crop you grew is at risk.
- **During:** slow, careful pace with the storage bar in view.
- **After:** pride at a good grade; candid loss at damage.
- **Peak and ending:** the cure/grade panel settling is the peak; the stored lot and its sale value are the ending. Remove the surprise of a rejected load.

## Juice and feedback moments

- **Lift pass** (level 2): tonnes count up while the storage fill rises; reduced motion: discrete updates; sound: harvester chain, opt-in.
- **Grade panel** (level 2): grade chips settle with damage reasons attached; reduced motion: instant; sound: none.
- **Storage-full block** (level 1): the block reason and next tool appear in the dialog; reduced motion: same; sound: none.
- **Frost warning** (level 1): the forecast chip turns amber with "lift now or protect"; reduced motion: same; sound: none.

## Open questions

- Is 2 ac/h too slow to be fun, or does it sell the weight of harvest?
- Do students understand the cure window, or is it just a waiting timer?
- How should the game show that storage is not free - shrink, loss rate, or a dollar figure?

## Acceptance criteria

- [ ] A student can compare owning versus hiring before buying.
- [ ] The 35-day lead and the price/residual/lease figures are clearly distinct.
- [ ] Potato-only scope, 150 hp and 2 ac/h are shown before the pass.
- [ ] Storage capacity is checked before lifting, and a full store blocks with a next step.
- [ ] Stone, frost, mud and bruise risk are visible before commitment.
- [ ] The cure and grade outcome, including damage reasons, is visible afterwards in the journal and on the lot.
- [ ] A bad lift is visibly worth less at sale, not just flagged.
- [ ] Service, repair, lay-up and resale are reachable and settle once.
- [ ] Refused actions leave cash, crop and storage unchanged.
- [ ] The AI cockpit can show the same lift decision and its outcome.

## Core dependencies (out of scope)

- Potato cure and grade modelling, stone ingestion and bruise math live in the engine; the UI can only display their results.
- A potato-lift contractor service may not exist in the core catalog; the frontend must show an honest unavailable state rather than invent one.
- Full-store preflight currently covers bushel lots only; root-store capacity checks are a core dependency. The UI should still show cellar capacity from the root-store numbers it can read.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
- **Still open** (this report's own Gaps):
  - **No potato-lift window guard.** `EQUIPMENT_LIFTING_CROP` (`machinery.ts:126-128`) names only the beet set, so a 35-day potato harvester order can arrive after the potato harvest window (`potato.json:45-55`) without a warning or refusal. - still open
  - **No bruise/stone story in one place.** `stoneSurvey` lives in the field-pass planner (`field-pass-planner.tsx:53-114`) and moisture warnings in the machine dossier (`machine-dossier.ts:1147-1229`), but nothing joins them to the harvester or estimates grade risk. - _likely addressed - verify_ (wave: "machine identity page")
  - **Storage is a later, separate action.** The harvest form has no destination field; a student lifts first and only then discovers a full cellar in `store_root_crop`. - still open
  - **No cure/grade panel.** The lot passport shows moisture, grade and storability, but not a cure stage, temperature band, damage reasons, or projected value as the prompt asks. - still open
  - **No pass card.** There is no tonnes-lifted count-up, storage fill during the pass, or boundary-aware stop. - still open
  - **No honest hire comparison.** The contractor market is grain-oriented; the UI does not say "no potato-lift contractor" - the service simply is not listed. - still open
  - **Journal cannot reconcile.** No tonnes, grade, damage, fuel, hours, condition and cash deltas in one entry. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
