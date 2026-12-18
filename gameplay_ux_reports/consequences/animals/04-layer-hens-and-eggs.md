# Layer hens and eggs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/04-layer-hens-and-eggs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the poultry flock page shows eggs ready, laying head, the lay multiplier, the flock's light program and molt recovery, a poultry batch timeline with countdowns, and a species-chore card that can collect eggs, check the brooder and change litter. The biggest missing piece is still the egg basket itself: "Eggs ready" is one uncollected number with no collected stock, age, grade, broken/contaminated share or storage temperature, and the litter and brooder conditions that drive the nightly losses are still never published to the player.

## Since the last report

- **Remains** - the egg basket is one number (`animals-desk.tsx:978-1035`; `eggLayReadout` reads only `uncollectedEggs`, `layingHead` and `layMultiplier`, `herd-plan.ts:1176-1195`). Collected stock appears only as a generic "Product units" row on the Home tab (`herd-plan.ts:1935-1944`).
- **Remains** - species chores are one-tap buttons on a dedicated card (`animals-desk.tsx:1685-1760`) and a repeat claim in the same phase is refused by the engine (`species-husbandry.ts:294-311`) - but the card passes only `choreId`, never the flock (`animals-desk.tsx:1742`), and its message text still embeds `perform_species_chore choreId=...` (`species-husbandry.ts:756`, `species-husbandry.ts:764-766`).
- **Remains** - no brooder readout. `check_brooder` writes `brooderTempC` onto the herd (`species-husbandry.ts:332-341`), but `speciesDetail` is not part of `HerdObservation` (`observe.ts:1402`), so no desk panel can read it.
- **Remains** - litter condition is invisible. The care row shows bedding age only (`animals-desk.tsx:2263-2266`); `litterConditionPct` decays 2 points a night and debits health below 40 (`species-husbandry.ts:47-52`, `species-husbandry.ts:937-1026`) and is not published.
- **Remains** - egg storage temperature and the cold-chain downgrade have no flock surface (`species-husbandry.ts:63-70`, `species-husbandry.ts:1027-1072`); the saleable-lot view carries no holding temperature (`protocol.ts:1164-1196`; `holdingTempC` is on `StorageLotView`, `protocol.ts:1563`).
- **Remains** - shell quality is published per batch (`observe.ts:1397`; `observe-views.ts:4031-4033`) but `poultryBatchTimeline` never reads it (`herd-plan.ts:1746-1812`); only an alert below 80% mentions it (`poultry.ts:981-985`).
- **Remains** - standstill is a header chip and gate row (`herd-plan.ts:1947-1954`, `herd-plan.ts:861-880`); a movement certificate is a `manage_livestock` action (`livestock.ts:97`) with no Guided verb, and depopulation is engine-only (`livestock-reportable.ts:325`).
- **Remains** - the egg sale runs through the Market desk's generic saleable lots and `sell_product`, not the flock page; the tool returns `eggShellQualityMultiplier` (`registry-livestock-sales.ts:1555`, helper `registry-livestock-sales.ts:260`), but the receipt's settlement filter drops that key because it does not look like a settlement term (`settlement-preview.ts:63-64`), so the shell multiplier never reaches the player.
- **Newly found** - the sale gate resolves a remedy by tool name only (`sale-gate-banner.tsx:59-65`). A standstill row's remedy is `manage_livestock action:standstill_status` (`herd-plan.ts:869`), there is no standstill action in the catalogue, and any available `manage_livestock` action matches - so the button beside a standstill can open "Feed a herd" instead of the standstill status.
- **Newly found** - the Eggs tab prints engine enabling strings verbatim: "Collect with `manage_livestock action=collect`" (`animals-desk.tsx:988-990`, source `poultry.ts:1122`) and "Next step `manage_poultry action=light`" (`animals-desk.tsx:1013-1015`, source `poultry.ts:1112`).

## What the prompt asks for

- See the baseline: flock id, head, age, lay rate, shell quality, product units, feed and water reserves, litter condition, collection stamp, coop type, light program, health and vaccination state, quarantine.
- Name the trigger: skipped feed or water chores, stale and wet litter, an overcrowded coop, a skipped egg collection, a skipped brooder or litter chore, or a diseased bird under `realism_v1`.
- Feel the first effect: reserve share, litter condition, health, shell quality, uncollected units, disease severity and the care stamp change visibly.
- Watch it compound: litter decays two points a night and debits health below 40%, lay falls, shell quality drops, uncollected eggs age, grade and storage decay accrue under clear bounds.
- See it spread: one sick bird reaches flock-mates through shared litter, coop air and feed and water; contaminated eggs reach the same lot and buyer; an HPAI order puts the flock under standstill and can depopulate it.
- Find it after the year boundary: health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt and light state, depopulation history.
- Act on the first warning: a flock card naming cause, severity, flock ids, deadline and the enabling action before the eggs or flock are lost.
- Recover at a real cost: feed and water, litter and brooder chores, collect, thin, treat or vaccinate, standstill, or depopulate with indemnity - charged once and bounded, residual damage kept.
- Face the buyer: dirty, broken, contaminated or withdrawn eggs and unhealthy hens are downgraded or refused at every outlet.
- Reconcile: egg dozens, spent-hen head removal, lot provenance, cash, receivables, indemnity, evasion fine and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, lay rate, shell quality, litter, light, withdrawal | partial | partial | no | `EggPanel` `animals-desk.tsx:978-1035`; poultry header facts `herd-plan.ts:1827-1853`; `flockReadout` `herd-plan.ts:1206-1224` |
| Coop card: density, litter age, brooder temperature | partial | partial | no | Bedding chip `animals-desk.tsx:2263-2266`; `beddingAgeDays` `livestock-husbandry.ts:783`; `assessBrooder` `livestock-ration.ts:650`; no brooder or litter readout in the desk |
| Egg basket: collected vs uncollected, grade, storage temperature | partial | partial | no | "Eggs ready" only `animals-desk.tsx:982-991`; floor-egg degradation `poultry.ts:735-772`; collectable units `poultry.ts:804-817` |
| Health board: disease severity, vaccination, quarantine, HPAI | partial | partial | no | Disease chip `animals-desk.tsx:2257-2261`; standstill chip `herd-plan.ts:1947-1954`; `poultryAlerts` `poultry.ts:905-1001` |
| Movement card: control zone, certificate, evasion fine | partial | partial | no | Standstill only as a chip and gate row `herd-plan.ts:1947-1954`, `herd-plan.ts:861-880`; no certificate verb in `action-catalog.ts` |
| Sale gate: shell multiplier, housing premium, refusal, release | partial | partial | partial | Generic `saleGate` `herd-plan.ts:855-918`; `SaleGateBanner` `sale-gate-banner.tsx:48-141`; multipliers only in the sale response `registry-livestock-sales.ts:1553-1560` |
| Chores: feed, water, litter, collection, brooder | partial | partial | no | `SpeciesChores` `animals-desk.tsx:1685-1760`; `perform_species_chore` `action-catalog.ts:1026-1035`; `SPECIES_CHORES` `species-husbandry.ts:176-240` |
| Molt and light program | partial | partial | no | Flock rows `animals-desk.tsx:992-1016`; `poultry-light`/`poultry-molt` `action-catalog.ts:962-983`; `layerLayMultiplier` `poultry.ts:642` |
| Batch lifecycle | yes | partial | no | `LifecyclePanel` `animals-desk.tsx:1037-1077`; `poultryBatchTimeline` `herd-plan.ts:1746-1812` |
| Standstill and depopulation with indemnity | no | partial | no | `orderStandstill` `livestock-reportable.ts:197`; `depopulationPlan` `livestock-reportable.ts:325`; no card or preview |
| Year-boundary carry-over visible | no | no | no | History is current linked records only `animals-desk.tsx:2130-2136` |
| Receipt and reconciliation | partial | partial | no | `ToolReceipt` `action-dialog.tsx:1082-1094`; "Do another" `action-dialog.tsx:1128-1130` |

## Gaps

- The egg basket is one number: `EggPanel` shows "Eggs ready", laying head and the multiplier (`animals-desk.tsx:982-991`), with no collected stock, age, grade, broken or contaminated share, even though the engine computes floor-egg degradation (`poultry.ts:735-772`) and collectable units (`poultry.ts:804-817`).
- Uncollected eggs have no distinct visual state from stored eggs. The only hint is the word "ready"; the Home tab's generic product-units row (`herd-plan.ts:1935-1944`) does not say whether it includes the nest.
- Litter condition is a thin bedding-age chip (`animals-desk.tsx:2263-2266`), not a litter card with age, wetness and the nightly health debit (`species-husbandry.ts:47-52`, `species-husbandry.ts:937-1026`).
- There is no brooder card. The temperature is written to the herd (`species-husbandry.ts:332-341`) but never published (`observe.ts:1402`), so the 24-35 °C band and its health penalty (`species-husbandry.ts:53-57`) cannot be seen.
- Shell quality exists per batch (`observe.ts:1397`; `observe-views.ts:4031-4033`) but no card reads it; it appears only in an alert below 80% (`poultry.ts:981-985`).
- Egg storage temperature and the cold-chain downgrade are engine-only (`species-husbandry.ts:63-70`, `species-husbandry.ts:1027-1072`). The egg lot's holding temperature is not in the saleable-lot view (`protocol.ts:1164-1196`); the storage passport has a generic temperature line, not the egg-specific 7 °C limit (`storage-desk.tsx:240-294`).
- Standstill has no card and no release path: it is a chip (`herd-plan.ts:1947-1954`) and a gate row, the movement certificate has no Guided verb (`livestock.ts:97`), and depopulation has no preview, acknowledgement or records-kept statement (`livestock-reportable.ts:325`).
- The chore card does not preselect the flock: it opens the action with `{ choreId }` only (`animals-desk.tsx:1742`), so the player must re-choose the flock in the form.
- The egg sale is not on the flock page: the Sell tab shows the herd gate, minerals and cull quote (`animals-desk.tsx:2116-2129`), while eggs sell from the Market desk's saleable lots (`market-depth.tsx:244-320`, `action-catalog.ts:692-697`). The shell multiplier is returned (`registry-livestock-sales.ts:1555`) but filtered out of the receipt (`settlement-preview.ts:63-64`).

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the layer card -> Herd page -> Eggs tab. The card shows head, a lay chip and at most one care badge (`animals-desk.tsx:3031-3145`).
- **Flock header:** head, age, lay rate, shell-quality chip, litter condition, light program, withdrawal and standstill chips - icon + text (`animals-desk.tsx:779-803`).
- **Coop card:** density against the cap, litter age and condition, brooder temperature with its 24-35 °C band when chicks are present, and the litter/brooder chore buttons (`species-husbandry.ts:53-57`, `species-husbandry.ts:176-240`).
- **Egg basket:** collected versus uncollected as two labelled counts, the oldest uncollected age, the grade estimate with its factors, and the storage temperature against 7 °C with a "not measured" state (`species-husbandry.ts:63-70`).
- **Collection moment:** a Collect action with a receipt that books the night's accrual into saleable dozens and shows the broken/contaminated loss separately (`species-husbandry.ts:351-434`).
- **Health board:** disease cards with severity, vaccination coverage, quarantine, and an HPAI standstill card naming the order, control zone, certificate path and release action (`livestock-reportable.ts:197-267`).
- **Depopulation flow:** a confirm-only dialog showing the indemnity, the flock lost and the records kept; an acknowledgement must be explicit before confirm enables (`livestock-reportable.ts:325`).
- **Molt and light:** the current photoperiod against the stimulatory threshold, days to molt, and the light/molt actions with cost and suppression window (`poultry.ts:642-691`, `action-catalog.ts:962-983`).
- **Sale gate:** shell multiplier, housing premium, refusal code in words and the release action as a button (`registry-livestock-sales.ts:1553-1560`).
- **Receipt:** a collection, a litter change and a sale each end on a receipt with units, grade and cash or health effect; a refused egg lot keeps the refusal and release path (`action-dialog.tsx:1082-1133`).

## Data and server needs

- Publish collected versus uncollected egg units, the oldest age, broken and contaminated shares and the storage temperature to the flock view; the engine already has the degradation (`poultry.ts:735-772`, `species-husbandry.ts:1027-1072`).
- Add brooder temperature and the `assessBrooder` band to the flock observation (`livestock-ration.ts:650`; today `speciesDetail` is not published, `observe.ts:1402`).
- Publish `litterConditionPct` and its nightly health debit (`species-husbandry.ts:47-52`, `species-husbandry.ts:937-1026`).
- Carry shell quality, lay multiplier, photoperiod, days to molt and molt recovery in one typed flock readout (`observe.ts:1394-1397` already carries most of it).
- Surface standstill, control zone, certificate state and depopulation indemnity from `livestock-reportable.ts:197-377`.
- Add shell and housing multipliers to the sale gate view, and keep them in the receipt (they are currently dropped by `settlement-preview.ts:63-64`).

## Accessibility

- Keyboard: flock board -> Herd page -> tablist (Arrow/Home/End at `animals-desk.tsx:1964-1970`) -> action -> confirm; the dialog traps focus (`action-dialog.tsx:76`) and Escape backs out (`action-dialog.tsx:264`).
- Shell quality, disease, standstill and withdrawal stay icon + text; tone is never the only encoding.
- Numbers carry kg, L, °C, dozens and dollars with `tabular-nums` (`animals-desk.tsx:252-261`).
- Chore and action chips are `size="sm"` at 28 px (`animals-desk.tsx:1736-1747`; `button.tsx:25`), below the 44 px target.
- At 360 px the basket and health board stack in one column; collected versus uncollected must be told by label and count, never colour. Not verified this pass.
- Reduced motion is global (`global.css:216-236`, `global.css:263-274`); the lay gauge settles instantly and disease or depopulation events do not flash.

## Player mental model and learnability

- **Prerequisites:** hens need feed, water, clean litter and light; eggs must be collected and kept cool.
- **Likely misconception:** "eggs wait safely in the nest." The basket must show uncollected units ageing and the grade slipping, so collection reads as a daily chore, not a harvest (`poultry.ts:735-772`).
- **First success:** a full morning basket of clean, premium eggs.
- **Teaching order:** feed and water -> litter -> collection -> brooder -> molt and light -> vaccination -> standstill and depopulation -> movement.
- **Safe practice:** practice mode; chores are reversible; a sale is previewed before confirm (`action-dialog.tsx:470-489`).

## Usability risks

- **Uncollected eggs are read as stored eggs** - prevention: the basket separates collected from uncollected and shows their age; recovery: collect now and grade honestly.
- **Trust risk: "Eggs ready 120" is read as 120 saleable eggs.** It is the uncollected pool, and floor-egg breakage and contamination can reduce what the collection actually books (`poultry.ts:735-772`, `poultry.ts:804-817`). Prevention: label it "in the nest" and show the expected collectable after breakage. Recovery: the collection receipt separates saleable dozens from the loss (`species-husbandry.ts:351-434`).
- **A standstill reads as a freeze** - prevention: the standstill card names the order, the control zone and the release path (`livestock-reportable.ts:197-267`); recovery: movement certificate or wait.
- **Depopulation is taken for a reset** - prevention: the plan shows the indemnity, the lost flock and the history kept; recovery: confirm only after the preview (`livestock-reportable.ts:325`).
- **Depopulation is confirmed by momentum** - prevention: confirm requires the indemnity preview to be acknowledged; recovery: the receipt keeps the indemnity and the history stays inspectable.
- **Disabled-action risk: the standstill gate can offer the wrong action.** The gate's remedy button matches only on `toolName` (`sale-gate-banner.tsx:59-65`), so a standstill row (`herd-plan.ts:869`) can open an unrelated `manage_livestock` action, while the movement-certificate action itself is not in the catalogue. Prevention: put a Movement certificate button beside the order. Recovery: the standstill chip stays in the header until the order clears (`herd-plan.ts:1947-1954`).

## Emotional experience and pacing

- **Before:** the small daily pleasure of a flock.
- **During:** busy chores, then a sick-bird card that raises the stakes.
- **After:** satisfaction at a full basket, or the weight of a depopulation order.
- **Peak and ending:** the first HPAI standstill is the peak; the settlement of the spent hens is the ending. Remove helplessness: always show the next action.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into the basket and settle; reduced motion: final count; sound: soft cluck, opt-in.
- **Litter changed** (level 1): the litter bar resets and the nightly health debit stops; reduced motion: static bar; sound: none.
- **Chicks arrive** (level 3): the brooder fills and the count settles where the hatchery seam is present; reduced motion: static count; sound: tiny chirps, opt-in.
- **Standstill lifted** (level 2): the movement card clears; reduced motion: static card; sound: one calm note.

## Open questions

- Should the opening flock be the tutorial flock for every player?
- How much of HPAI should appear in the standard ruleset versus `realism_v1`?
- Should uncollected eggs ever be recoverable by a later collection, or is the loss final?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - the chore messages still embed `perform_species_chore choreId=...` (`species-husbandry.ts:756`) and the Eggs tab prints `manage_livestock action=collect` (`animals-desk.tsx:988-990`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the shared dialog does (`action-dialog.tsx:470-489`); depopulation has no flow.
- [ ] The result is visible in the journal/inbox and can be inspected - the receipt is (`action-dialog.tsx:1055-1133`); the journal shows only farm-wide deltas (`feedback.ts:77-115`).
- [ ] The opening flock's zero feed and water reserve is surfaced immediately, not after the first night - zero feed/water does render as a warning reserve and a Care badge (`herd-plan.ts:264-280`, `animals-desk.tsx:3071`), but the opening flock itself is not in the files read; not verified.
- [ ] Litter decay debits health nightly and the penalty persists until the litter is changed - engine-side (`species-husbandry.ts:937-1026`); no litter readout on the flock page.
- [ ] Uncollected egg units accrue and are visibly distinct from collected stock - one "Eggs ready" number (`animals-desk.tsx:982-991`).
- [ ] A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen buyer - engine-side (`species-husbandry.ts:1027-1072`); the flock Sell tab shows only the herd gate (`animals-desk.tsx:2116-2129`).
- [ ] HPAI standstill and depopulation show the indemnity, the movement limits and the history kept - a standstill chip exists (`herd-plan.ts:1947-1954`); no indemnity or depopulation flow.
- [ ] Egg storage above the safe temperature downgrades the lot at settlement - engine-side (`species-husbandry.ts:1027-1072`); no storage temperature surface.
- [x] Chore claims cannot double-credit or double-charge - the engine refuses a repeat claim in the same phase/day (`species-husbandry.ts:294-311`, `species-husbandry.ts:351-357`); proven by the guard, not exercised this pass.
- [ ] Every chore is one tap with the flock preselected; count fields are bounded, unit-labelled and defaulted - the button passes `choreId` only (`animals-desk.tsx:1742`).
- [ ] The egg sale receipt shows dozens, grade, multipliers and cash; a refusal keeps the lot and the release path - the sale is generic and the shell multiplier is filtered out of the receipt (`settlement-preview.ts:63-64`).
- [ ] Depopulation shows the indemnity and the records kept before its confirm can enable - no depopulation flow in the dashboard.
- [ ] The flock page at 360 px has no horizontal overflow and 44 px chore targets - not verified this pass; chore chips are 28 px (`button.tsx:25`).
- [ ] Axe reports no serious/critical violations with the standstill and depopulation dialogs open - no such dialogs exist; not verified this pass.

## Core dependencies (out of scope)

- The lay curve, litter decay and shell-quality models are engine calibration; the UI displays them.
- Egg grade multipliers, housing premiums and HPAI risk are engine/catalog truth.
- Indemnity, fines and NAV are engine settlement; the UI reconciles but never recomputes.
