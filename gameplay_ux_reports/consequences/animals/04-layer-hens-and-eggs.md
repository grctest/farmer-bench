# Layer hens and eggs - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/04-layer-hens-and-eggs.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - flocks have a generic herd page, reserve meters, a sick flag, withdrawal clocks and seven guided poultry lifecycle actions, but a flock-specific page, coop and litter card, egg basket, brooder, standstill and movement surfaces do not exist, and the published poultry batch data is never rendered.

## What the prompt asks for

- See the baseline: flock id, head, age, lay rate, shell quality, product units, feed and water reserves, litter condition, collection stamp, coop type, light program, health and vaccination state, quarantine.
- Name the trigger: skipped feed or water, stale wet litter, an overcrowded coop, a skipped egg collection, a skipped brooder or litter chore, or a diseased bird introduced under `realism_v1`.
- Feel the first effect: reserve share, litter condition, health, shell quality, uncollected egg units, disease severity and the care stamp change visibly.
- Watch it compound: litter decays nightly and debits health below 40%, lay falls, shell quality drops, uncollected eggs age, and documented grade or storage decay accrues under clear bounds.
- See spread: one sick bird reaches flock-mates through shared litter, coop air, feed and water; contaminated eggs reach the same lot and buyer; an HPAI order puts the flock under standstill and can depopulate it.
- Find records after the year boundary: health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt and light state, depopulation history.
- Act on the first warning: cause, severity, flock ids, deadline and the enabling action before the eggs or flock are lost.
- Recover at a real cost: restore feed and water, run litter and brooder chores, collect, thin, treat or vaccinate, enforce standstill, or depopulate with indemnity - charged once and bounded, residual damage kept.
- Face the buyer: dirty, broken, contaminated or withdrawn eggs and unhealthy hens are downgraded or refused at every outlet.
- Reconcile exactly once: egg dozens, spent-hen head removal, lot provenance, cash, receivables, indemnity, evasion fine and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, age, lay, shell quality, litter, light, withdrawal | partial | partial | no | `HerdPage` `animals-desk.tsx:552-756`; `herdSections` `herd-plan.ts:128-235`; `PoultryBatchView` (shell quality, photoperiod, molt) is published `observe-views.ts:3405-3443` and never rendered |
| Coop card: density, litter age, brooder temperature | no | partial | no | Housing occupancy gauge `animals-desk.tsx:999-1034`; `brooderTempC` exists on herd state `herd-state.ts:314` but is not in `HerdObservation` `observe.ts:1254-1356`; litter is not published |
| Egg basket: collected vs uncollected, grade, storage temperature | no | partial | no | `productionCard` shows one `productUnits` line `herd-plan.ts:332-341`; floor-egg ageing exists in `poultry.ts:59-65` with no UI |
| Health board: disease severity, vaccination, quarantine, HPAI standstill | partial | partial | no | `flagList` reduces disease to "sick" `entity-choices.ts:97-109`; `standstill` is in `HerdObservation` `observe.ts:1345-1348` and unread; withdrawal clocks `herd-plan.ts:281-329` |
| Movement card: control zone, certificate, evasion fine | no | partial | no | `get_livestock_movements` is a Manual tool `foundation.ts:171-177`; no guided card |
| Brooder and litter chores | no | partial | no | `husbandry-bedding` `action-catalog.ts:384-392`; no brooder or litter action in the guided catalog; brooder band is engine-side `poultry.ts` |
| Poultry lifecycle actions (register, incubate, place, light, molt, retire) | yes | partial | no | `action-catalog.ts:653-721`; results open in the generic `ActionDialog` `action-dialog.tsx:23-93` |
| Sale gate for eggs and spent hens | partial | partial | partial | `saleBlock` reads withdrawal only `herd-plan.ts:625-652`; `WITHDRAWAL_ACTIVE` text `language.ts:25`; no shell or housing multiplier view |
| Care-due card | no | no | no | `readiness.herdCare` `observe.ts:3929` is unread |
| Year-boundary carry-over | no | no | no | No frontend reads prior-year molt, light, litter or depopulation history |
| Reconcile egg and hen lots once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:3`; no flock-level reconciliation card |

## Gaps

- `poultryBatches` - batch kind, phase, eggs set, hatched, bird count, photoperiod, molt stamps and shell quality - is projected into every herd (`observe-views.ts:3405-3443`, `observe-views.ts:3521-3523`) and no component reads it.
- The opening flock is a starter flock of 60 hens (`animals.json:5-22`), yet the empty state is "No herds on the farm yet." (`animals-desk.tsx:934-935`) instead of the prompt's "The starter coop arrives with 60 hens; feed and water them first."
- Litter condition is the prompt's compounding mechanic, but it is absent from `HerdObservation` (`observe.ts:1254-1356`); wet-litter acceleration exists only inside `poultry.ts:59-65` and the tool response.
- The standstill field (`observe.ts:1345-1348`) has no banner; a student cannot tell a standstill from a freeze or a bug. The movement certificate is a Manual tool only (`foundation.ts:171-177`).
- Uncollected eggs are not modelled as a separate stock in the UI: `productionCard` shows one number (`herd-plan.ts:332-341`), so "eggs wait safely in the nest" is the only mental model the screen supports.
- Brooder temperature is on herd state (`herd-state.ts:314`) but not in the observation, and there is no guided brooder chore; the 24-35 °C band is invisible.
- Shell quality and photoperiod are published but unread (`observe-views.ts:3438-3441`), so the molt and light programme cannot be explained at the moment they matter.
- The guided catalog has lifecycle verbs (`action-catalog.ts:653-721`) but no litter, brooder, standstill or depopulation verb; depopulation lives in Manual (`animal-care.ts:1581`, `euthanize_livestock`).
- `feedback.ts:13-21` tracks only global deltas, so a lay-rate fall or a litter health debit never appears as a journal line.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the flock card -> Flock page, using the same tab shell as other herds (`animals-desk.tsx:517-548`).
- **Flock header:** hen glyph, head, age, lay rate, shell-quality chip, litter chip, photoperiod chip, withdrawal and quarantine chips.
- **Coop card (Home):** density against the coop cap, litter age and condition bar, and the brooder temperature gauge with its 24-35 °C band when chicks are present. One Change litter action and one Brooder check action, each with cost.
- **Egg basket (Products):** collected versus uncollected units, the age of the oldest uncollected egg, grade mix, and storage temperature against the safe threshold. Collect eggs is the primary action.
- **Light and molt card:** current photoperiod against the stimulatory 14 hours, the molt state, and a Force molt action with cost and light change.
- **Health board:** disease cards with severity and quarantine, vaccination coverage, the HPAI standstill banner with control zone and release path, and a Depopulate action that previews indemnity, lost flock and history kept.
- **Movement card:** control zone, certificate state, and the evasion fine if you move without one.
- **Sale gate:** shell multiplier, housing premium, refusal code and release path; the spent-hen outlet uses the same gate.
- **Primary flow:** flock page -> see the care badge and litter chip -> change litter -> collect eggs -> watch the lay gauge settle and the journal post -> confirm the health debit stopped.

## Data and server needs

- Render `poultryBatches` from the existing projection (`observe-views.ts:3405-3443`); no new engine data is needed for the batch card.
- Add `brooderTempC`, litter condition and floor-egg age/loss to `HerdObservation` (`herd-state.ts:314`, `poultry.ts:59-65`).
- Project `standstill` (`observe.ts:1345-1348`) into a typed card with control zone, days and release tool.
- Expose vaccination coverage and HPAI order state from the health programme and reportable-disease seams.
- Carry egg storage temperature and the grade multiplier factors into a products projection.
- Project `readiness.herdCare` (`observe.ts:3929`) for the care-due card and give it flock-specific wording.

## Accessibility

- Keyboard: flock list -> Flock page -> tablist (Arrow/Home/End already in `animals-desk.tsx:608-626`) -> action -> confirm; focus is trapped in the dialog (`action-dialog.tsx:64`).
- Shell quality, disease, standstill and withdrawal are icon + text; tone is never the only encoding (`animals-desk.tsx:55-61`).
- Units in kg, L, °C, dozens and dollars, tabular figures (`animals-desk.tsx:89-98`).
- Reduced motion: the lay gauge and egg count settle instantly; no flashing on a disease or depopulation event.
- Chicks arriving and depopulation must both be readable with sound off; the depopulation preview is never timed.

## Player mental model and learnability

- **Prerequisites:** hens need feed, water, clean litter and light; eggs must be collected and kept cool.
- **Likely misconception:** "eggs wait safely in the nest." The basket shows uncollected units ageing and the grade slipping, so collection reads as a daily chore, not a harvest.
- **First success:** a full morning basket of clean, premium eggs.
- **Teaching order:** feed and water -> litter -> collection -> brooder -> molt and light -> vaccination -> standstill and depopulation -> movement.
- **Safe practice:** practice mode; chores are reversible; a sale is previewed.

## Usability risks

- **Uncollected eggs are read as stored eggs** - prevention: the basket separates collected from uncollected and shows their age; recovery: collect now and grade honestly.
- **A standstill reads as a freeze** - prevention: the standstill card names the order, the control zone and the release path; recovery: movement certificate or wait.
- **Depopulation is taken for a reset** - prevention: the plan shows the indemnity, the lost flock and the history kept; recovery: confirm only after the preview.
- **Trust risk: shell and storage grades are estimates until the lot settles** - prevention: label the estimate and its factors; recovery: the egg ticket shows the final multiplier.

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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The opening flock's zero feed and water reserve is surfaced immediately, not after the first night.
- [ ] Litter decay debits health nightly and the penalty persists until the litter is changed.
- [ ] Uncollected egg units accrue and are visibly distinct from collected stock.
- [ ] A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen buyer.
- [ ] HPAI standstill and depopulation show the indemnity, the movement limits and the history kept.
- [ ] Egg storage above the safe temperature downgrades the lot at settlement.
- [ ] Chore claims cannot double-credit or double-charge.

## Core dependencies (out of scope)

- The lay curve, litter decay and shell-quality models are engine calibration; the UI displays them.
- Egg grade multipliers, housing premiums and HPAI risk are engine/catalog truth.
- Indemnity, fines and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `poultryBatches` - batch kind, phase, eggs set, hatched, bird count, photoperiod, molt stamps and shell quality - is projected into every herd (`observe-views.ts:3405-3443`, `observe-views.ts:3521-3523`) and no component reads it.
  - The opening flock is a starter flock of 60 hens (`animals.json:5-22`), yet the empty state is "No herds on the farm yet." (`animals-desk.tsx:934-935`) instead of the prompt's "The starter coop arrives with 60 hens; feed and water them first."
  - Litter condition is the prompt's compounding mechanic, but it is absent from `HerdObservation` (`observe.ts:1254-1356`); wet-litter acceleration exists only inside `poultry.ts:59-65` and the tool response.
  - The standstill field (`observe.ts:1345-1348`) has no banner; a student cannot tell a standstill from a freeze or a bug. The movement certificate is a Manual tool only (`foundation.ts:171-177`).
  - Uncollected eggs are not modelled as a separate stock in the UI: `productionCard` shows one number (`herd-plan.ts:332-341`), so "eggs wait safely in the nest" is the only mental model the screen supports.
  - Brooder temperature is on herd state (`herd-state.ts:314`) but not in the observation, and there is no guided brooder chore; the 24-35 °C band is invisible.
  - Shell quality and photoperiod are published but unread (`observe-views.ts:3438-3441`), so the molt and light programme cannot be explained at the moment they matter.
  - The guided catalog has lifecycle verbs (`action-catalog.ts:653-721`) but no litter, brooder, standstill or depopulation verb; depopulation lives in Manual (`animal-care.ts:1581`, `euthanize_livestock`).
  - `feedback.ts:13-21` tracks only global deltas, so a lay-rate fall or a litter health debit never appears as a journal line.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
