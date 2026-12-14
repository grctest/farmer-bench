# Beef cow-calf - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/01-beef-cow-calf.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk Herd page already renders a condition gauge, feed and water reserve meters, reproduction and lifecycle rows, withdrawal clocks, a sale block and herd alerts, but the care-due card, calving assistant, disease spread, disposal economics, buyer refusal codes and any trend history are missing.

## What the prompt asks for

- See the baseline for a cow-calf pair: head, value, health, condition, weight, stage, feed and water reserves, bedding age, pasture rest, programme coverage, withdrawal and quarantine.
- Name the trigger: skipped feed or water, overgrazing, stale bedding or shelter, skipped vet or pregnancy check, a late calving assist, a new animal mixed in.
- Feel the first effect visibly: reserve share, hunger or thirst tier, condition, health, care stamp, dystocia or disease severity.
- Watch damage compound: condition drift, weight loss, mastitis, lameness, parasites, missed colostrum, gestation loss and disposal charges under clear bounds.
- See spread: from one sick cow to her calf, pen-mates, the shared water or mineral point, bedding, the crew and the neighbouring herd.
- Find records after the year boundary: health, condition, withdrawal, quarantine, disease severity, disposal clock, calving records and cull history.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: feed, water, rest, bedding, vet, assisted calving, colostrum, treatment with withdrawal, disposal - charged once and bounded, with residual damage kept.
- Face the buyer: a sick, thin or withdrawn cow is refused or discounted at every outlet with no relabel, donation or auction bypass.
- Reconcile exactly once: head removed, lot provenance, cash, receivables, vet liability, disposal fine and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd baseline (head, species, health, reserves, stage) | partial | partial | no | `animals-desk.tsx:517-548` herd tabs; `herdSections` `herd-plan.ts:128-235`; `HerdChoice` `entity-choices.ts:83-95` drops condition, welfare and standstill |
| Condition, weight and trend | partial | partial | no | `herdConditionBand` `herd-plan.ts:486-522` reads health or welfare; `nutrition.conditionScore` is only a detail sentence; `productionCard` `herd-plan.ts:332-341` |
| Feed and water days remaining | yes | partial | no | `herdReserveMeters` `herd-plan.ts:371-420`; `ReserveMeters` labels Estimate vs Reported `animals-desk.tsx:315-353` |
| Care-due card with cause, deadline, enabling action | no | no | no | `HerdCareObservation` `observe.ts:1629-1648` is published in `readiness.herdCare` (`observe.ts:3929`) and no component reads it |
| Bedding age, shelter, pasture rest | no | partial | no | `beddingDry`/`beddingStale` `observe-views.ts:3595-3628`; `husbandry-bedding` `action-catalog.ts:384-392`; `manage_pasture` `action-catalog.ts:200-206` |
| Calving card: dystocia risk, assist, colostrum | partial | no | no | `reproTimeline` `herd-plan.ts:241-273` shows the due day only; `dystociaAtCalving` `livestock-husbandry.ts:634`; `give_colostrum` exists only as a tool `foundation.ts:181-185` |
| Disease severity, quarantine, spread | partial | partial | no | `flagList` collapses disease to "sick" `entity-choices.ts:97-109`; severity and quarantine live in `HerdCareObservation.disease` `observe.ts:1634-1638`; `herdAlerts` `herd-plan.ts:573-600` |
| Treatment, withdrawal, sale gate | partial | partial | partial | `withdrawalClocks` `herd-plan.ts:281-329`; `SaleBlockBanner` `animals-desk.tsx:299-313`; `saleBlock` reads withdrawal only `herd-plan.ts:625-652`; engine codes `livestock-sale-gate.ts:72-93` |
| Disposal and cull economics | no | partial | no | `disposal` and `culls` slices `observe.ts:2003-2012` appear only as `EngineSlice` dumps in the Market desk `market-desk.tsx:725-726` |
| Year-boundary carry-over | no | no | no | The History tab shows linked records for the current session `animals-desk.tsx:745-751`; nothing reads prior-year herd history |
| Reconcile a sale once | partial | partial | no | The result settles into the shared settlement ticket `action-dialog.tsx:3`; no herd-specific reconciliation card |

## Gaps

- `readiness.herdCare` is published with exactly the prompt's care-due vocabulary - due chores, neglect, disease severity, bedding age, housing headroom and enabling tool - and nothing in the dashboard reads it (`observe.ts:1629-1648`, `observe.ts:3929`).
- `herdDetailView` keeps breeding, calving due, withdrawal and welfare but drops water reserve, lactation day, mineral band, standstill and predation risk (`observe-views.ts:3449-3474` against `observe.ts:1254-1356`).
- `withdrawalClocks` walks the herd object for any key matching `withdraw` instead of reading the typed sale-gate codes, so a quarantine, standstill or clinical-sickness refusal has no banner (`herd-plan.ts:281-329`, `herd-plan.ts:625-652`).
- The condition gauge is a single current reading: `MetricGauge` renders one `progress` element with no history, so "see the slope, not the cliff" cannot be taught (`game-ui.tsx:45-84`).
- Calving is passive. `reproTimeline` lists the due day, but the Guided Farm catalog has no assist-calving or colostrum action (`action-catalog.ts:207-409`); `dystociaAtCalving` and `colostrumStatus` have no player verb (`livestock-husbandry.ts:634`, `livestock-nutrition.ts:351`).
- Cull quotes come from generic sale records (`cullQuote` `herd-plan.ts:565-570`), while the engine's cull candidacy and deadstock deadlines sit in the Market desk's flattened `EngineSlice` dump (`market-desk.tsx:725-726`, `market-depth.tsx:614-638`).
- The Animals desk empty state is "No herds on the farm yet." with no cow-calf purchase path or pasture and hay-barn prerequisite (`animals-desk.tsx:934-935`), against the catalog's "pasture + hay barn" housing (`animals.json:42-58`).
- The journal only knows global deltas - cash, inbox, alerts, deadlines, day, phase - so a condition recovery or a disease spread is invisible unless it changed one of those (`feedback.ts:13-21`, `feedback.ts:76-114`).

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the cow-calf card -> Herd page. The card carries the species glyph from `farm-board.tsx:49-85`, head, a condition chip, a reserve chip in days and one care badge; no more than four hints, as today.
- **Herd page header:** species glyph, head, condition band, health, average weight, stage chip, feed and water days, bedding age, withdrawal and quarantine chips. Each chip is icon + text + tone.
- **Care-due card, first in the Home tab:** one row per due chore with how late it is, the plain consequence ("condition will fall tonight") and the enabling Guided button. Source it from `readiness.herdCare`; never recompute it in the client.
- **Season strip:** Calving window -> Colostrum window -> Weaning. The current stage is filled, the next shows days left, and a missed window stays visible in a muted "missed" state instead of disappearing.
- **Calving card (Breeding tab):** due date, dystocia risk band, an Assist action with hours left, and a newborn row with colostrum reserve and a Give colostrum button. A clean calving shows the calf card at juice level 3; a lost calf is a sober, quiet notice.
- **Condition trend:** a 14-day sparkline under the gauge, with an estimate band drawn as a band, not a line. The settled engine value is the last point and is labelled.
- **Health board:** disease cards with severity and quarantine, the treatment log, withdrawal countdown, and a spread panel that names exposed cohorts, pens, water points and neighbouring herds with the path.
- **Sale gate (Sell tab):** the engine refusal code in plain words, the release action, the quote with grade and discounts, and a "estimate until settlement" label. A blocked sale keeps the herd selected.
- **Disposal card:** uncollected carcasses, tonight's charge and the next compounding step, with disposal methods and costs.

## Data and server needs

- Project `readiness.herdCare` into `TurnContext` (or into the `herds` rows) so the care-due card is fed by engine truth, not a client heuristic.
- Publish a bounded `conditionHistory` series per herd for the trend sparkline; today only the current value exists.
- Add colostrum status (window open, reserve, newborns, fed and missed) and a dystocia risk band to the herd observation; both are already computed in the engine.
- Surface sale-gate codes, the enabling tool and the refusal cause (`livestock-sale-gate.ts:72-93`) on the herd or in a `saleGate` projection, not only in the tool response.
- Move `culls` and `disposal` from `SalesObservation` into an animals-desk slice, or render them in the Animals desk as well as the Market desk.
- Keep the mode and autonomy label on every herd surface; `GameScreen.tsx:756-757` already renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: herd board -> Herd page -> tablist (Arrow keys and Home/End already implemented in `animals-desk.tsx:608-626`) -> action -> confirm; the dialog traps focus (`action-dialog.tsx:64`).
- Condition, disease, withdrawal and quarantine stay icon + text; tone is never the only encoding (`animals-desk.tsx:55-61`).
- Numbers carry units in kg, L, days and dollars and use `tabular-nums` (`animals-desk.tsx:89-98`); the reserve meter exposes `aria-valuetext` through `MetricGauge` (`game-ui.tsx:76-81`).
- Reduced motion: the condition sparkline and calving card settle instantly; no flashing on a disease or loss event.
- The calving card and the disposal card must be readable and operable with sound off and at 200% text zoom.

## Player mental model and learnability

- **Prerequisites:** animals need food, water, shelter and care at calving; sick animals spread disease; a sale has gates.
- **Likely misconception:** "the herd is fine until it is dead." Show condition and reserves declining before mortality, or the player only ever sees the cliff.
- **First success:** getting the pair through one calving and one clean week.
- **Teaching order:** feed and water -> bedding -> calving and colostrum -> disease -> treatment and withdrawal -> spread -> sale refusal -> disposal -> year boundary.
- **Safe practice:** practice mode; care actions are reversible; a sale is previewed before confirm.

## Usability risks

- **A withdrawn cow is sold by accident** - prevention: the Sell button is disabled with the product, the days left and the release date; recovery: the refusal stays in the journal and links to the Health tab.
- **Spread is invisible until the herd is sick** - prevention: the spread panel names the path and the exposed ids on the first case; recovery: quarantine and treat from the same card.
- **A recovered cow is assumed fully restored** - prevention: residual damage stays on the record and the value reflects it; recovery: the History tab shows the whole chain.
- **Disposal fees surprise the player** - prevention: the carcass card shows tonight's charge and the next step; recovery: disposal options with costs.

## Emotional experience and pacing

- **Before:** responsibility with a little dread - the pair depends on you through the winter.
- **During:** tension during a calving or a disease, quiet satisfaction in routine care.
- **After:** relief after a clean calving, or sober acceptance when a cull is the honest choice.
- **Peak and ending:** the calving outcome is the peak; the year-boundary record is the ending. Remove shame, keep weight: the UI teaches, it never scolds.

## Juice and feedback moments

- **Clean calving** (level 3): the calf card appears with its first stats and the colostrum countdown starts; reduced motion: static calf card; sound: one soft low call, opt-in.
- **Condition recovers** (level 2): the gauge rises to the settled value after care; reduced motion: final gauge; sound: none.
- **Disease spread warning** (level 2): a calm amber card with the path and the action; reduced motion: static card; sound: one low note, opt-in.
- **Cull sale settles** (level 3): quote, deductions and net land on one ticket - weighty, not cheerful; reduced motion: final ticket; sound: quiet, nothing celebratory.

## Open questions

- How much of the disease chain should be visible versus discovered through a vet call?
- Should the player ever see individual animals, or only the herd aggregate?
- How forgiving should the year boundary be - full carry-over of disease and debt, or a bounded reset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The herd card shows condition and reserves declining before mortality.
- [ ] A warning names the cause, severity, affected ids, deadline and enabling action before irreversible loss.
- [ ] Recovery is reachable, charged once and leaves residual damage visible.
- [ ] Every outlet consumes the same withdrawal, quarantine and condition gate.
- [ ] Disposal charges are visible and do not silently compound unseen.
- [ ] Damage and records survive the year boundary.

## Core dependencies (out of scope)

- The disease, growth, dystocia and colostrum models are engine calibration; the UI displays them.
- Carcass grading, cull prices and buyer gates are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `readiness.herdCare` is published with exactly the prompt's care-due vocabulary - due chores, neglect, disease severity, bedding age, housing headroom and enabling tool - and nothing in the dashboard reads it (`observe.ts:1629-1648`, `observe.ts:3929`).
  - `herdDetailView` keeps breeding, calving due, withdrawal and welfare but drops water reserve, lactation day, mineral band, standstill and predation risk (`observe-views.ts:3449-3474` against `observe.ts:1254-1356`).
  - `withdrawalClocks` walks the herd object for any key matching `withdraw` instead of reading the typed sale-gate codes, so a quarantine, standstill or clinical-sickness refusal has no banner (`herd-plan.ts:281-329`, `herd-plan.ts:625-652`).
  - The condition gauge is a single current reading: `MetricGauge` renders one `progress` element with no history, so "see the slope, not the cliff" cannot be taught (`game-ui.tsx:45-84`).
  - Calving is passive. `reproTimeline` lists the due day, but the Guided Farm catalog has no assist-calving or colostrum action (`action-catalog.ts:207-409`); `dystociaAtCalving` and `colostrumStatus` have no player verb (`livestock-husbandry.ts:634`, `livestock-nutrition.ts:351`).
  - Cull quotes come from generic sale records (`cullQuote` `herd-plan.ts:565-570`), while the engine's cull candidacy and deadstock deadlines sit in the Market desk's flattened `EngineSlice` dump (`market-desk.tsx:725-726`, `market-depth.tsx:614-638`).
  - The Animals desk empty state is "No herds on the farm yet." with no cow-calf purchase path or pasture and hay-barn prerequisite (`animals-desk.tsx:934-935`), against the catalog's "pasture + hay barn" housing (`animals.json:42-58`).
  - The journal only knows global deltas - cash, inbox, alerts, deadlines, day, phase - so a condition recovery or a disease spread is invisible unless it changed one of those (`feedback.ts:13-21`, `feedback.ts:76-114`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: `herdDetailView` now keeps standstill, mineral, ration, nutrition, eggLay, flock and milk (`observe.ts:1646-1684`, `observe-views.ts:4054-4084`), the care-due card reads `readiness.herdCare` (`animals-desk.tsx:2132,2999`) and species tabs come from `speciesModule` (`herd-plan.ts:1028-1045`); cull quotes, calving verbs and condition-gauge history were not found changed.
