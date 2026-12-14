# Swine herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/07-swine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a swine herd gets the generic herd page (feed, water, condition, withdrawal clocks, ration summary, reproduction, sale block) and the manure desk shows the MMP animal-unit panel, but the pen-density card, farrowing and creep card, processor queue and swine-specific carcass-grade gate are absent.

## What the prompt asks for

- See the baseline: herd ids, head and sow count, pen density, health, care ages, ration and switch stamps, water delivery, manure storage, quarantine and withdrawal, mortality debt.
- Name the trigger: an overcrowded pen, water or feed failure, a ration gap or abrupt switch, heat stress, a sick pen mixed with a clean one, sow neglect, or cold-wet piglets.
- Feel the first effect: health, welfare, ration, water, manure, disease and mortality debt change visibly.
- Watch it compound: density stress, feed and water debt, the nutrient gap, disease spread, manure accumulation and survival decline accrue under clear bounds.
- See it spread: neighbouring pens and herds, shared water, fence and workers, manure zones and fields, neighbours, buyers and processors.
- Find it after the year boundary: disease, quarantine, withdrawal, manure debt, mortality debt and carcass-grade history survive the rollover.
- Act on the first warning: a herd card naming cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: thin, repair water and feed, correct the ration, treat, clean, cull, dispose - charged once and bounded, with residual damage kept.
- Face the processor: sick, withdrawn, overdense or out-of-condition pigs are condemned, downgraded or refused, and capacity overflow is a coded outcome, not a silent queue.
- Reconcile inventory removal, cash, receivables, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header: ids, head, sows, density vs cap, welfare, health, withdrawal | partial | partial | no | `HerdPage` `animals-desk.tsx:552-756`; `herdSections` `herd-plan.ts:128-235`; housing gauge `animals-desk.tsx:1005-1031`; no sow count or density |
| Pen card: bunk cm/head, water delivery, cleaning due, pen condition | no | no | no | Housing projection ships only id, name, capacity and condition `sessions/observation.ts:1177-1182`; bunk/trough/creep defaults are engine-only `housing.ts:154-166` |
| Ration card: components against the phase, switch penalty, feed hazard | partial | partial | no | Ration records listed `herd-plan.ts:556-562`; guided feed action `action-catalog.ts:215-223`; no phase match or switch penalty |
| Sow and piglet card: gestation, farrowing window, creep temperature, cold-wet risk | partial | partial | no | Generic breeding/calving/lactation rows `herd-plan.ts:181-204,241-273`; `coldWetRisk` observed `observe-views.ts:3600-3625` but unread; creep engine `livestock-ration.ts:699-714` |
| Manure card: storage, MMP filing deadline, field spread, compliance fine | partial | partial | no | MMP AU/fee badges `manure-desk.tsx:269-279`; `mmpStatus` `manure-plan.ts:91-116`; no swine pen source or deadline card |
| Health board: disease cards, quarantine, treatment log, withdrawal countdown | partial | partial | no | Withdrawal clocks and sale block `herd-plan.ts:281-329,625-652`; `animals-desk.tsx:711-743`; disease reduced to a flag `entity-choices.ts:83-85` |
| Processor queue: capacity, overflow state, booked slots | no | partial | no | `processorDailyCapacity` and `PROCESSOR_CAPACITY_OVERFLOW` exist `livestock-processing.ts:52-120`; no projection or UI reads them |
| Sale gate: carcass grade, welfare floor, refusal code, release path | partial | partial | no | Withdrawal-only block `herd-plan.ts:625-652`; `swineCarcassGradeForHerd` exists `livestock-processing.ts:357-382` and is never shown |
| Guided swine actions: clean, farrow assist, creep heat, deliver | partial | yes | no | Generic feed/water/treat/breed/sell/processing `action-catalog.ts:208-300,790-796`; no clean, farrow or creep verbs |
| Warning that names cause, severity, ids, deadline and action | partial | partial | no | Alert list per herd `herd-plan.ts:572-600`; journal delta is cash/messages/alerts only `feedback.ts:13-21` |
| Year-boundary persistence visible to the player | no | no | no | No frontend reads prior-year disease, manure, mortality or grade history |
| Reconcile the load once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:249-360`; no swine load reconciliation |

## Gaps

- There is no swine page. The Animals desk is one species-agnostic workspace: the herd board, housing capacity, record search and record page (`animals-desk.tsx:848-1134`) never branch on species beyond a `PIG` glyph on the farm map (`farm-board.tsx:58-60`).
- Pen density has no surface. The engine publishes bunk centimetres per head, trough spaces and creep warmth (`housing.ts:154-166`), but the housing projection drops them (`sessions/observation.ts:1177-1182`), so the herd page can only show headroom, not adequacy.
- Farrowing is generic reproduction. `lastFarrowingYearIndex`/`lastFarrowingDay` gate the next litter (`registry-livestock-husbandry.ts:292-305`), yet the UI shows a calving-style timeline with no farrowing window, creep temperature or cold-wet risk card.
- The processor is invisible. Capacity, overflow, and swine carcass grades are implemented (`livestock-processing.ts:52-120,357-382`), but no `TurnContext` field carries them and no screen shows a booked slot or a condemn.
- The sale gate explains withdrawal but not swine grade or welfare floor. A withheld pig is blocked (`herd-plan.ts:625-652`); a thin, sick or quarantined pig is not visibly downgraded before delivery.
- Manure compliance is desk-level, not pen-level. The MMP AU badge exists (`manure-desk.tsx:269-279`), but nothing links a swine pen to a storage deadline or a fine before it posts.
- The empty state is generic ("No herds on the farm yet", `animals-desk.tsx:934-935`) instead of naming feeder pigs, a confinement barn and a pen.
- `coldWetRisk`, `newbornHead` and `heatDanger` are observed per herd (`observe-views.ts:3600-3625`) but the herd page never surfaces cold-wet risk, so the sow's main failure mode is invisible.
- Journal lines are code translations (`language.ts:3-38`) with no cause, magnitude or affected pen, and the day recap cannot show a welfare or mortality change (`feedback.ts:48-74`).

## Proposed UX

- **Entry:** Animals desk -> species rail (Cattle, Swine, Sheep, Poultry, Bees, Working animals) -> Swine. The swine card shows the `PIG` glyph, head, sows, welfare chip, water chip and a care badge. One page, not six new dialogs.
- **Herd header (always visible):** head, sows, density against the cap as a labelled gauge (e.g. "38 head · 0.8 m²/head · cap 100"), welfare band, health, withdrawal chip and mortality-debt chip. Estimates carry an `Estimate` badge; engine readings carry `Reported`.
- **Pen card:** bunk cm/head against the published adequate value, trough spaces, water delivery litres/head/day with a shortage chip, cleaning due in days, and pen condition. Two verbs only: Clean pen and Repair waterer, each with cost and expected effect.
- **Ration card:** the current components against the growth phase, the abrupt-switch penalty in dollars and health, and a `Rebalance` verb. Switching shows a before/after comparison rather than a warning after the fact.
- **Sow and piglet card:** gestation day, farrowing window with days left, litter size, creep-zone temperature against the target, cold-wet risk as icon + text, and `Warm creep` / `Dry bedding` actions. Collapsed behind "Sows" until the first sow is bought.
- **Health board:** disease cards by pen with severity, affected ids and quarantine state; a treatment log; a withdrawal countdown per product. `Quarantine` shows what it blocks and until when.
- **Manure card:** storage percent, AU against the MMP cap, filing deadline, a `Spread on field` verb, and the fine that applies if late.
- **Processor card:** daily capacity, booked head, remaining slots, the overflow code in plain language, and the estimated grade for the selected pen with the estimate label. `Deliver` previews head, grade and deductions.
- **Sale gate:** carcass grade (estimate until settled), welfare floor, refusal code with a release path, and the processor ticket as the settled ending.
- **Primary flow:** Swine page -> density chip is amber -> open Pen -> Clean pen (preview cost) -> water shortage -> Repair waterer -> welfare gauge recovers but the disease record remains -> Deliver -> ticket shows grade and deductions -> journal line names the pen and the cause.

## Data and server needs

- Publish housing facility defaults (bunk cm/head, trough spaces, creep warmed) and the herd's actual pen condition/cleaning stamp in the housing or herd projection (`housing.ts:154-166`).
- Surface `coldWetRisk`, `newbornHead`, `beddingDry`, `heatDanger`, `thi` and `welfare` in the herd card, not only in the raw observation (`observe-views.ts:3550-3625`).
- Add `processorCapacity` and `swineCarcassGrade` to `TurnContext` (or a bounded `desks.swine` slice) from `livestock-processing.ts:52-120,357-382`.
- Add the swine sale-gate codes (`PROCESSOR_CAPACITY_OVERFLOW`, grade discounts, welfare floor) to the refusal path so the UI names them instead of showing a bare disabled button.
- Link a pen's manure production to the manure structure and MMP deadline records already rendered by the manure desk (`manure-plan.ts:91-116`).
- Keep the settled values engine-owned: the UI reconciles the ticket but never recomputes grade or settlement (`theories/juice-theory.md` §4 principle 9).

## Accessibility

- Keyboard path: Animals desk -> species rail (roving tabindex) -> herd card -> tablist (Arrow/Home/End already `animals-desk.tsx:608-626`) -> action -> Review -> Do it.
- Density, welfare, water, disease, withdrawal and quarantine are icon + text, never colour alone (`animals-desk.tsx:55-61`).
- Numbers carry units - cm/head, L/head/day, kg, °C, days, dollars - in `tabular-nums`; estimates and settled values differ by a text badge, not only opacity.
- Reduced motion: the welfare gauge and litter reveal settle instantly; no flashing on a farrowing or disease event.
- Plain copy for farrow, creep, condemn, withdrawal and capacity overflow, each with a first-use glossary entry; the glossary currently has gestation and withdrawal but no farrowing, creep or condemn (`glossary.ts:158-200`).

## Player mental model and learnability

- **Prerequisites:** pigs need space, water, feed and clean pens; sows farrow and piglets need warmth; a processor takes only healthy, non-withdrawn pigs.
- **Likely misconception:** "pigs are hardy." The pen card shows welfare and disease pressure sloping down before any death, so the student sees the slope, not just the crash.
- **First success:** a pen that holds welfare for a week and delivers one clean load with a grade ticket.
- **Teaching order:** feed and water -> density -> cleaning -> ration -> sows and piglets -> disease and quarantine -> processor and grade -> manure compliance.
- **Safe practice:** Practice mode; a ration switch, a clean, and a delivery are previewed before they are committed.

## Usability risks

- **A sick pen is mixed with a clean one** - prevention: the pen selector shows health and quarantine state before any move; recovery: separate, treat and quarantine, with the affected ids kept on screen.
- **Manure compliance is discovered at the fine** - prevention: the manure card shows the deadline and the AU against the cap; recovery: spread manure and pay the fine only if late, with the fine line itemized.
- **A withdrawal block reads as a bug** - prevention: the Sell button names the product and days remaining; recovery: jump to the health board countdown (`herd-plan.ts:625-652`).
- **Trust risk: the carcass grade is an estimate until the processor settles** - prevention: label it `Estimate` and show the factors (weight, condition, health); recovery: the ticket replaces it with a `Settled` stamp and the final grade.

## Emotional experience and pacing

- **Before:** the weight of a herd that depends on routine - the bunk, the water, the sow barn.
- **During:** busy chores, then a farrowing night or a disease card that raises the stakes; the screen stays calm while the player decides.
- **After:** relief at a clean load, or the sober cost of a cull.
- **Peak and ending:** a farrowing is the peak; the processor ticket is the ending. Remove panic (no flashing, no blame), keep the stakes.

## Juice and feedback moments

- **Piglets born** (level 3): the litter appears with a count and the creep warmth settles; reduced motion: static litter; sound: soft grunts, opt-in.
- **Pen cleaned** (level 1): the pen-condition bar resets; reduced motion: static bar; sound: none.
- **Disease warning** (level 2): a calm amber card names the pen, the affected ids and the action; reduced motion: static card; sound: one low note, opt-in.
- **Load settles** (level 3): grade, kilograms and deductions land on one ticket, ending exactly on the settled values; reduced motion: final ticket; sound: a quiet paper rustle, opt-in.

## Open questions

- How much sow and farrowing depth belongs in a first herd before it becomes a second tutorial?
- Should manure compliance be a standard-ruleset pressure or a `realism_v1` one, and does the student see the fine before or only after the deadline?
- Should processor capacity be a visible queue with booked slots or only a refusal code when the pen is delivered?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Density above the cap is refused and priced in welfare, with the adequacy value visible.
- [ ] Water and ration gaps progress under clamps and show in the pen status readout.
- [ ] Disease spreads pen-to-pen through shared workers and water, and quarantine blocks the sale.
- [ ] Piglet loss is caused by cold-wet or crushing, shown before the loss, not at random.
- [ ] A withdrawn or sick pig is condemned or refused at every outlet, with a named release path.
- [ ] Manure deadlines and fines are visible before they post.
- [ ] The carcass grade is labelled an estimate until the processor ticket settles it, and it persists across relabel and retry.

## Core dependencies (out of scope)

- Growth, gestation, disease and mortality models are engine calibration; the UI displays them.
- Carcass grade, welfare floor, processor capacity and manure rules are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no swine page. The Animals desk is one species-agnostic workspace: the herd board, housing capacity, record search and record page (`animals-desk.tsx:848-1134`) never branch on species beyond a `PIG` glyph on the farm map (`farm-board.tsx:58-60`).
  - Pen density has no surface. The engine publishes bunk centimetres per head, trough spaces and creep warmth (`housing.ts:154-166`), but the housing projection drops them (`sessions/observation.ts:1177-1182`), so the herd page can only show headroom, not adequacy.
  - Farrowing is generic reproduction. `lastFarrowingYearIndex`/`lastFarrowingDay` gate the next litter (`registry-livestock-husbandry.ts:292-305`), yet the UI shows a calving-style timeline with no farrowing window, creep temperature or cold-wet risk card.
  - The processor is invisible. Capacity, overflow, and swine carcass grades are implemented (`livestock-processing.ts:52-120,357-382`), but no `TurnContext` field carries them and no screen shows a booked slot or a condemn.
  - The sale gate explains withdrawal but not swine grade or welfare floor. A withheld pig is blocked (`herd-plan.ts:625-652`); a thin, sick or quarantined pig is not visibly downgraded before delivery.
  - Manure compliance is desk-level, not pen-level. The MMP AU badge exists (`manure-desk.tsx:269-279`), but nothing links a swine pen to a storage deadline or a fine before it posts.
  - The empty state is generic ("No herds on the farm yet", `animals-desk.tsx:934-935`) instead of naming feeder pigs, a confinement barn and a pen.
  - `coldWetRisk`, `newbornHead` and `heatDanger` are observed per herd (`observe-views.ts:3600-3625`) but the herd page never surfaces cold-wet risk, so the sow's main failure mode is invisible.
  - Journal lines are code translations (`language.ts:3-38`) with no cause, magnitude or affected pen, and the day recap cannot show a welfare or mortality change (`feedback.ts:48-74`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
