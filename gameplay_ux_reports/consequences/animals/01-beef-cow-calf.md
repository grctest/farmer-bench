# Beef cow-calf - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/01-beef-cow-calf.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk renders a beef herd page with a condition gauge, feed and water reserve meters, a reproduction timeline, withdrawal clocks and an ordered sale gate, but the calving assistant, spread panel, disposal economics, buyer refusal reasons and any condition trend are missing.

## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/01-beef-cow-calf.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 201 s · seed 1, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| Guided Farm reads as plain language | UNEXPECTED FAIL | welcome dialog never appeared after Start farming; every later test started its farm, so this is a startup flake |
| Expensive action previews before confirm | verified | criterion passed end to end |
| Turn result visible in the journal | verified | criterion passed end to end |
| Herd card shows condition and reserves declining | gap holds | `region /condition trend/i` never renders; the gauges and reserve meters before it do |
| Warning names cause, severity, ids, deadline, action | gap holds | `text /condition will fall tonight/i` not found; cause and days-left text pass |
| Recovery charged once, residual damage visible | gap holds | `text /residual damage/i` not found; withdrawal clocks and mineral safety render |
| Every outlet consumes the same gate | gap holds | `region 'Sale outlets'` not found; the one sale-gate banner lists its rows |
| Disposal charges visible, no silent compounding | gap holds | `region 'Disposal card'` not found on the herd page |
| Damage and records survive the year boundary | gap holds | `region 'Year boundary'` not found; History lists current-session records only |
| Care dialogs end in a receipt; Do another | gap holds | `button 'Do another'` not found in the feed dialog receipt |
| Quantities bounded, unit-labelled, defaulted | UNEXPECTED FAIL | 6-head `buy_livestock` returned TOOL_FAILED: `INVARIANT_VIOLATION - farm state embeds 6 catalog object reference(s)` |
| Fields are pickers, no raw id typed | gap holds | `noEngineIds` found the raw tool name `get_elevator_slots` on the herd surface |
| 360 px: no overflow, 44 px targets | gap holds | 74 visible buttons measure 26-28 px tall |
| Axe clean with vet and calving dialogs | gap holds | 3 blocking violations incl. color-contrast; there is no vet or calving dialog |

- **New truth** - the raw-id probe surfaces a tool name the Gaps section does not list (`get_elevator_slots`), so the leak is broader than `manage_livestock` and `H-001`.
- **New truth** - sub-44 px targets are not confined to `size="sm"` (28 px): 74 visible buttons measure 26-28 px.
- **New truth** - a 6-head beef purchase is refused by the state invariant before price, cap or minimum can be checked, so the engine-authority half of that criterion is unverified this session.


## What the prompt asks for

- See the baseline: head, value, health, condition, weight, stage, feed and water reserves, bedding age, pasture rest, programme coverage, withdrawal and quarantine.
- Name the trigger: skipped feed or water, overgrazing, stale bedding or shelter, a skipped vet or pregnancy check, a late calving assist, a new animal mixed in.
- Feel the first effect visibly: reserve share, hunger or thirst tier, condition, health, care stamp, dystocia or disease severity.
- Watch damage compound: condition drift, weight loss, mastitis, lameness, parasites, missed colostrum, gestation loss and disposal charges under clear bounds.
- See spread from one sick cow to her calf, pen-mates, the shared water or mineral point, bedding, the crew and the neighbouring herd.
- Find records after the year boundary: health, condition, withdrawal, quarantine, disease severity, disposal clock, calving records and cull history.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: feed, water, rest, bedding, vet, assisted calving, colostrum, treatment with withdrawal, disposal - charged once and bounded, with residual damage kept.
- Face the buyer: a sick, thin or withdrawn cow is refused or discounted at every outlet with no relabel, donation or auction bypass.
- Reconcile exactly once: head removed, lot provenance, cash, receivables, vet liability, disposal fine and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd baseline (head, health, condition, weight, stage) | partial | partial | no | `SpeciesHeader` `animals-desk.tsx:678-702`; `herdSections` `herd-plan.ts:227-334`; `herdDetailView` `observe-views.ts:4068-4115` keeps breeding, calving, withdrawal, welfare but not water, lactation day, mineral or predation |
| Feed and water reserve days | yes | partial | no | `herdReserveMeters` `herd-plan.ts:497-546`; `ReserveMeters` labels Estimate vs Reported `animals-desk.tsx:424-462`; engine days in `nutrition` `observe.ts:1490-1495` |
| Bedding age, shelter, pasture rest | partial | partial | no | Bedding chip `animals-desk.tsx:2155-2159`; `beddingAgeDays` `livestock-husbandry.ts:794`; Rotation board `animals-desk.tsx:2241-2387`; Grazing panel `animals-desk.tsx:1655-1711` |
| Care-due card with cause, lateness, enabling action | partial | no | no | `CareDueCard` `animals-desk.tsx:2135-2177` on the herd board only; engine rows `HerdCareObservation` `observe.ts:1945-1969`; due days `herdCareWithDueDay` `observe.ts:3808-3830` |
| Calving card: dystocia risk, assist window, colostrum | partial | partial | no | `ReproTimeline` `animals-desk.tsx:594-626` shows the due day only; `assist-birth` and `colostrum` verbs exist `action-catalog.ts:456-475`; `dystociaAtCalving` `livestock-husbandry.ts:634-687`; `colostrumStatus` `livestock-nutrition.ts:388-420` |
| Disease severity, quarantine and spread | partial | partial | no | Disease chip `animals-desk.tsx:2149-2154`; alerts `herdAlerts` `herd-plan.ts:701-728`; spread model `withinHerdContactFactor` `livestock-disease.ts:48-70`, `neighbourIntroductionMultiplier` `livestock-disease.ts:413` |
| Treatment, withdrawal and sale gate | partial | partial | partial | Clocks `herd-plan.ts:407-455`; ordered gate `herd-plan.ts:853-916`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; engine codes `livestock-sale-gate.ts:73-90` |
| Buyer refusal and release path | partial | partial | no | Gate remedy renders a raw `manage_livestock action:standstill_status` string when no matching action is loaded `sale-gate-banner.tsx:76-87` |
| Disposal and cull economics | no | partial | no | `disposalClock` `livestock-husbandry.ts:1460-1530`; `disposalCompoundingPreview` `livestock-husbandry.ts:1601-1643`; rendered only as `EngineSlice` dumps `market-desk.tsx:1046-1054` |
| Condition or health trend | no | no | no | `MetricGauge` draws one value and one progress bar `game-ui.tsx:136-183` |
| Year-boundary carry-over | no | no | no | History tab lists linked records for the current session only `animals-desk.tsx:2022-2028` |
| Receipt and one-time reconciliation | partial | partial | no | Three-stage dialog with preview and receipt `action-dialog.tsx:86`, `action-dialog.tsx:427-443`; settlement ticket in `SettlementTicket` |

## Gaps

- The care-due card prints the engine's enabling tool as a monospace token (`manage_livestock action:feed`) instead of a player verb with a button (`animals-desk.tsx:2165-2169`); the same raw-string fallback appears in the sale gate (`sale-gate-banner.tsx:76-87`).
- The care-due card sits only on the herd board; opening the herd page drops it, so the one warning that names neglect disappears exactly when the player goes to act on it (`animals-desk.tsx:2996-3001` against `animals-desk.tsx:1938-1951`).
- Calving is passive. The Breeding tab shows only the due day (`animals-desk.tsx:1980-1987`), while the dystocia draw (`livestock-husbandry.ts:634-687`) and the colostrum window (`livestock-nutrition.ts:388-420`) have no card, no risk band and no countdown.
- `calves` and `litres` are declared extra inputs for the colostrum verb (`action-catalog.ts:464`) but are absent from the `manage_livestock` field schema, so they render without bounds, units or defaults (`action-fields.ts:810-823`).
- Spread is invisible: contact and neighbour multipliers are engine-side (`livestock-disease.ts:48-70`, `livestock-disease.ts:413`) and the Health tab shows only flat alert text (`animals-desk.tsx:1723-1743`).
- The disposal clock and its compounding charge are published (`livestock-husbandry.ts:1601-1643`) but only appear as a raw engine slice in the Market desk (`market-desk.tsx:1046-1054`); nothing in the Animals desk shows an uncollected carcass or tonight's charge.
- The condition gauge is a single current reading with no history, so the prompt's "see the slope, not the cliff" cannot be taught (`game-ui.tsx:136-183`).
- The Sell tab offers the gate, minerals and a cull quote but no Sell verb; sale actions are capped to three chips on the herd board (`animals-desk.tsx:2008-2021`, `animals-desk.tsx:2082-2088`).
- The journal knows only global deltas - cash, inbox, alerts, deadlines, day, phase - so a condition recovery or a disease spread is invisible unless it changed one of those (`feedback.ts:13-21`, `feedback.ts:76-114`).

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the cow-calf card -> Herd page. The card keeps four hints at most (`animals-desk.tsx:2054`) and adds one care badge in plain words ("Water frozen"), never a tool id.
- **Herd page header:** species glyph, head, condition band, health, average weight, stage chip, feed and water days, bedding age, withdrawal and quarantine chips - each as icon + text + tone.
- **Care ribbon, first on Home:** one row per due chore with how late it is, the plain consequence ("condition will fall tonight") and a real button for the enabling verb. Source it from `readiness.herdCare`; never recompute it client-side.
- **Season strip:** Calving window -> Colostrum window -> Weaning. The current stage is filled, the next shows days left, and a missed window stays visible in a muted "missed" state instead of disappearing.
- **Calving card (Breeding tab):** due date, dystocia risk band, an Assist action with the hours left in the window, and a newborn row with colostrum reserve and a Give colostrum button. A clean calving shows the calf card at level 3; a lost calf is a sober, quiet notice.
- **Condition trend:** a 14-day sparkline under the gauge, with an estimate band drawn as a band and the last point labelled as the settled engine value.
- **Health board:** disease cards with severity and quarantine, the treatment log, the withdrawal countdown, and a spread panel that names exposed cohorts, pens, water points and neighbouring herds with the path.
- **Disposal card:** uncollected carcasses, tonight's charge, the next compounding step and the disposal options with their cost.
- **Sale gate (Sell tab):** the engine refusal in plain words, the release action as a button, the quote with grade and discounts, and an "estimate until settlement" label. A blocked sale keeps the herd selected.
- **Receipt:** every care action ends on a receipt with what was given, the cost posted, the reserve or condition after and any withdrawal started; "Do another" keeps the herd selected.

## Data and server needs

- Project `readiness.herdCare` into `TurnContext` (or the `herds` rows) so the care ribbon is engine truth; the rows already exist at `observe.ts:3357-3360` and `observe.ts:4647-4655`.
- Publish a bounded `conditionHistory` series per herd; today only the current value exists in `HerdObservation` (`observe.ts:1418-1460`).
- Add a dystocia risk band and the colostrum status (window open, reserve, newborns, fed, missed) to the herd observation; both are computed by `livestock-husbandry.ts:634` and `livestock-nutrition.ts:388`.
- Surface sale-gate codes, the enabling tool and the refusal cause (`livestock-sale-gate.ts:73-90`) on the herd, not only in a tool response.
- Expose the disposal projection (`staleDisposalClock`, `disposalCompoundingPreview`) on the herd or animals desk slice instead of the Market engine dump.
- Keep the mode and autonomy label on every herd surface; `farm-summary.tsx:305` already renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: herd board -> Herd page -> tablist (Arrow/Home/End already handled, `animals-desk.tsx:1853-1871`) -> action -> confirm; the action dialog traps focus and Escape backs out (`action-dialog.tsx:217-224`).
- Condition, disease, withdrawal and quarantine stay icon + text; tone is never the only encoding (`animals-desk.tsx:180-186`).
- Numbers carry units (kg, L, days, dollars) and use `tabular-nums` (`animals-desk.tsx:214-223`); the reserve gauge exposes its value as text (`game-ui.tsx:171-183`).
- Action buttons use `size="sm"`, which is 28 px tall (`button.tsx:25`) - below the 44 px touch target the prompt requires on the herd page.
- Reduced motion: the condition sparkline and the calving card settle instantly; no flashing on a disease or loss event.
- The calving and disposal cards must stay readable and operable at 200% text zoom with sound off.

## Player mental model and learnability

- **Prerequisites:** animals need food, water, shelter and care at calving; sick animals spread disease; a sale has gates.
- **Likely misconception:** "the herd is fine until it is dead." The condition gauge and reserve meters must show the slope before mortality, or the player only ever sees the cliff.
- **First success:** getting the pair through one calving and one clean week.
- **Teaching order:** feed and water -> bedding -> calving and colostrum -> disease -> treatment and withdrawal -> spread -> sale refusal -> disposal -> year boundary.
- **Safe practice:** practice mode; care actions are reversible; a sale is previewed before confirm.

## Usability risks

- **A withdrawn cow is sold by accident** - prevention: the Sell action is disabled with the product, the days left and the release date; recovery: the refusal stays in the journal and links to the Health tab.
- **Spread is invisible until the herd is sick** - prevention: the spread panel names the path and the exposed ids on the first case; recovery: quarantine and treat from the same card.
- **A recovered cow is assumed fully restored** - prevention: residual damage stays on the record and the value reflects it; recovery: the History tab shows the whole chain.
- **Disposal fees surprise the player** - prevention: the carcass card shows tonight's charge and the next step; recovery: disposal options with costs.
- **A missing reserve reading is read as an empty trough** - prevention: "not published" renders distinctly from 0 with the last reading; recovery: the meter links to the last known reading and the feed action stays available.
- **The calving card traps focus behind the confirm** - prevention: Escape returns to the herd page and focus goes back to the card that opened it; recovery: the calving event stays in the journal and the card reopens.

## Emotional experience and pacing

- **Before:** responsibility with a little dread - the pair depends on you through the winter.
- **During:** tension during a calving or a disease; quiet satisfaction in routine care.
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
- [ ] Feed, water, vet and treatment dialogs end in a receipt with the posted cost, the state after and any withdrawal started; "Do another" keeps the herd selected.
- [ ] Every quantity is bounded and unit-labelled (kg feed, L water, 0-24 h assist window) and defaults to the reserve gap or the day's need.
- [ ] Herd, animal and buyer fields are pickers with readable labels; no raw id is typed on any care or sale surface.
- [ ] The herd page at 360 px has no horizontal overflow and every action target is at least 44 px.
- [ ] Axe reports no serious/critical violations on the herd page with the vet and calving dialogs open.

## Core dependencies (out of scope)

- The disease, growth, dystocia and colostrum models are engine calibration; the UI displays them.
- Carcass grading, cull prices and buyer gates are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
