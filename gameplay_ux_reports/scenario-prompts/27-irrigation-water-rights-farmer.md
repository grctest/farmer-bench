# Irrigation and water-rights farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/27-irrigation-water-rights-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk is one of the richer desks (season capacity, sources, rights and renewals, pivot uniformity, zone factors, sensor confidence, winterisation checklist, and a three-step guided pass wizard with an estimate preview), but the pass never separates charged from delivered water, frost protection has no arm action or Night outcome, fertigation pairs have no UI, and the season is never reconciled against the right.

## What the prompt asks for

- See the water picture before committing: rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook, energy cost and upcoming obligations.
- Own and test the source: buy a right at a catalog-derived price and test the well before depending on it.
- Schedule well: irrigate bounded millimetres with machine and operator bound, stage-weighted demand, and pumping energy posted.
- Go precise: per-zone variable-rate multipliers and paired fertigation orders that activate together or roll back together.
- Protect the crop and system: arm frost protection, service the pivot, set drainage, winterise before the deadline, repair a burst.
- Settle honestly: trace water into soil water, yield, nutrient uptake, the energy ledger, right and well NAV, and the graded lot.
- Judge the year: did the irrigated year pay for rights, pumping, service, frost protection, winterisation and the stress it avoided?
- A Water desk with Rights, Schedule, Precision, Frost & Winter and Season tabs, plus a field water card, suggestion cards, journal and inbox.
- Pass preview with *two* water figures - charged to the right and delivered per zone - and any difference explained.
- A sensor-advice range with its date, never hidden moisture.
- A partial-pass receipt after a pump failure that cannot be double-counted.
- Every rejection in the journal with a plain-language code and the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water status header (rights, wells, stage, frost, energy) | partial | partial | no | `water-desk.tsx:432-455` header chips count records; `485-563` capacity card; no stage or frost in the header itself |
| Rights with cap, use, drought-adjusted flow and NAV | partial | partial | no | `water-desk.tsx:694-731` shows remaining/limit/used/acres/expiry; `water-plan.ts:180-234` sums ML fields; no drought-adjusted flow, purchase price breakdown or NAV |
| Buy a right with a price preview | partial | partial | no | `WATER_TOOL` filter (`water-desk.tsx:27-28,421-430`) lists the action; `action-catalog.ts` has no dedicated buy-right entry; preview is the generic dry run |
| Test a well | partial | partial | no | Source cards show reliability and tariff (`water-desk.tsx:565-608`); `water-plan.ts:100-172` reads source rows; no test action or condition report |
| Irrigate with machine, operator, mm and energy estimate | partial | yes | no | `irrigation-pass-wizard.tsx:114-241,275-349`; `water-plan.ts:235-286` estimates litres/hours/kWh/cost; operator binding is not in the wizard |
| Charged vs delivered water in preview and receipt | no | no | no | `irrigation-pass-wizard.tsx:294-324` shows depth, acres, volume, energy, cost only; no per-zone delivery or receipt component |
| Stage-weighted demand and stage window | partial | partial | no | `water-plan.ts:287-352`; `irrigation-pass-wizard.tsx:487-510` shows stage, window days and note; zone table `water-desk.tsx:1014-1081` has Kc, stress, soil water, stage weight |
| VRI zone multipliers | partial | partial | no | `water-plan.ts:678-755` reads per-field zone factors; `water-desk.tsx:1014-1081` displays them read-only; no per-zone editing |
| Paired fertigation orders | no | partial | no | No component anywhere; only the engine tool group exists (`set_variable_irrigation`, `manage_water_ops`) |
| Sensor advice as a range with a date | partial | partial | no | `water-plan.ts:756-818` shows confidence, last-read day and status; no advice range or freshness date in the wizard |
| Frost protection armed state and Night outcome | partial | partial | no | `water-desk.tsx:872-930` shows tonight's low, forecast and a freeze-risk badge; `observe-views.ts:2330-2352` publishes `freezeRiskTonight`; no arm action, armed state or actual outcome |
| Pivot service and drainage outlet | partial | partial | no | Pivot uniformity panel (`water-desk.tsx:830-869`); drainage assets `water-desk.tsx:366-376`; no service action or outlet state control |
| Winterise before deadline, burst repair | partial | partial | no | Checklist and repair window (`water-desk.tsx:960-1008`); burst alert with repair button (`466-482`); `water-plan.ts:353-437`; deadline comes from `observe-views.ts:2330-2352` via an untyped `infrastructure` desk (`protocol.ts:934`) |
| Season reconciliation | partial | no | no | `season-recap.tsx:100-115` has settled vs estimated money rows; no water-specific rights/pumping/service/frost/yield section |
| Suggest cards and teaching | partial | n/a | n/a | `suggestions.ts:91-93` maps heat to irrigate; no water/stage/frost suggestion; `glossary.ts` has no water-right, ET, curtailment, VRI or fertigation entry |
| Plain-language rejections in the journal | partial | partial | no | `language.ts:3-30` has no water codes; unknown codes fall back to underscored words (`language.ts:32-38`) |
| AI cockpit water view | no | no | partial | `AIScreen.tsx:98-101` log/timeline only; no water entity or rejected-call view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The pass preview is honest about being an estimate (`irrigation-pass-wizard.tsx:325`) but cannot show charged vs delivered water; `IrrigationEstimate` (`water-plan.ts:243-248`) has no per-zone delivery, and no receipt component keeps a partial pass.
- `water-desk.tsx:872-930` watches frost but offers no *Arm frost protection* verb, no armed chip and no "what actually happened at Night" line, so the prompt's most tense decision has no closed loop.
- The rights card (`water-desk.tsx:694-731`) shows a cap and remaining volume but not the drought-adjusted flow, the price breakdown or the NAV effect, which the prompt lists under "before committing water".
- `water-plan.ts:770-818` shows sensor *confidence*, not sensor *advice*; there is no range, no p10/p90, and no freshness date, so the prompt's "noisy advice, not hidden truth" rule is only half met.
- Zone factors are read-only (`water-desk.tsx:1014-1081`); there is no VRI editor and no paired fertigation flow that shows both legs rolling back.
- `protocol.ts:934` types the infrastructure desk as `unknown`, so `winterisation`, `freezeRiskTonight`, `deadlineDay`, `dueCount` and `burstCostEstimateCents` are consumed through `asRecord` casts (`water-desk.tsx:350-356`) rather than a checked contract.
- `language.ts:3-30` has no irrigation, right, frost or pump codes; `hints.ts:15-16` gives one generic irrigate hint; `suggestions.ts:91-93` is the only water-aware card.
- `glossary.ts` defines setback and holding window but no water right, millimetre, ET, curtailment, VRI or fertigation, all of which the prompt wants explained on first use.
- `AIScreen.tsx:98-101` has no water view, so rejected irrigation calls are only raw log text.

## Proposed UX

- **Water desk** with a persistent header: right remaining and cap as "22 of 90 ML left", wells with status words, stage chip, frost chip ("frost risk tonight, -2 °C" or "clear"), energy used today with $, and "winterise in 12 days". Tabs: Rights, Schedule, Precision, Frost & Winter, Season.
- **Rights:** right cards with source, acres, years, annual cap, drought-adjusted flow, remaining, and a *Buy a right* dialog whose preview is a price breakdown (source x acres x years) plus the NAV change and the new annual cap - all labelled estimate until the engine settles.
- **Schedule:** a field water card (soil water against the stage band, Kc, stage-weighted demand, last pass, next workable window) and the pass wizard extended with machine + operator pickers.
- **Pass preview:** two columns - "Charged to your right: 20 mm / 2.4 ML" and "Delivered by zone: 18 mm, 19 mm, 21 mm" - with a one-line explanation of the difference (uniformity, pump capacity) and a well-capacity check that can turn "8 h" into "14 h".
- **Pass receipt:** charged, delivered per zone, energy, cost, and a partial-pass line ("pump failed at hour 2; 9 mm applied; 11 mm returned to the right") that cannot be replayed as a second pass.
- **Precision:** a zone table with editable multipliers (bounded, with the total applied water recalculated live) and a fertigation pair card showing the irrigation leg and fertilizer leg activating together or rolling both back.
- **Frost & Winter:** tonight's low and the forecast; *Arm frost protection* with the field and the night; the armed chip locking after confirm; at Night the card reports the actual low and whether protection ran. Pivot service, drainage outlet, winterisation checklist with deadline, and a costed burst repair.
- **Season:** rights, pumping energy, service, frost protection, winterisation, yield effect and NAV, reconciled against `season-recap.tsx` settled/estimated rows.
- **Empty state:** "No water right yet. Buy a right, test the well, then schedule your first pass." with three numbered actions.

## Data and server needs

- Type `desks.infrastructure` in `protocol.ts:926-960` (or add a dedicated `water` desk) with `winterisation: { deadlineDay, dueCount, forecastMinC, freezeRiskTonight, burstCostEstimateCents, basis, settlementInput }` exactly as `observe-views.ts:2330-2352` publishes it.
- Project per-right fields the desk needs: source, acres, years, annual cap, drought-adjusted flow, used, remaining, expiry, purchase quote and NAV delta.
- Project per-field `waterBudget` typed: soil water, stage weight, Kc, well capacity, last pass, and per-zone multiplier bounds.
- Add charged ML and delivered-per-zone ML to the irrigation dry-run/settlement result so the wizard and receipt can show both.
- Project frost-protection armed state and the Night outcome as a record the desk can read; the engine owns the event.
- Publish the sensor advice range (p10/p50/p90) with its observation date instead of confidence alone.
- Add water codes to `language.ts:3-30` for cap exceeded, pump failure, partial pass, blocked frost arm and burst pipe.

## Accessibility

- Keyboard path: map -> field -> Water desk -> tab -> dialog -> confirm, with focus trapped and restored; `water-desk.tsx` currently has no tablist, only stacked cards.
- No colour-only state: right, well, frost, curtailment and service each carry an icon and a word; frost today is a red badge alone (`water-desk.tsx:889`).
- Units always: mm, ML, kWh, $, °C, with tabular figures; the estimate rows already print a unit (`irrigation-pass-wizard.tsx:294-324`).
- Charts and gauges have text summaries and table toggles; `MetricGauge` already exposes `aria-valuetext` (`game-ui.tsx:77-78`).
- Reduced motion removes gauge and field-ring animation; the final values remain.
- 8th-grade copy with first-use glossary entries for millimetre, ET, curtailment, VRI and fertigation.

## Player mental model and learnability

- **Prerequisites:** water comes from a right and a well; crops need water at particular stages; frost protection uses water; pipes burst when not winterised.
- **Likely misconception:** "Rain means unlimited water." The card must keep rainfall, soil water, right remaining and drought curtailment as four separate figures - today the capacity card and field card already separate some of them (`water-desk.tsx:485-563`, `crop-plan.ts:133-145`).
- **First success:** a scheduled pass that completes inside the right and visibly raises soil water, with the receipt explaining charged vs delivered.
- **Teaching order:** status, right, schedule, precision, frost and winter, season - matching the proposed tabs.
- **Safe practice:** practice mode; a pass can be re-planned any day and the preview appears before every confirm.

## Usability risks

- **Irrigating past the right** - prevention: remaining volume and the pass's charged ML sit side by side before the run; recovery: the refusal names the cap and offers a partial pass.
- **Sensor advice is read as measured moisture** - prevention: show a range plus a freshness date, never a single hidden truth; recovery: cross-check the field status card.
- **Charged water is mistaken for delivered water** - prevention: the preview and receipt show both figures and explain any difference; recovery: the receipt keeps both figures.
- **Trust risk - an energy figure looks settled when it is a guess** - prevention: the estimate is labelled in the preview and the settled ledger line follows; recovery: the energy history.

## Emotional experience and pacing

- **Before:** attention to the sky and the soil; the header says what the right can still do.
- **During:** focus at the valve - a satisfying constraint as the well-capacity check turns 8 hours into 14 and the player decides.
- **After:** relief when a dry field recovers; acceptance when the right is curtailed.
- **Peak and ending:** the first well-timed irrigation is the peak; a season spent within the right is the ending. Remove the feeling that water vanished with no accounting.

## Juice and feedback moments

- **Pivot starts** (level 1): the field ring shows the will-run window and rate; reduced motion: static ring; sound: none.
- **Soil water recovers** (level 2): the gauge rises to the settled value; reduced motion: final gauge; sound: soft water, opt-in.
- **Frost protection armed** (level 2): the frost chip locks with tonight's low; reduced motion: static chip; sound: one low note, opt-in.
- **Season within the right** (level 3): the right and the yield settle together; reduced motion: final numbers; sound: a warm chime, opt-in.

## Open questions

- Should water rights read as a ledger the player can audit, or as a story of drought and neighbours?
- How much engineering detail is fun before the valve becomes a spreadsheet?
- Should the charged-versus-delivered difference be a teaching moment or only a receipt line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Water status shows rights, wells, annual use, drought-adjusted flow, stage, frost outlook and energy before a pass.
- [ ] A right purchase previews price, annual cap, drought-adjusted flow and NAV.
- [ ] A pass preview shows charged millimetres and delivered millimetres per zone separately.
- [ ] A pump failure leaves a partial-pass receipt that cannot be double-counted.
- [ ] Sensor advice appears as a noisy range with its date, never as hidden moisture.
- [ ] Fertigation rolls back both legs when one cannot be booked.
- [ ] Frost protection shows the freeze forecast, the armed state and the actual Night outcome.
- [ ] Winterisation has a deadline, and a burst pipe has a costed repair.
- [ ] The season reconciles rights, pumping energy, service, frost protection, winterisation and the yield effect.

## Core dependencies (out of scope)

- ET/Kc yield factors, soil water, drought-adjusted flow and pumping energy are engine models.
- Water-right caps, well capacity and curtailment are engine authority.
- Frost-protection and burst-pipe outcomes are Night events.
- Variable-rate settlement is engine authority; the UI must show charged and delivered water separately rather than promise they reconcile.
- Water-right prices and source limits are catalog truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - The pass preview is honest about being an estimate (`irrigation-pass-wizard.tsx:325`) but cannot show charged vs delivered water; `IrrigationEstimate` (`water-plan.ts:243-248`) has no per-zone delivery, and no receipt component keeps a partial pass.
  - `water-desk.tsx:872-930` watches frost but offers no *Arm frost protection* verb, no armed chip and no "what actually happened at Night" line, so the prompt's most tense decision has no closed loop.
  - The rights card (`water-desk.tsx:694-731`) shows a cap and remaining volume but not the drought-adjusted flow, the price breakdown or the NAV effect, which the prompt lists under "before committing water".
  - `water-plan.ts:770-818` shows sensor *confidence*, not sensor *advice*; there is no range, no p10/p90, and no freshness date, so the prompt's "noisy advice, not hidden truth" rule is only half met.
  - Zone factors are read-only (`water-desk.tsx:1014-1081`); there is no VRI editor and no paired fertigation flow that shows both legs rolling back.
  - `protocol.ts:934` types the infrastructure desk as `unknown`, so `winterisation`, `freezeRiskTonight`, `deadlineDay`, `dueCount` and `burstCostEstimateCents` are consumed through `asRecord` casts (`water-desk.tsx:350-356`) rather than a checked contract.
  - `language.ts:3-30` has no irrigation, right, frost or pump codes; `hints.ts:15-16` gives one generic irrigate hint; `suggestions.ts:91-93` is the only water-aware card.
  - `glossary.ts` defines setback and holding window but no water right, millimetre, ET, curtailment, VRI or fertigation, all of which the prompt wants explained on first use.
  - `AIScreen.tsx:98-101` has no water view, so rejected irrigation calls are only raw log text.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
