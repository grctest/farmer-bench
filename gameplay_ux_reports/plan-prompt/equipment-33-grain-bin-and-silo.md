# Grain bin and silo - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-33-grain-bin-and-silo.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Storage desk is one of the strongest surfaces in the dashboard (structure capacity, risk badges, lot passports with moisture/temperature/mycotoxin, alert lines and storage-aware guidance), and the engine already enforces confined-space entry gates and prep freshness, but prep freshness, storm/flood damage and next-step links are not shown, the fill dialog has no moisture-compatibility warning, and bin entry is a raw schema form rather than the unmissable safety checklist the prompt requires.

## What the prompt asks for

- Storage as a real decision: which bin, which lot, how wet, how long, aerated or not.
- Prep (sweep, bait, aeration check) taught as paying for itself and expiring after 180 days.
- Mixing, wet holding, heating and mycotoxin visible before they ruin a lot.
- An unmissable human-safety gate: no entry without oxygen, harness and a standby observer.
- The full lifecycle: acquire/build, prep, fill, hold, draw/sell, inspect, repair, dispose.
- A storage overview card per structure with capacity, moisture, temperature, days held, prep freshness, condition and a Healthy / Watch / Heating / Failed chip.
- A bin detail with a vertical fill gauge, layered lot list (oldest at the bottom), trend sparkline, prep badge, inspection due day and action buttons.
- A fill dialog with free bushels, moisture compatibility and a two-point mixing warning.
- A safety dialog with each gate green/red and a plain explanation of why entry is refused.
- A journal entry with bushels, shrink, spoilage, grade change and cash if sold.
- Nightly lines ("Night shrink -12 bu", "Wet holding day 3 of 5", "Silo heating…", "Mycotoxin risk 54…") and specific refusals.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage overview with capacity, condition and risk chips | yes | yes | partial | `storage-desk.tsx:319-362` over `StorageStructureView` (`protocol.ts:819-836`); risk badges `heating`, `wet holding`, `sample grade?` |
| Prep freshness and 180-day clock | partial | partial | no | `prepFreshDaysRemaining` is projected (`protocol.ts:834`) but not rendered in `storage-desk.tsx`; prep tool `manage_storage` action `prep_bin` (`storage.ts:2340-2400`, `:814-900`) |
| Fill with capacity check | partial | partial | no | `store_grain` (`storage.ts:2402`), `store_root_crop` (`storage.ts:2793`); capacity on the desk; no fill dialog |
| Moisture compatibility / mixing warning | partial | partial | no | `mixingWarning` (`lot-quality.ts:246`) used in market depth (`market-depth.tsx:109`) and haul settle (`haul-settle-wizard.tsx:53`), not at fill time |
| Aerate / dry / move | partial | partial | no | `manage_storage` actions `aerate`, `dry_batch`, `move` (`storage.ts:2340-2400`); quick-action buttons `storage-desk.tsx:527-549` |
| Wet holding, heating, mycotoxin progress | yes | yes | partial | lot passport `lot-quality.ts:354-452` renders mycotoxin, wet holding, window; risk table `storage-desk.tsx:383-447`; nightly model in `drying.ts`/`storage-state.ts` |
| Bin entry safety gates | partial | partial | no | engine `performBinEntry` (`bin-entry.ts:181-220`), `resolveBinEntrySafety` (`:63-114`), `ENTER_DENIED`; UI is the generic `enter_bin` form with no checklist |
| Standby observer, harness, oxygen source | partial | partial | no | `assign_bin_observer` (`storage.ts:1048-1110`), PPE/harness from inventory; no guided checklist |
| Structure repair, storm/flood protection | partial | partial | no | `repair_structure` (`machinery-repair.ts:500`); `stormDamagePct`/`floodProtected` projected (`protocol.ts:832-833`) but not rendered |
| Alert with next step | partial | partial | no | `StorageAlertView.enablingTool` (`protocol.ts:860-865`) exists; desk prints only code and message (`storage-desk.tsx:367-375`) |
| Draw / sell at grade | partial | partial | no | `grain-sale-wizard.tsx:13-115`; `estimateSale` (`sale-estimate.ts:13`); grade in lot passport |
| Journal with shrink, spoilage, grade, cash | no | partial | no | `journal-panel.tsx` code+lines; settlement preview only in the sale wizard |
| AI replay of a storage year and its losses | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) groups calls; no storage-year view |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **Prep freshness is projected but invisible.** `prepFreshDaysRemaining` (`protocol.ts:834`) never appears; the "fresh for 180 days" badge and spoilage multiplier story cannot be read.
- **Storm and flood state are projected but invisible.** `stormDamagePct` and `floodProtected` are in the structure view and unused in `storage-desk.tsx`, so the protection shortcut has no home.
- **Alerts have no next step.** `enablingTool` is dropped when the alert is printed (`storage-desk.tsx:367-375`), even though the `OutcomeBanner` already knows how to render such a button (`outcome-banner.tsx:206-229`).
- **No fill dialog.** Grain moves through the generic `store_grain` form; the two-point mixing warning appears only later in a sale or haul context.
- **Bin entry is not a checklist.** The safety gates are real and state-derived, but the student sees a schema form with fields they may not understand, and caller-supplied oxygen/harness/observer values are silently ignored (`bin-entry.ts:103-114`).
- **No bin detail page.** There is no vertical fill gauge, layered lot list, or trend sparkline; the structure card shows only the first six structures (`storage-desk.tsx:320`).
- **No nightly lines.** Night events arrive as inbox entries, not beside the bin they affect.
- **No sale ticket journal.** Shrink, spoilage and grade change are not reconciled against the sale in one entry.

## Proposed UX

- **Storage overview.** Keep the desk, add a prep badge ("Prepped 12 days ago · fresh 168 more days · spoilage ×0.6"), a storm/flood chip with a Protect button, and a status chip Healthy / Watch / Heating / Failed per structure. Show every structure in a scrollable list, not the first six.
- **Bin detail.** Click a structure card to open a detail panel: a vertical fill gauge, lots stacked oldest at the bottom, a moisture/temperature sparkline with a text summary, the prep badge, inspection due day, and buttons Prep, Aerate, Inspect, Repair, Protect, Draw/Sell.
- **Fill dialog.** Destination picker with free bushels, the lot's moisture versus the bin's, a two-point mixing warning, and a block when too wet with "Dry first" as the next action.
- **Safety dialog.** Enter bin opens a checklist of four gates: oxygen reading (persisted probe or fresh-air default, labelled as such), crusted grain, fall harness, standby observer. Each is green or red with a plain sentence; a refusal names the failing gate and links the enabling action ("Assign a standby observer"). Oxygen is never a text field - it is a probe or a labelled default.
- **Nightly lines.** A "Tonight" strip on the bin detail with the same lines the inbox receives: shrink, wet-holding day, heating hours, mycotoxin risk. Each carries an Aerate action.
- **Sale ticket.** After drawing, one entry with bushels, shrink, spoilage, grade change and net cash, linked to the sale wizard ticket.
- **Mode and autonomy labels.** Guided Farm shows `Human` for player actions, `AI` for a cockpit replay, and `Practice, unranked` in a sandbox.

## Data and server needs

- Render the already-projected `prepFreshDaysRemaining`, `stormDamagePct`, `floodProtected` and `enablingTool` fields (`protocol.ts:819-836,860-865`); no new server work for those.
- Expose bin atmosphere and safety prerequisites in the storage desk view (oxygen source and value, harness availability, observer id) so the checklist can be honest; state lives in `ExtendedSystemsState.binEntrySafety` (`bin-entry.ts:22-32`).
- Include moisture of the destination bin's existing lots in the fill preview so the mixing warning is computed before the move; `mixingWarning` (`lot-quality.ts:246`) already expects a saleable-lot shape.
- Return structured nightly storage events (lot, day, shrink bu, wet-holding hours, temperature, mycotoxin index) rather than prose inbox lines.
- Return the sale ticket's shrink/spoilage/grade lines as structured details; `settlement-preview.ts` already parses ticket shapes.
- Keep dry-run for `store_grain`, `manage_storage` and `sell_product` (`registry.ts:218-230`) so the fill and entry previews can be real.
- Keep `redactSeeds`; storage previews must not leak hidden weather.

## Accessibility

- Keyboard: fill range sliders with arrow keys; the safety checklist is fully keyboard operable and each gate is a labelled checkbox/status.
- Temperature and moisture status use text plus icon, never colour alone.
- Units: bu, %, °C, days, $; tabular figures in every table.
- Charts have text summaries and a data table.
- Reduced motion on gauges; the fill gauge has `aria-valuetext` with used and capacity.
- Screen-reader labels on the fill gauge and trend chart.

## Player mental model and learnability

- **Prerequisites:** the student knows grain comes off the field wet or dry and must be kept somewhere before sale.
- **Likely misconception:** a bin is a passive container. Moisture, temperature and mixing keep changing the lot at night; the card must show the heating, wet-holding and mycotoxin lines, not just bushels.
- **First success:** prep a bin, fill it with a dry lot, see the prep badge and a healthy status chip, then draw and sell at the grade earned.
- **Teaching order:** capacity and moisture compatibility, prep freshness, mixing, aeration and inspection, safe entry, draw and sale.
- **Safe practice:** a prepped starter bin with one dry lot lets the first fill and draw run with no spoilage risk.

## Usability risks

- **Filling a wet lot into a dry bin** - prevention: the fill dialog shows the two-point mixing warning and the moisture gap before the load moves; recovery: choose another bin or dry first, and the lot card keeps its history.
- **Assuming a bin is safe because it is full** - prevention: the status chip reads Healthy / Watch / Heating / Failed with temperature and days held; recovery: aerate or move the grain and watch the nightly line change.
- **Entering the bin to "check" it** - prevention: the safety dialog lists oxygen, crust, harness and observer as separate red/green gates; recovery: the refusal names the failing gate and the fix (ventilate, add an observer).
- **Trusting the 25 °C heating figure as measured** - prevention: label it an estimate in the bin detail; recovery: show the model value beside the assumed value whenever they differ.

## Emotional experience and pacing

- **Before:** stewardship and a little worry ("what is in the bins?").
- **During:** calm routine on healthy bins, rising attention when a chip turns amber.
- **After:** relief when a heating event is caught in time; honesty when a lot loses grade.
- **Peak and ending:** the night alert that turns a bin around is the peak; the sale ticket with its shrink and spoilage lines is the ending.

## Juice and feedback moments

- **Prep complete** (level 2): the badge stamps "fresh for 180 days" with the spoilage multiplier; reduced motion: instant badge; sound: broom sweep, opt-in.
- **Heating alert** (level 1): the amber chip and nightly line sit together with an Aerate action; reduced motion: same; sound: none.
- **Draw and sale** (level 3): bushels count down, the grade chip settles, the check posts; reduced motion: final values with a highlight; sound: auger hum, opt-in.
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
- [ ] Storm/flood damage and protection are reachable.
- [ ] Repair clears storm damage only at full condition.
- [ ] Stored grade reaches the sale price.
- [ ] The AI cockpit can replay a storage year and show losses.

## Core dependencies (out of scope)

- Spoilage, shrink, heating and mycotoxin math live in the engine.
- Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate.
- Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly.
- Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open** (this report's own Gaps):
  - **Prep freshness is projected but invisible.** `prepFreshDaysRemaining` (`protocol.ts:834`) never appears; the "fresh for 180 days" badge and spoilage multiplier story cannot be read. - still open
  - **Storm and flood state are projected but invisible.** `stormDamagePct` and `floodProtected` are in the structure view and unused in `storage-desk.tsx`, so the protection shortcut has no home. - still open
  - **Alerts have no next step.** `enablingTool` is dropped when the alert is printed (`storage-desk.tsx:367-375`), even though the `OutcomeBanner` already knows how to render such a button (`outcome-banner.tsx:206-229`). - still open
  - **No fill dialog.** Grain moves through the generic `store_grain` form; the two-point mixing warning appears only later in a sale or haul context. - still open
  - **Bin entry is not a checklist.** The safety gates are real and state-derived, but the student sees a schema form with fields they may not understand, and caller-supplied oxygen/harness/observer values are silently ignored (`bin-entry.ts:103-114`). - still open
  - **No bin detail page.** There is no vertical fill gauge, layered lot list, or trend sparkline; the structure card shows only the first six structures (`storage-desk.tsx:320`). - still open
  - **No nightly lines.** Night events arrive as inbox entries, not beside the bin they affect. - still open
  - **No sale ticket journal.** Shrink, spoilage and grade change are not reconciled against the sale in one entry. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
