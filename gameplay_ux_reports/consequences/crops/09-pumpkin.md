# Pumpkin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/09-pumpkin.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The produce-guide card is the strongest current signal: it prints the catalog cool-holding band, states that below the floor "chills the fruit · no grain drying", lists the harvest window and outlets, and shows stored lots with elapsed holding days, temperature and a "past the holding window" flag (`src/_astro/src/components/game/crop-desk.tsx:282-385`). Storage desk adds holding-window and heating badges (`src/_astro/src/components/game/storage-desk.tsx:847-869`). What is missing is agency: no crew-sized hand-pick work order, no bounded temperature control with the 10 °C floor in its label, no bruise/chill grade gate and no buyer contract with a fallback factor. The holding clock is displayed but cannot be managed.

## What the prompt asks for

- Baseline: field id, stand stage/GDD, soil temperature, pollination contract, queued hand-pick work, holding lots and opening NAV.
- Trigger: reachable omission - late/early planting, frost exposure, skipped hand-pick, warm or chilled holding, buyer rejection - with the public action that reaches it.
- Immediate damage: persisted stand, fruit-quality, inventory, work-order or liability change.
- Delayed degradation: GDD shortfall, fruit-set loss, frost/chilling injury, rot and holding-life decay with bounds and integer settlement.
- Spread: bloom spray to hives/neighbours, rot to shared lots, rejected fruit to labour, buyers and cash.
- Persistence: failed stand, field history, pathogen pressure, over-held inventory and receivables survive the next tick/phase/year boundary.
- Observation: frost, pollination deficit, picking deadline, holding temperature and recovery before irreversible loss.
- Recovery: price replant, frost salvage, re-pick, sort, cool-hold correction and feed/compost diversion once, with residual damage kept.
- Refusal: trace produce grade to the ticket for bruised, immature, chilled and over-held lots, including contract fallback.
- Settlement: reconcile inventory removal, cash, receivables, liabilities and NAV exactly once.
- Crew size is a bounded stepper defaulted from acres left, with cost/day and days-to-finish previewed beside the frost deadline.
- Holding temperature is bounded at 10 °C and carries the safe band in its label; unavailable holding life stays unavailable, not invented.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, fruit set, frost outlook | partial | partial | no | GDD `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Pollination contract and fruit-set boost | partial | partial | no | pollination flag/effect `src/_astro/src/components/game/crop-desk.tsx:319-324`; `crop-plan.ts:286-297` |
| Hand-pick work order with crew stepper and deadline | no | partial | no | `start_work_order` fixed ops `src/_astro/src/game/action-catalog.ts:169-223`; no hand-pick verb |
| Holding store: temperature, safe band, chill floor | partial | partial | no | produce card band and chill note `crop-desk.tsx:333-343`; no temperature control |
| Holding age, exceeded window, rot risk | yes | partial | no | elapsed/exceeded lots `crop-desk.tsx:357-381`; `storage-desk.tsx:847-869` |
| Bruise / chill / immature grade gates | no | partial | no | grade flags `src/_astro/src/game/lot-quality.ts:444-448`, `:777-780`; no produce-specific gate |
| Buyer contracts and fallback factor | partial | partial | no | outlets listed `crop-desk.tsx:350-356`; `settle-specialty` `action-catalog.ts:779-784`; no fallback factor |
| Sort and cool/warm hold actions | no | no | no | no sort or temperature verb in `action-catalog.ts`; `dry-grain` is grain-only `:834-839` |
| Holding life unavailable state | partial | partial | no | holding window shown in days `crop-desk.tsx:302-306`, `:370-372`; no explicit "unavailable from engine" note |
| Plant / spray / harvest / dispose verbs | partial | yes | no | `action-catalog.ts:159`, `:235`, `:264`, `:826` |
| Sale gate with refusal reasons and release | yes | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140` |
| Work orders / crew / missed checks | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`; `hire-worker` `action-catalog.ts:674` |
| Receipt with grades split and holding change | partial | partial | no | receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043-1085` |
| Year-boundary carry-over of history/rot/debt | no | no | partial | current History `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |

## Gaps

- No hand-pick work order. `start_work_order` has fixed operations for till, stone pick, roll and weed (`action-catalog.ts:169-223`), and `harvest` is a generic field verb (`:264-272`); there is no crew-sized hand-pick with cost/day or days-to-finish preview beside a frost deadline.
- Holding temperature is read-only. The produce card prints the band and the chill floor (`crop-desk.tsx:333-343`) and each lot's temperature (`:373-375`), but no control sets it; `dry-grain` is explicitly a grain action (`action-catalog.ts:834-839`).
- Bruise, chill and immature grades are not named gates. `lot-quality.ts:444-448` marks hold/reject/sample grades generally, but no produce-specific grade reason or fallback factor appears on a disabled buyer row.
- Buyer contracts are only names (`crop-desk.tsx:311-313`, `:350-356`); `settle-specialty` carries contract and lot ids (`action-catalog.ts:779-784`) but no fallback factor is shown before commit.
- No sort or compost/diversion action is wired into the holding page; `dispose` is generic waste collection (`action-catalog.ts:826-831`).
- The holding clock is a catalog-derived day range (`crop-desk.tsx:302-306`), not an engine-confirmed countdown; the prompt's "unavailable from engine" note is not present, so a catalog range could be mistaken for a live clock.
- Raw ids print as labels (`lot.lotId` `crop-desk.tsx:368`, `storage-desk.tsx:190`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm keeps the holding store calm at level 1-2 while a temperature is chosen, then spends level 3 on the buyer's stamp; the safe band and 10 °C floor are text in both the label and accessible name. Manual exposes plant, harvest, disposal and specialty settlement in quiet schemas (`src/_astro/src/game/action-catalog.ts:159`, `:264`, `:826`, `:779`), with holding risk inline and no vine animation. The AI cockpit shows field/holding jobs, rejection codes and grade deltas as status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1 and never a festival for a sold truck. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → pumpkin field page; header shows stage, GDD to 1,100 at the 10/32 base, fruit set, frost risk and the Oct 1-20 picking window.
- **Hand-pick card (reuse `start_work_order` pattern, entity picker):** crew size as a bounded stepper defaulted from acres left and capped by available crew, with cost/day and days-to-finish previewed beside the frost deadline; the plan queue pins the deadline and shows a shortage in `WorkOrdersDesk`.
- **Holding store page (reuse `ProduceGuideCard`, `StorageDesk`):** pin temperature and safe band, with a bounded temperature control labelled "Holding temperature, degrees Celsius, safe band 10 to 15" and a 10 °C floor; days held, rot and chilling risk per lot. When the engine publishes no live holding life, show "holding life: unavailable from the engine" with the catalog range as a note, never a fake countdown.
- **Sort and divert (reuse action dialog, `dispose`):** sort a lot into grade splits with labour charged per lot and a receipt showing grades; Cool/Warm hold and Feed/Compost diversion are priced one-tap actions with the injury already done kept on the lot.
- **Buyer contract card (reuse `ContractBook`, `SaleGateBanner`):** each outlet with grade gates and fallback factor; a buyer that cannot take the lot stays listed but disabled with "processor - needs US No.1" in text, and a fallback outlet remains selectable with its price.
- **Sale gate and ticket (reuse `buyerComparison`, receipt stage):** show grade, bruises, chill injury, price and refusal reason before Confirm; the receipt shows the applied fallback price and never relabels a rejected lot into a premium.
- **Records and plan queue:** stage pollinate → hand-pick → sort → cool → sell; a missed temperature check appears as a task in `WorkOrdersDesk`. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: GDD/stage, fruit set, frost outlook, pollination contract and arrival, picking window, crew availability and cost/day, and per-lot holding temperature, safe band, days held, rot/chill risk, grade splits, buyer gates and fallback factor.
- Publish a bounded temperature input and the engine's holding-life status (live or unavailable); `crop-desk.tsx:302-306` currently derives a range from the catalog.
- Publish produce-grade reasons and fallback factors on the sale response so disabled rows and receipts can name them rather than show a code.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → pumpkin field → holding store → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Frost, chill, rot and contract status are icon + text; holding temperature always shown with its safe band.
- Numbers in GDD, °C, %, lb and dollars in tabular figures; the temperature's accessible name includes unit and safe band (`action-inputs.tsx:33-56`).
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); crew stepper and temperature control need 44 px.
- At 360 px field page, holding store and buyer card fit without horizontal overflow; `LineTable` needs a one-column fallback.
- Reduced motion: vine and fruit animations freeze; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean in hold and sale dialogs; disabled buyer rows carry gate reasons as text (`action-inputs.tsx:221-223`).

## Player mental model and learnability

- **Prerequisites:** pumpkins need pollination, hand labour and a cool-but-not-cold store; buyers have contracts.
- **Likely misconception:** "cold storage is always safer." The holding page must show the 10 °C floor and chilling penalty as clearly as warm-rot risk.
- **First success:** a full hand-pick crew clearing a field with a good grade.
- **Teaching order:** plant window → pollination → hand-pick deadline → bruise handling → holding temperature → buyer gate → fallback.
- **Safe practice:** Practice mode with a warm hold and a chilled hold side by side, and a buyer who refuses without ending the run.

## Usability risks

- **Pumpkins treated like grain** - prevention: produce language, holding temperature and bruise grades, not moisture and bins (`crop-desk.tsx:340-343` already says "no grain drying"); recovery: lot page explains produce rules.
- **Holding temperature invisible** - prevention: store page pins reading and safe band; recovery: chill/rot card names cause.
- **A rejected lot expected to sell elsewhere at the same price** - prevention: contract card shows fallback factor per outlet; recovery: ticket shows applied price.
- **A missing holding clock filled in by UI** - prevention: unavailable values stay unavailable with catalog range as note; recovery: gap recorded in open questions.
- **Trust risk: warm-hold reading read as settled safe value** - prevention: pin reading against safe band and label loss an estimate; recovery: chill/rot card names cause on the lot.
- **Disabled buyer hides its gate** - prevention: row reads "needs US No.1" while disabled; recovery: fallback outlet selectable.

## Emotional experience and pacing

- **Before:** harvest-festival warmth - this is the fun crop.
- **During:** physical urgency as the crew works against frost, then careful sorting and cooling; level 1 at decisions.
- **After:** pride at a packed truck, sober moment when a load is refused.
- **Peak and ending:** loaded truck leaving the field is the peak; buyer ticket is the ending. Remove cutesiness, keep harvest weight.

## Juice and feedback moments

- **Hand-pick sweep** (level 2): picked rows empty behind crew and lot fills; reduced motion: final count; sound: field chatter, opt-in.
- **Frost injury** (level 2): amber frost card with salvage action; reduced motion: static card; sound: low note, opt-in.
- **Buyer accepts** (level 3): contract stamp lands on ticket; reduced motion: final stamp; sound: warm chime, opt-in.

## Open questions

- Does the catalog's 7-14 day holding life have a live engine consumer, or is it only a label?
- Is the chilling threshold better taught by a penalty or a pre-pick warning?
- Should CSA shares be one buyer or many small settlements?
- Can a crew stepper be honest about days-to-finish without an engine schedule?

## Acceptance criteria

- [ ] A student can pollinate, hand-pick, sort, cool and sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Hand-pick card shows Oct 1-20 window, crew and frost deadline.
- [ ] Holding temperature and 10 °C floor visible at all times.
- [ ] Bruised/immature/chilled/over-held lots earn less at every outlet.
- [ ] Refused lot shows fallback and cannot be relabeled premium.
- [ ] Unavailable holding-life value shown unavailable, not invented.
- [ ] Crew stepper bounded with default, cost preview and frost deadline beside it.
- [ ] Temperature control bounded at 10 °C with safe band in label.
- [ ] Disabled buyer shows gate reason and fallback selectable.
- [ ] Hold and sale dialogs 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Fruit-set, frost injury and produce-grade models are engine calibration; the UI displays them.
- Contract gates, fallback factors and specialty prices are catalog/engine truth.
- A live holding life and a bounded temperature control must be published by the engine; a catalog-derived range cannot be presented as a live clock.
- Settlement, receivables and NAV are engine settlement; year-boundary carry-over depends on engine persistence, with unpublishable values staying unavailable.
