# Grain bin and silo - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-33-grain-bin-and-silo.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the storage desk is one of the richer desks (structure status, fill gauges, prep freshness, lot passports, risk tables, alerts), and the engine enforces prep, aeration, mixing and confined-space entry, but the player-facing fill, aerate and entry flows are still generic argument forms with no capacity bounds, mixing warning or safety checklist.

## What the prompt asks for

- Storage as a real decision: which bin, which lot, how wet, how long, aerated or not, with a destination picker that shows free bushels, moisture compatibility and prep days remaining.
- Prep that pays for itself and expires: $25 + 2 owner hours, fresh for 180 days, with the spoilage multiplier visible ("spoilage x0.6").
- Mixing, wet holding, heating and mycotoxin made visible before they ruin a lot, with nightly lines ("Night shrink -12 bu", "Wet holding day 3 of 5", "Silo heating: 21% moisture at 22 °C for 18 h").
- An unmissable human-safety gate: no entry without oxygen, harness and a standby observer, each gate shown red/green with its fix.
- A full lifecycle: acquire/build, prep, fill, hold, draw/sell, inspect, repair, dispose, plus storm/flood protection.
- A bin detail with a vertical fill gauge, layered lots, moisture/temperature trend, prep badge, inspection due day and actions.
- In-dialog receipts for fill, draw and entry, and a deal visible before commitment (free bushels after the load, moisture gap, mixing warning, spoilage multiplier).
- An AI trace that can replay a storage year and show losses.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure overview with status chip and capacity | yes | yes | partial | `storage-desk.tsx:659-762` (Healthy/Watch/Heating/Failed from `structureStatus`, `96-150`) |
| Bin detail: vertical gauge, lots, prep badge | partial | yes | no | Gauge `storage-desk.tsx:476-489`; lots `519-545`; prep `712-722`; no moisture/temp trend, no inspection due |
| Destination picker with free bu and moisture | no | partial | no | `structureId` options are bare labels (`entity-options.ts:376-385`); free capacity only on the desk (`storage-desk.tsx:404-446`) |
| Bushels bounded by free capacity, shortfall shown | no | partial | no | `store-grain` form is lot + structure (`action-fields.ts:377`); server rejects, no client bound |
| Mixing warning before grain moves | no | partial | no | `binMixingDecision` (`engine/storage-logistics.ts:1174-1230`); `binMixingDockagePct` shown only at sale (`lot-quality.ts:134-137,261-263`; `haul-settle-wizard.tsx:55`) |
| Prep cost, 180 days and spoilage multiplier | partial | partial | no | Prep badge `storage-desk.tsx:712-722`; constants `BIN_PREP_FRESH_DAYS = 180`, multipliers 0.6/0.45/1.0, $25 + 2 h (`engine/storage-logistics.ts:343-353`) are engine-only |
| Aerate / dry / move actions | partial | yes | no | Quick actions `storage-desk.tsx:967-989`; `manage_storage` actions `storage.ts:2340-2395` |
| Safe bin entry checklist with fixes | partial | partial | no | Engine resolves persisted O2 probe, harness and observer (`engine/bin-entry.ts:26-131`); UI is a generic `enter_bin` select (`action-fields.ts:187`) plus a refusal sentence |
| Nightly shrink / wet holding / heating / mycotoxin lines | partial | partial | no | Risk table `storage-desk.tsx:814-885`; passport `lot-quality.ts:498-503,530-538`; no per-bin nightly narrative |
| Failed structure raises spoilage | partial | partial | no | `Failed` chip `storage-desk.tsx:113-126`; store refusal `storage.ts:2434-2440`; no stated penalty on the card |
| Storm/flood protection and repair | partial | yes | no | Flood-protected row `storage-desk.tsx:427-435,738-748`; protect/repair quick actions `623-625` |
| Draw/sell at grade with receipt | partial | yes | partial | `grain-sale-wizard.tsx:99-286`; `SettlementTicket` `999-1007`; lot grade at `lot-quality.ts:441-447` |
| AI trace of a storage year | no | no | partial | `DecisionTracePanel` only in `RunDetail.tsx:580`; tool rounds, no storage losses |
| No raw bin or lot ids | no | no | no | Ids printed at `storage-desk.tsx:458,527,919`; `Copy id` at `941-947` |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- The fill decision is not a decision surface: `store-grain` is a lot select and a structure select with bare labels, no free capacity, no moisture compatibility and no mixing warning - even though the engine has `binMixingDecision` and the desk already knows free space.
- The prep economics are half-shown: the badge says "prep fresh N d", but the multiplier (0.6 prepped, 0.45 baited, 1.0 unprepped) and the $25 + 2 h cost are not on the card, so the player cannot see that prep pays.
- Confined-space entry is a safety gate that lives only in server state: the engine reads a persisted probe, harness and observer (`bin-entry.ts:26-131`), and `assign_bin_observer` exists, but the UI offers one raw select with no red/green gates or fixes.
- Aeration is a quick-action button, not a bin control with air temperature, equilibrium moisture and fan cost; the engine already derives air from the weather (`storage.ts:1698-1740`).
- There is no per-bin nightly story: shrink, wet holding, heating and mycotoxin are scattered between a risk table and the lot passport instead of a dated line on the bin.
- Inspection due day, temperature trend and a layered lot stack are not projected, so the bin detail cannot look like a living pantry.
- The failed-structure penalty is invisible until storing is refused (`storage.ts:2434-2440`).

## Proposed UX

- **Storage board:** one card per structure with name, `used / total bu`, status chip, moisture and temperature of the hottest lot, days held, prep badge with days left, and a one-line "next action" ("aerate today", "prep expired", "inspect due"). Cards sort by risk, not by id.
- **Bin detail:** vertical fill gauge with a layered lot stack (oldest at the bottom), a small moisture/temperature trend line with a text summary, prep badge, inspection due day, and four buttons: Fill, Aerate, Inspect, Enter.
- **Fill dialog:** destination picker listing every bin with free bushels, moisture and prep days; a bushels field defaulted to the lot's full weight and soft-bounded to free capacity with the shortfall shown ("only 180 bu free - 32 bu will stay in the lot"); a moisture-gap line and the mixing warning before the load moves; a spoilage-multiplier line; the deal total; Confirm.
- **Safety dialog:** a checklist of four named gates - oxygen reading (with the persisted probe or "safe-air default"), crusted grain, harness, standby observer - each green/red with a one-line fix ("assign an observer", "ventilate first"). Entry stays refused until all pass.
- **Prep:** a `Prep bin · $25 + 2 h` button that shows "fresh for 180 days, spoilage x0.6 (x0.45 baited)" before and after.
- **Nightly bin log:** dated lines on the bin card for shrink, wet holding, heating hours and mycotoxin risk, each with a one-click action.
- **Receipt:** after fill, draw or entry, keep bin, bushels before/after, moisture, prep badge, grade, shrink and cash (if sold), with "Do another bin" and "Inspect".

## Data and server needs

- `StorageDeskView` already publishes structures, lots, alerts and a note (`protocol.ts:1523-1529`), and `StorageLotView` carries moisture, grade, temperature, RH, ventilation, holding days, wet-holding hours, mycotoxin index and grade suspicion (`protocol.ts:1474-1514`); the missing pieces are a prep multiplier, inspection due day and a short trend series.
- The fill preview needs the engine's `binMixingDecision` result and the prep multiplier for the chosen bin, computed server-side so the client never re-derives them (`engine/storage-logistics.ts:1174-1230`).
- The safety dialog needs `ResolvedBinEntrySafety` (oxygen, harness, observer and their sources) exposed before the call, not only in a refusal (`engine/bin-entry.ts:35-131`).
- The aeration form needs weather-derived air temperature, equilibrium moisture and fan cost from `aerateStorage` (`storage.ts:1698-1740`).
- Bushel bounds need the structure's free capacity in the option detail; `storageCapacityAvailable` is already the single authority (`storage.ts:151-160`).

## Accessibility

- Keyboard: fill range with arrow keys, and the safety checklist fully keyboard operable; the action dialog already traps and restores focus (`action-dialog.tsx:137,229-235`).
- Temperature and moisture status use text plus icon, never colour alone; the status chip's reason is already written out (`storage-desk.tsx:471-473`).
- Units: `bu`, `%`, `°C`, `days`, `$`; tabular figures in tables and receipts.
- The fill gauge keeps `role="meter"` with `aria-valuetext` ("Silo 2: 640 of 1,000 bu"), as at `storage-desk.tsx:476-489`.
- Charts need a text summary and a data table; reduced motion is global (`styles/global.css:216,263-274`).
- At 360 px the fill dialog and safety checklist stack in one column; every gate keeps its red/green state as a word plus icon.

## Player mental model and learnability

- **Prerequisites:** the student knows grain comes off the field wet or dry and must be kept somewhere before sale.
- **Likely misconception:** a bin is a passive container. Moisture, temperature and mixing keep changing the lot at night; the card must show heating, wet-holding and mycotoxin lines, not just bushels.
- **First success:** prep a bin, fill it with a dry lot, see the prep badge and a healthy status chip, then draw and sell at the grade earned.
- **Teaching order:** capacity and moisture compatibility -> prep freshness -> mixing -> aeration and inspection -> safe entry -> draw and sale.
- **Safe practice:** a prepped starter bin with one dry lot lets the first fill and draw run with no spoilage risk, and a refused entry changes nothing.

## Usability risks

- **Filling a wet lot into a dry bin** - prevention: the mixing warning and moisture gap before the load moves; recovery: choose another bin or dry first, and the lot card keeps its history.
- **Assuming a bin is safe because it is full** - prevention: the status chip reads Healthy/Watch/Heating/Failed with temperature and days held; recovery: aerate or move the grain and watch the nightly line change.
- **Entering the bin to "check" it** - prevention: four separate red/green gates with fixes; recovery: the refusal names the failing gate and the fix.
- **Trusting the heating temperature as measured** - prevention: label it an estimate, since the engine uses a provisional 25 °C warm-grain assumption (`engine/storage-logistics.ts:1143`); recovery: show the model value beside any assumed value.
- **A bin disabled in the picker with no reason** - prevention: every bin stays listed with free bushels and a "full / too wet / mixing" reason; recovery: the dryer or another bin is one click away.
- **Reading the prep badge as permanent** - prevention: days remaining and the spoilage multiplier on the badge; recovery: re-prep is offered from the same card with its cost.

## Emotional experience and pacing

- **Before:** stewardship and a little worry - "what is in the bins?"
- **During:** calm routine on healthy bins, rising attention when a chip turns amber.
- **After:** relief when a heating event is caught in time; honesty when a lot loses grade.
- **Peak and ending:** the night alert that turns a bin around is the peak; the sale ticket with its shrink and spoilage lines is the ending.

## Juice and feedback moments

- **Prep complete** (level 2): the prep badge stamps "fresh for 180 days" with the multiplier; reduced motion: instant badge; sound: opt-in broom sweep (`lib/sfx.ts:43-48`).
- **Heating alert** (level 1): the amber chip and the nightly line sit together with an `Aerate` action; reduced motion: same; sound: none.
- **Draw and sale** (level 3): bushels count down, the grade chip settles and the check posts; reduced motion: final values with a highlight; sound: opt-in auger hum.
- **Entry refusal** (level 1): each gate shows red or green with the reason; reduced motion: same; sound: none.

## Open questions

- Does the 180-day prep clock read as a maintenance rhythm or as an arbitrary expiry?
- Which spoilage cause - wet holding, mixing or failed structure - should the first season teach?
- Is the 25 °C heating assumption visible enough that a student can explain the estimate?

## Acceptance criteria

- [ ] A student can prep, fill, aerate and sell grain without JSON.
- [ ] Capacity, moisture and mixing are checked before grain moves.
- [ ] Prep freshness and its spoilage multipliers are visible.
- [ ] Wet holding, shrink, heating and mycotoxin progress visibly over nights.
- [ ] Unsafe bin entry is refused with each gate's status and a fix.
- [ ] A failed structure raises spoilage on its contents.
- [ ] Storm/flood damage and protection are reachable, and repair clears storm damage only at full condition.
- [ ] Stored grade reaches the sale price.
- [ ] The AI trace can replay a storage year and show losses.
- [ ] No raw bin or lot id appears; destinations are picked by name with free bushels, moisture and prep state.
- [ ] Bushels are bounded by free capacity and the shortfall is shown, not silently trimmed.
- [ ] Every safety gate is a named red/green line with its fix, and entry stays refused until all pass.

## Core dependencies (out of scope)

- Spoilage, shrink, heating and mycotoxin math live in the engine (`engine/drying.ts`, `engine/storage-logistics.ts`).
- Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate (`engine/storage-logistics.ts:1143`).
- Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly.
- Bin-entry safety enforcement is engine-side (persisted probe, harness, observer); the UI can present gates but cannot invent them (`engine/bin-entry.ts:26-131`).
