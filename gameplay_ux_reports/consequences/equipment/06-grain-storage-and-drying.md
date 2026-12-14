# Grain storage and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/06-grain-storage-and-drying.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk renders structure cards, a lot passport with wet-clock and mycotoxin lines, engine alerts and a risk table, and the Equipment desk shows the dryer asset, but there is no dryer batch planner, no aeration control, no bin-entry safety card, no inspection calendar and no mixing preview at transfer.

## What the prompt asks for

- Bin and silo cards with capacity used, condition, due day, failed flag, contents and an aeration indicator.
- A lot card with moisture, temperature, grade, bushels, wet-holding clock, prep stamp and co-stored neighbours.
- A drying desk batch planner: 500 bu/h capacity, per-call maximum, target moisture, air temperature against the 60 °C ceiling, fuel, fee and expected shrink, each labelled estimated until settled.
- A heating-risk readout band - calm, watch, heating - naming the silo or lot ids involved.
- A bin safety and entry card with crust, oxygen, temperature and a clear "entry not allowed" state with the reason.
- An inspection calendar for `grain_bin` (day 160) and `silo` (day 210) with overdue days.
- Actions for store, plan batch, dry, aerate, transfer, clean and prep, bait, inspect and repair, commercial dry and dispose.
- Warnings for wet clock, heating, safe-moisture breach, bin full, mixing past the spread limit, overdue inspection, failed structure, unsafe entry and an over-limit batch.
- Disclosures that drying does not undo mycotoxin, that mixing moved spoilage to a clean lot, and that a failed bin raised loss on every lot inside.
- Accessibility: keyboard path, icon-plus-text risk states, bushels/%/°C/L/$ with tabular figures, reduced motion and plain-language tooltips.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin and silo cards | partial | partial | partial | `storage-desk.tsx:319-362` shows id, name, free/capacity gauge, condition and three risk badges; no due day, failed flag or aeration indicator |
| Lot card / passport | partial | partial | partial | `LotPassportPanel` (`storage-desk.tsx:82-141`) + `storageLotPassport` (`lot-quality.ts:354-452`); no neighbours, no prep stamp |
| Dryer batch planner | no | partial | no | Dryer asset block `equipment-desk.tsx:1440-1486`; the batch queue is explicitly not persisted (`:1482-1484`) |
| Drying estimate (in/out, fuel, fee, heat risk) | no | no | no | `planDryerBatch` exists in the engine (`drying.ts:1097`); no frontend reader |
| Air temperature against the 60 °C ceiling | no | no | no | `DryerAssetView.airTemperatureC` is projected (`protocol.ts:1000-1013`) but never rendered; ceiling `drying.ts:1895` |
| Heating-risk band with ids | partial | partial | partial | Structure badges `storage-desk.tsx:349-358`; risk table `:376-447`; no calm/watch/heating band |
| Bin safety and entry card | no | partial | no | `bin_entry` tool (`operations.ts:633`), `get_bin_safety_status` (`infrastructure.ts:481`), engine gate `drying.ts:1865` |
| Inspection calendar | no | partial | no | Structure due-day fields are projected only generically; no calendar view |
| Wet-holding clock | yes | yes | partial | Lot passport `lot-quality.ts:435-437`; risk table `storage-desk.tsx:424-429`; suggestions `bin-heating` (`suggestions.ts:195-220`) |
| Mixing preview at transfer | no | no | no | `binMixingSpoilageShare` exists (`storage-logistics.ts:1239`); no transfer dialog |
| Prep / bait actions | no | partial | no | Quick actions filter `storage-desk.tsx:294-303`; `manage_storage` actions (`storage.ts:2340`) |
| Storage guidance by product class | yes | yes | no | `storageGuidance` (`lot-quality.ts:867-885`) with grain at `:660-706`; rendered `storage-desk.tsx:164-172` |
| Alerts with codes | partial | partial | partial | `storage-desk.tsx:367-375` lists `code: message`; no enabling action per alert |
| Manual lot/structure pickers | n/a | partial | n/a | Generic field prefill `storage-desk.tsx:55-64`; `entity-choices.ts` has no storage-specific binder |

## Gaps

- The dryer is an asset card, not a desk: `equipment-desk.tsx:1440-1486` shows throughput, fuel rate, condition and fuel available, and says the batch queue is not persisted, while `drying.ts` already has `startDryingBatch`/`progressDryingBatch`/`finishDryingBatch` (`:210-306`) and a `DryingBatchQueue` (`:67-106`).
- No preview of a drying batch: bushels in/out, shrink, fuel, fee and heat-damage risk are computed by `planDryerBatch` (`drying.ts:1097`) but never shown before commitment.
- Air temperature is projected (`DryerAssetView.airTemperatureC`, `protocol.ts:1005`) and never displayed; a student cannot see the 60 °C ceiling before a batch is heat-damaged.
- No aeration control: `manage_storage action=aerate` exists (`storage.ts:2340-2390`) with `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` (`drying.ts:593`), but the Storage desk only lists it as a generic quick action.
- No bin-entry card: the tool and the safety gate exist (`operations.ts:633`, `drying.ts:1865`), but the desk shows no crust, oxygen, temperature or "entry not allowed" state.
- Structure cards omit projected fields: `prepFreshDaysRemaining`, `stormDamagePct`, `floodProtected` and `enablingTool` are in `StorageStructureView` (`protocol.ts:819-836`) but not rendered.
- No inspection calendar: day-160/day-210 due dates and overdue days have no home; the Equipment service queue (`equipment-desk.tsx:1568-1627`) is machine-shaped.
- Co-storage is invisible per lot: `StorageLotView` has no neighbour list, so the spread of spoilage from one lot to another cannot be seen before it happens.
- The risk table (`storage-desk.tsx:376-447`) is a flat list of every risky lot; there is no ordering by severity, no per-lot action, and no grouping by structure.
- Alerts are text only (`storage-desk.tsx:367-375`); the `enablingTool` on `StorageAlertView` (`protocol.ts:860-865`) is not offered as a button.
- The empty state covers only the lot passport ("No grain lots are in storage", `storage-desk.tsx:89`); there is no first-run guidance for building storage or buying a dryer.

## Proposed UX

- **Storage desk, one screen, three bands.** Top: a summary strip (total bushels, value, structures, wet lots, heating lots). Middle: structure cards with capacity bar, condition, due day, failed flag, aeration on/off, and a contents count. Bottom: a lot drawer for the selected structure.
- **Lot drawer:** a passport table with moisture, temperature, grade, bushels, wet clock, holding window, mycotoxin index and prep stamp, plus a "co-stored with" row listing neighbours and a one-line risk explanation. Each risk gets an icon plus a sentence plus the action button.
- **Drying desk sheet** opened from a wet lot or the dryer card, with: lot picker, bushels (capped at the per-call maximum), target moisture, air-temperature slider with the 60 °C ceiling marked, and a live estimate block - bushels out, shrink, fuel litres, fee, heat-damage risk - every number labelled "(est.)" until the batch settles. Confirming starts a batch that appears in a queue with hours remaining.
- **Aeration control:** a structure toggle with hours, a plain note ("24 h max per call; cools 0.1 air exchanges per hour"), and a resulting temperature estimate labelled as an estimate.
- **Bin safety card:** for the selected structure, crust, oxygen, temperature and a verdict strip - "Entry not allowed: crust and low oxygen. Use the authorised procedure." - with the entry form disabled and the reason in text.
- **Inspection calendar:** a two-row strip, `grain_bin` and `silo`, each with due day, days left or overdue, and an Inspect button.
- **Transfer dialog:** lot, target structure, receiving lot moisture, spread against the limit, and a warning line - "This will share spoilage with L-1042." - before confirm.
- **Alert lane:** each alert as `code`, message and an action button from `enablingTool`, sorted by severity.

## Data and server needs

- Project a dryer plan preview: `planDryerBatch` inputs and outputs (bushels in/out, fuel gallons, fee cents, heat-damage risk, hours) through a preview route or as `PreviewResult.details`.
- Persist and project the drying batch queue (`DryingBatchQueue`, `drying.ts:67-106`); today `DryerAssetView` carries only the asset.
- Add `dueDay`, `failed`, `aerationOn`, `prepFreshDaysRemaining` and `contentsLotIds` to `StorageStructureView` (`protocol.ts:819-836`).
- Add `coStoredLotIds`, `prepStamp`, `heatingRiskBand` and `binEntryBlockedReason` to `StorageLotView` (`protocol.ts:838-858`).
- Expose the mixing spread and spoilage share as a transfer preview; the engine already computes both (`storage-logistics.ts:1239-1265`).
- Surface `enablingTool` from `StorageAlertView` as an action id the client can resolve.

## Accessibility

- Keyboard path: Storage -> structure -> lot -> action -> preview -> confirm.
- Heating, moisture, entry safety and failure are icon plus text; the risk band has words, not only colour.
- Bushels, moisture %, temperature °C or °F, fuel L and money $ with tabular figures and explicit units.
- Reduced motion: gauges settle instantly; the risk band changes without pulsing.
- Wet holding, mycotoxin, co-storage, aeration and entry safety have plain-language tooltips linked from the label.
- The batch planner announces its estimate as "estimated" to assistive tech, not only visually.

## Player mental model and learnability

- **Prerequisites:** grain spoils when wet or warm; drying costs fuel; a bin is a structure that can fail; some risks continue after grain looks dry.
- **Likely misconception:** "dry grain is safe grain." The lot drawer must keep mycotoxin risk and grade history beside moisture, so drying is seen as stopping some clocks but not all damage.
- **First success:** drying a wet lot to safe moisture and watching the risk band fall to calm.
- **Teaching order:** moisture and safe storage -> aeration and temperature -> drying cost -> mixing -> prep and inspection -> heating and mycotoxin -> failure and repair -> disposal.
- **Safe practice:** practice mode; batches are previewed; aeration and transfer are reversible before sale.

## Usability risks

- **A student believes a dried lot is fully recovered** - prevention: the lot drawer keeps mycotoxin risk and grade history beside moisture; recovery: the journal shows what drying did and did not fix.
- **Mixing happens silently during a transfer** - prevention: the transfer dialog shows the receiving lot's moisture and the spread against the limit; recovery: the mixing decision and spoilage share are recorded on both lots.
- **The wet-holding clock is invisible until the grain is refused** - prevention: the clock is on the lot drawer from the first wet bushel; recovery: a buyer refusal names the moisture and grade.
- **Dryer capacity is believed higher than it is** - prevention: the planner shows the provisional 500 bu/h rate and the per-call maximum, labelled provisional; recovery: split the batch.

## Emotional experience and pacing

- **Before:** the quiet satisfaction of a full bin and the low hum of responsibility.
- **During:** attentive check-ins - aeration nights, drying runs, a storm warning.
- **After:** calm when the lots are stable; a real sting when a bin heats or fails.
- **Peak and ending:** the peak is opening a bin in spring to find sound grain; the ending is the sale grade and the year's storage ledger. Remove anxiety without removing vigilance: the risk band should inform, not nag.

## Juice and feedback moments

- **Drying batch completes** (level 2): the moisture number counts down to the settled value and the risk band relaxes; reduced motion: final numbers; sound: a low fan tone fading out, opt-in.
- **Bin prep stamped** (level 2): a fresh-year stamp rolls onto the bin card and the spoilage multiplier dims; reduced motion: static stamp; sound: a broom sweep, opt-in.
- **Heating alert** (level 3): the silo card warms to amber with the affected lot ids and the action; reduced motion: static amber card; sound: one low note, opt-in.
- **Structure fails** (level 3): the bin card cracks to a failed state and the contained lots dim; reduced motion: static failed card; sound: a heavy creak, opt-in.

## Open questions

- Should the player see the inside of the grain (temperature probes) or only a risk band?
- How much of the mycotoxin chain should be visible before the buyer discounts it?
- Is commercial drying a good teaching contrast or a shortcut that avoids the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot card shows the wet-holding clock and heating risk from the first wet bushel.
- [ ] Drying shows bushels in and out, fuel, fee and heat-damage risk before the batch runs.
- [ ] Mixing past the spread limit is previewed and its spoilage share is recorded on both lots.
- [ ] Bin inspection due days are visible independently for `grain_bin` and `silo`, and a failed bin's spoilage step is shown.
- [ ] Bin entry refusal names the reason and the authorised path.
- [ ] Spoilage, fees, fuel and sales reconcile once in the ledger.

## Core dependencies (out of scope)

- Drying is an engine procedure with provisional capacity (`drying.ts:368-384`); there is no dryer machine id, and the prompt does not invent one.
- Wet-holding clocks, heating, spoilage, grade decay, structure failure and settlement are engine models (`storage-logistics.ts:809-1311`); the UI displays them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The dryer is an asset card, not a desk: `equipment-desk.tsx:1440-1486` shows throughput, fuel rate, condition and fuel available, and says the batch queue is not persisted, while `drying.ts` already has `startDryingBatch`/`progressDryingBatch`/`finishDryingBatch` (`:210-306`) and a `DryingBatchQueue` (`:67-106`).
  - No preview of a drying batch: bushels in/out, shrink, fuel, fee and heat-damage risk are computed by `planDryerBatch` (`drying.ts:1097`) but never shown before commitment.
  - Air temperature is projected (`DryerAssetView.airTemperatureC`, `protocol.ts:1005`) and never displayed; a student cannot see the 60 °C ceiling before a batch is heat-damaged.
  - No aeration control: `manage_storage action=aerate` exists (`storage.ts:2340-2390`) with `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` (`drying.ts:593`), but the Storage desk only lists it as a generic quick action.
  - No bin-entry card: the tool and the safety gate exist (`operations.ts:633`, `drying.ts:1865`), but the desk shows no crust, oxygen, temperature or "entry not allowed" state.
  - Structure cards omit projected fields: `prepFreshDaysRemaining`, `stormDamagePct`, `floodProtected` and `enablingTool` are in `StorageStructureView` (`protocol.ts:819-836`) but not rendered.
  - No inspection calendar: day-160/day-210 due dates and overdue days have no home; the Equipment service queue (`equipment-desk.tsx:1568-1627`) is machine-shaped.
  - Co-storage is invisible per lot: `StorageLotView` has no neighbour list, so the spread of spoilage from one lot to another cannot be seen before it happens.
  - The risk table (`storage-desk.tsx:376-447`) is a flat list of every risky lot; there is no ordering by severity, no per-lot action, and no grouping by structure.
  - Alerts are text only (`storage-desk.tsx:367-375`); the `enablingTool` on `StorageAlertView` (`protocol.ts:860-865`) is not offered as a button.
  - The empty state covers only the lot passport ("No grain lots are in storage", `storage-desk.tsx:89`); there is no first-run guidance for building storage or buying a dryer.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
