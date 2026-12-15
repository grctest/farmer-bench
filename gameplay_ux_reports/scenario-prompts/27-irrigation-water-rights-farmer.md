# Irrigation and water-rights farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/27-irrigation-water-rights-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk is a deep, honest water readout (rights, sources, capacity, drought, pivot, frost and winterisation, zone factors, sensors, energy) and the irrigation pass wizard previews an estimate and repeats a settled receipt, but the desk is a stack of cards rather than the five tabs, and variable-rate zones, paired fertigation, frost arming, sensor advice and a charged-versus-delivered split have no player surface.

## What the prompt asks for

- A Water desk with Rights, Schedule, Precision, Frost & Winter and Season tabs, plus a field water card and suggestion cards.
- An always-visible water header: rights and remaining volume, wells, stage, frost chip, energy used today and the winterisation countdown.
- A rights card with source, acres, years, annual cap, drought-adjusted flow, purchase price breakdown and NAV effect.
- Buying a right at a catalog-derived price, testing a well, and seeing its condition.
- A pass preview with millimetres, hours, machine, operator, energy estimate, well-capacity check and two water figures - charged to the right and delivered per zone - with any difference explained.
- VRI zone multipliers within engine bounds, and paired fertigation orders that both activate or roll back.
- Frost protection armed for a freeze night, pivot service, drainage outlet, winterisation before the deadline, and a costed burst-pipe repair.
- A pass receipt: charged millimetres, delivered by zone, energy and cost, partial application and remaining right, with a repeat action.
- A season reconciliation of rights, pumping, service, frost protection, winterisation, yield effect and NAV.
- A stage-weighted demand, stage windows and a sensor advice range with its freshness date, never hidden moisture.
- Warnings: right near cap, drought curtailment, pump failure, frost tonight, winterisation deadline, burst pipe.
- Full keyboard path, non-colour states, units, text summaries for charts, reduced motion, 8th-grade copy, 360 px and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water desk with five tabs | partial | n/a | n/a | One long card stack named "Water desk" `water-desk.tsx:569-593`; sections at 627, 707, 915, 1099, 1158, 1282, 1430, 1549, 1644, 1712, 1772, 1981; no tablist |
| Always-visible header (rights, wells, stage, frost chip, energy today, winterisation countdown) | partial | n/a | n/a | Header badges count records `water-desk.tsx:573-593`; capacity card `627-700`; frost card `1158-1270`; no stage window and nothing sticky |
| Rights card with source, acres, years, cap, drought-adjusted flow, price breakdown, NAV effect | partial | partial | no | Rights table `water-desk.tsx:915-1095`; renewal and expiry rows `water-plan.ts:546-644`; buy prefill `water-desk.tsx:430-445`; no price breakdown or NAV preview |
| Buy a water right | partial | partial | no | `buy_water_right` server tool `water.ts:316-330`; no guided buy step; prefill only when an action is offered `water-desk.tsx:430-445` |
| Test a well | no | partial | no | `test_well` server tool `water.ts:519-530`; no desk card or wizard step |
| Irrigate a field | yes | yes | no | Guided pass wizard `irrigation-pass-wizard.tsx:103-520`; catalog `action-catalog.ts:250-254` |
| Schedule from sensor advice (noisy range + date) | no | partial | no | Sensor confidence card `water-desk.tsx:1712-1765`; `sensorConfidence` `water-plan.ts:848-895`; `schedule_irrigation` server tool `crop-animal-expansion.ts:293-340`; no frontend action, no advice range |
| Inspect / service the pivot | partial | partial | no | Pivot panel `water-desk.tsx:1099-1155`; `manage_water_ops` covers service `water-operations.ts:89-94`; no service verb on the card |
| Set VRI zone multipliers | no | partial | no | `set_variable_irrigation` server tool `crop-animal-expansion.ts:250-290`; no frontend catalog entry; zone table is read-only `water-desk.tsx:1644-1710` |
| Paired fertigation (both or neither) | no | partial | no | `schedule_fertigation` server tool `crop-animal-expansion.ts:344-390`; no frontend catalog entry |
| Arm frost protection | partial | partial | no | Frost chip shows tonight's low `water-desk.tsx:1160-1176`; arming is one action inside `manage_water_ops` `water-operations.ts:89-94`; no dedicated control |
| Winterise before the deadline | partial | partial | no | Deadline, due count, checklist and repair window `water-desk.tsx:1158-1270`; `winterisation` and checklist `water-plan.ts:418-490,698-755`; `winterise_irrigation` `field-work.ts:492` |
| Repair a burst pipe | partial | partial | no | Burst alert with a repair button when offered `water-desk.tsx:622-640`; burst cost estimate `water-desk.tsx:1216-1220` |
| Pass preview: mm, hours, machine, operator, energy, well check, charged vs delivered | partial | partial | no | Preview lines `irrigation-pass-wizard.tsx:366-520`; estimate math `water-plan.ts:280-330`; per-zone depth table `irrigation-pass-wizard.tsx:630-690`; no hours, operator, or charged-vs-delivered split |
| Pass receipt: charged mm, delivered by zone, energy, cost, partial, remaining right, repeat | partial | partial | no | "Settled receipt" repeats volume ML, kWh, cost, events, last day, wasted mm `irrigation-pass-wizard.tsx:440-500`; no delivered-by-zone, remaining right or repeat action |
| Season view: rights, pumping, service, frost, winterisation, yield effect, NAV | partial | no | no | Energy & export card `water-desk.tsx:1282-1420`; winterisation card; no season reconciliation or yield effect |
| Drought, curtailment and drought-adjusted flow | partial | partial | no | Drought gauge `water-desk.tsx:680-700`; `droughtBand` `water-plan.ts:897-925`; curtailment on rights rows `water-desk.tsx:1600-1625`; no adjusted flow |
| Warnings: near cap, pump failure, frost, deadline, burst | partial | partial | no | Freeze risk, winter warning, burst alert, engine gate `irrigation-pass-wizard.tsx:145,278-330`; no near-cap warning |
| Empty state ("buy a right, test the well, schedule your first pass") | no | no | n/a | No such empty state in `water-desk.tsx` |
| AI water view with calls, right/well state and rejection codes | no | no | partial | Decision trace groups by domain with rejections and codes `decision-trace-panel.tsx:163-238,273-294`; no water view |
| Keyboard, non-colour, units, chart text alternatives, reduced motion, 360 px, axe | partial | partial | n/a | Native buttons and badges with words; captioned tables `water-desk.tsx:1005-1008,1651-1654`; no chart summaries; shared reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No tabs and no header. The desk is a dozen-plus stacked cards (`water-desk.tsx:627-2120`), so a player scrolls past energy and drainage to compare a right with the field. Nothing is pinned, and the stage window (published by `stageWindow`, `water-plan.ts:342-404`) is never shown in the header.
- The buy path is a prefill, not a flow. `buy_water_right` is a specialist tool (`water.ts:316-330`); the desk only fills field/source/years if the action happens to be offered (`water-desk.tsx:430-445`). There is no price breakdown, annual cap, drought-adjusted flow or NAV preview.
- Well testing has no surface at all, despite `test_well` existing (`water.ts:519-530`).
- VRI and fertigation are server-only. `set_variable_irrigation` (`crop-animal-expansion.ts:250-290`) and `schedule_fertigation` (`crop-animal-expansion.ts:344-390`) are absent from the frontend catalog, so the zone table is read-only and a fertigation pair cannot be booked. The wizard also states depth is uniform across zones and the engine may settle less where a zone cannot retain it (`irrigation-pass-wizard.tsx:686-687`).
- Charged versus delivered is never shown as a pair. The preview has one estimate volume (`irrigation-pass-wizard.tsx:388-400`) and the receipt one settled volume plus wasted millimetres (`irrigation-pass-wizard.tsx:470-500`); the prompt's two figures side by side do not exist.
- The receipt does not stay as a receipt: it is a small block inside the preview footer, not a post-commit stage, and it has no "Schedule another pass". The shared dialog does have a receipt stage (`action-dialog.tsx:86-160,420-460`), so this is a wiring gap, not a platform gap.
- Sensor advice is a confidence gauge, not advice. `sensorConfidence` (`water-plan.ts:848-895`) shows confidence and last read; the noisy millimetre range and its date from `schedule_irrigation` are not projected.
- Frost arming, pivot service and drainage outlet live inside one `manage_water_ops` specialist action (`water-operations.ts:89-94`); the desk shows the state but offers no dedicated verb.
- No near-cap warning: remaining ML exists (`water-plan.ts:180-233`) but only the pass wizard checks `leftMl > 0` (`irrigation-pass-wizard.tsx:305-315`).

## Proposed UX

- **Water desk header (sticky):** right remaining of cap, well flow today, stage window, frost chip, energy today, days to winterisation. Each is a chip with a unit, and the frost chip is a button that opens the frost panel.
- **Five tabs:** Rights, Schedule, Precision, Frost & Winter, Season. Tab badges carry counts (`rights 2 · wells 1`), and the selected tab is announced.
- **Rights tab:** one card per right - source, acres, years, annual cap, used, remaining, drought-adjusted flow, curtailment, expiry wording (already computed by `rightExpiryNotice`, `water-plan.ts:630-644`), price breakdown and NAV effect. Primary verb "Buy a right"; secondary "Test the well" on each well.
- **Schedule tab:** the field water card (soil water, stage, stage-weighted demand, last pass, next workable window) above the pass wizard. The wizard adds hours, machine, operator and a well-capacity check, and splits "Charged to your right" from "Delivered per zone" with one sentence explaining the difference.
- **Pass receipt stage:** after confirm, the dialog stays on a receipt - charged mm, delivered by zone, hours, energy, cost, partial application, remaining right - with "Schedule another pass".
- **Precision tab:** zone multiplier editor bounded 0.5-1.5 with default 1.00, a sensor advice row (range, date, source) and the paired fertigation form; the pair shows both legs and says "both or nothing".
- **Frost & Winter tab:** tonight's low, arm/disarm for tonight, pivot service, drainage outlet, winterisation checklist and deadline, and the costed burst repair.
- **Season tab:** rights, pumping energy, service, frost protection, winterisation, yield effect and NAV, each line settled or estimate.
- **Primary flow:** Water desk -> Rights (buy/test) -> Schedule (field -> mm -> machine -> preview -> confirm -> receipt) -> Precision -> Frost & Winter -> Season.
- **Empty state:** "No water right yet. Buy a right, test the well, then schedule your first pass."

## Data and server needs

- Replace the present-only `waterServiceView` (`water-plan.ts:954-1028`) with a field-level projection carrying stage, stage-weighted demand, charged versus delivered millimetres and the retention note, so the preview can show both figures without re-deriving them.
- Project the sensor advice object `schedule_irrigation` already produces (`crop-animal-expansion.ts:311-323`): advised mm, error band, observed day and probe presence.
- Add frontend catalog entries (or desk verbs) for `set_variable_irrigation`, `schedule_fertigation`, `test_well`, `manage_water_ops` sub-actions and `buy_water_right`, with bounded inputs and current state beside each choice.
- Project the right purchase quote (price, annual cap, adjusted flow, NAV delta) from `water.ts` before commit.
- Publish the winterisation deadline, due count, forecast minimum and burst estimate as one typed slice (the desk already stitches them from `infrastructure.winterisation`, `water-desk.tsx:414-425`).
- Give the pass receipt its own settled record so a partial pass cannot be counted twice, and keep both charged and delivered values.
- Keep the existing rejection explanations (`language.ts:191-213`) and add the next valid action beside each refusal.

## Accessibility

- Keyboard path: map -> field -> Water desk -> tab -> dialog -> confirm, with focus trapped and restored (`action-dialog.tsx:143`).
- Right, well, frost, curtailment and service each carry an icon and a word, not colour.
- Units always with tabular figures: mm, ML, m3, kW, kWh, $, °C.
- The water chart and energy history need text summaries and table toggles; today the tables are the only form.
- Reduced motion removes gauge and field-ring animation; final values remain (`global.css:216`).
- At 360 px tabs scroll as one row, the preview stacks charged above delivered with the explanation under both, and the millimetre stepper keeps 44 px targets.
- Axe-clean with the pass dialog open; the frost chip and right gauge expose their numbers as text.

## Player mental model and learnability

- **Prerequisites:** water comes from a right and a well; crops need water at particular stages; frost protection uses water; pipes burst when not winterised.
- **Likely misconception:** "Rain means unlimited water." The card must separate rainfall, soil water, right and supply, and show curtailment separately.
- **First success:** the first scheduled pass that completes inside the right and visibly raises soil water.
- **Teaching order:** status, right, schedule, precision, frost and winter, season.
- **Safe practice:** practice mode; a pass can be re-planned any day; the preview appears before every confirm.

## Usability risks

- **Irrigating past the right** - prevention: remaining volume before the run and a near-cap chip; recovery: the refusal names the cap and offers a partial pass.
- **Sensor advice read as measured moisture** - prevention: a range plus a freshness date, never hidden truth; recovery: cross-check the field card.
- **Charged water mistaken for delivered water** - prevention: both figures side by side in preview and receipt with any difference explained; recovery: the receipt keeps both.
- **Trust risk: an energy figure looks settled when it is a guess** - prevention: the estimate is labelled and the settled ledger line follows; recovery: the energy history.
- **A pass is disabled with an invisible reason** - prevention: the Irrigate button says "22 mm left in the right" or "pivot due for service"; recovery: it offers the partial pass or the service action.
- **A zero value hides a missing reading** - prevention: an unread sensor or well shows "no reading", never 0 mm or 0 kW; recovery: the field card offers a manual check.

## Emotional experience and pacing

- **Before:** attention to the sky and the soil.
- **During:** focus at the valve - a satisfying kind of constraint.
- **After:** relief when a dry field recovers; acceptance when the right is curtailed.
- **Peak and ending:** the first well-timed irrigation is the peak; a season spent within the right is the ending. Remove the feeling that water vanished with no accounting.

## Juice and feedback moments

- **Pivot starts** (level 1): the field ring shows the will-run window and the rate; reduced motion: static ring; sound: none.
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
- [ ] A right purchase previews the price, annual cap, drought-adjusted flow and NAV.
- [ ] A pass preview shows charged millimetres and delivered millimetres per zone separately.
- [ ] A pump failure leaves a partial-pass receipt that cannot be double-counted.
- [ ] Sensor advice appears as a noisy range with its date, never as hidden moisture.
- [ ] Fertigation rolls back both legs when one cannot be booked.
- [ ] Frost protection shows the freeze forecast, the armed state and the actual Night outcome.
- [ ] Winterisation has a deadline, and a burst pipe has a costed repair.
- [ ] The season reconciles rights, pumping energy, service, frost protection, winterisation and the yield effect.
- [ ] No raw well, right or tool id is shown on the Water desk; ids live only in the rights card disclosure.
- [ ] Millimetres, zone multipliers and winterisation dates are bounded, unit-labelled and defaulted where safe.
- [ ] The pass dialog shows remaining right and charged versus delivered figures, and ends on an in-dialog receipt with a repeat action.
- [ ] The Water desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field water card.
- [ ] A test names the behaviour: a partial pass receipt keeps both charged and delivered figures and can never be counted twice.

## Core dependencies (out of scope)

- ET/Kc yield factors, soil water, drought-adjusted flow and pumping energy are engine models.
- Water-right caps, well capacity and curtailment are engine authority.
- Frost-protection and burst-pipe outcomes are Night events.
- Variable-rate settlement is engine authority; the UI must show charged and delivered water separately rather than promise they reconcile.
- Water-right prices and source limits are catalog truth.
