# Irrigation and water-rights farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with unusually strong decision-surface honesty. The Water & Energy desk renders water-right rows with expiry/renewal notes, a today's-well-capacity strip, frost watch and winterisation with due counts, and an irrigation table with per-field actions (`src/_astro/src/components/game/water-desk.tsx:917-1003`, `:662-686`, `:1160-1231`, `:1516-1533`). The Irrigation pass wizard shows an estimate block with depth/acres/volume/energy/cost, a water-service block with curtailment and engine gate, and a settled receipt with volume, energy, cost and "mm could not be retained", plus per-zone soil water (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:326-466`). Missing: there is no Water desk with Rights/Schedule/Precision/Frost & Winter/Season tabs, no two-number "charged to your right vs delivered per zone" pair with the difference explained, no sensor-advice range with a freshness date, and no winterise/burst-pipe repair card with a costed consequence.

## What the prompt asks for

- A Water desk with Rights, Schedule, Precision, Frost & Winter and Season tabs, a field water card and suggestion cards.
- Seeing rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook, energy cost and obligations before committing water.
- Buying a right at a catalog-derived price and testing the well before depending on it.
- Scheduling bounded millimetres with machine/operator bound, stage-weighted demand and pumping energy posted.
- Per-zone VRI multipliers and paired fertigation orders that activate together or roll back together.
- Arming frost protection on freeze nights, servicing the pivot, setting drainage and winterising before deadline.
- Tracing water into soil water, yield, nutrient uptake, energy ledger and right/well NAV.
- In-dialog pass receipt with charged/delivered mm, energy, cost, partial application and remaining right, with repeat.
- Accessibility: keyboard desk, word-only states, mm/m³/kW/$/°C units, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the water frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water desk with five tabs and field water card | partial | n/a | partial | Water & Energy desk exists (`water-desk.tsx:371-405`) but tabs are not the prompt's five; the field card is a table row. |
| Rights, wells, use, curtailment, stage, frost, energy before pass | yes | yes | partial | Water-right table, well capacity, frost watch, energy totals (`water-desk.tsx:662-686`, `:917-1003`, `:1160-1231`). |
| Buy a right at catalog price with NAV effect | partial | yes | partial | `buy_water_right` action resolved by the desk (`water-desk.tsx:432-459`); no price/NAV preview surface. |
| Test a well before depending on it | no | partial | partial | Well row shows condition/status, no test verb or report card. |
| Irrigate bounded mm with machine/operator and energy | yes | yes | partial | Pass wizard depth/acres/volume/energy/cost estimate with machine and right checks (`irrigation-pass-wizard.tsx:326-425`). |
| Sensor advice as noisy range with date | no | partial | partial | No advice range; the field card uses published soil water only. |
| VRI per-zone multipliers | partial | yes | partial | Zone rows show acres and soil water (`irrigation-pass-wizard.tsx:175-198`, `:636-693`); no multiplier control or bound display. |
| Fertigation paired legs with rollback | no | partial | partial | No paired-order surface; the engine handles rollback. |
| Frost protection armed with actual Night outcome | partial | yes | partial | Frost watch and armed state (`water-desk.tsx:1160-1231`); no Night outcome line on the card. |
| Service pivot / drainage outlet | partial | yes | partial | Pivot rows show uniformity/service (`water-desk.tsx` service cards); outlet state not surfaced. |
| Winterise before deadline / burst-pipe repair cost | partial | yes | partial | Winterisation checklist and due count (`water-desk.tsx:418-462`, `:1160-1231`); no costed repair card. |
| Charged vs delivered water with explanation | no | partial | partial | Settled receipt shows one volume plus "mm could not be retained" (`irrigation-pass-wizard.tsx:439-451`); no two-column pair. |
| Energy estimate vs settled with "unavailable" for missing | yes | yes | partial | Estimate lines carry `state="estimate"` and settled receipt shows kWh/cost (`irrigation-pass-wizard.tsx:403-444`). |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`); pass wizard has an inline settled strip. |
| Accessibility: word states, units, reduced motion | partial | partial | n/a | Gauges carry text and units (`irrigation-pass-wizard.tsx:468-474`); no VRI/fertigation controls to make accessible. |

## Gaps

- **No Water desk tabs or dedicated field water card.** The desk is a set of cards (`water-desk.tsx:371-681`); the prompt's tab structure and always-visible header do not exist.
- **No charged-vs-delivered pair.** The prompt's single most important honesty requirement is only half met: one settled volume plus an unmet-retained note (`irrigation-pass-wizard.tsx:439-451`), not two side-by-side figures with the difference explained.
- **No sensor-advice range.** Advice is not projected; the wizard shows published soil water only.
- **No VRI multiplier control.** Zone acres and soil water are printed (`irrigation-pass-wizard.tsx:668-693`) with "Depth is uniform across zones", but no bounded multiplier stepper.
- **No fertigation pairing surface.** Both legs and rollback are engine-side with no UI narrative.
- **No well-test verb or report.** The right renewal note says a right covers the whole field (`water-desk.tsx:993-1003`), but there is no test card.
- **No costed burst-pipe repair.** Winterisation due count exists; the consequence cost is not shown before it happens.
- **Raw ids as labels.** Right ids, zone ids and field ids are `font-mono` (`water-desk.tsx:1038`, `irrigation-pass-wizard.tsx:459`, `:673`).
- **Engine gate shown as raw code.** The preview prints `nextRejectionCode - nextRejectionReason` directly (`irrigation-pass-wizard.tsx:375-383`), a code on a player surface unless `explainCode` is applied.
- **Handbook gap.** No glossary entries for millimetre, ET, curtailment, VRI or fertigation (`glossary.ts:602` has digestate only).
- **AI cockpit generic.** No water call/right-state/rejection view (`AIScreen.tsx:633-645`).

## Proposed UX

- **Water workspace** with the prompt's five tabs inside the existing Water & Energy desk (no new desk): always-visible water header with rights/remaining volume, wells, stage, frost chip, energy used today and winterisation countdown; then Rights, Schedule, Precision, Frost & Winter and Season tabs.
- **Rights tab:** keep the right table and renewal note (`water-desk.tsx:917-1003`), add a buy-right preview with price breakdown, annual cap, drought-adjusted flow and NAV effect, plus a well-test action and report card.
- **Schedule tab:** keep the pass wizard's estimate/settled structure (`irrigation-pass-wizard.tsx:326-466`) and add a charged-to-right vs delivered-per-zone two-column block with the difference explained under both; sensor advice appears as a range with a freshness date, never a hidden number.
- **Precision tab:** bounded per-zone multiplier stepper (default 1.00) and a fertigation card stating both legs activate together or roll back, with the rolled-back state named.
- **Frost & Winter tab:** tonight's low, armed state, pivot service, drainage outlet, days to winterisation deadline and a costed burst-pipe repair action with the consequence printed before confirm.
- **Pass receipt:** charged mm, delivered mm by zone, hours, energy, cost, partial application and remaining right, with "Schedule another pass" (`action-dialog.tsx:1129`).
- **Season tab:** rights, pumping energy, service, frost protection, winterisation, yield effect and NAV in the existing season recap.
- **Empty state:** "No water right yet. Buy a right, test the well, then schedule your first pass."
- Progressive disclosure: header always; tabs one layer; raw forms in More tools.

## Data and server needs

- Type `desks.water` / energy slices consumed ad hoc (`water-desk.tsx:412-462`, `:490-509`) to publish rights, remaining volume, annual cap, drought-adjusted flow, wells, service status and winterisation deadlines.
- Publish charged volume to the right and delivered volume per zone separately, with the difference reason; the UI must show both, not reconcile them.
- Publish sensor advice as a bounded range with an as-of day; publish a well-test result with condition.
- Publish VRI multiplier bounds and fertigation leg status (both booked or both rolled back).
- Publish frost-night forecast, armed state, actual Night outcome, winterisation due day and burst-pipe repair cost.
- Publish right/well NAV and energy ledger lines with settled/estimate basis (`basis` disclosure at `protocol.ts:4778-4779`).
- Keep RNG-seed redaction (`observation.ts:255-268`); right/well/field identity stays visible with context.
- Any unpublished value keeps "Not published"/"no reading" (`irrigation-pass-wizard.tsx:459-462`, `:246`), never 0 mm or 0 kW.

## Accessibility

- Full keyboard path map → field → Water desk → tab → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only state: right, well, frost, curtailment and service carry icon and word.
- Units always: mm, m³, kW, $, °C with tabular figures.
- Water chart and energy history get text summaries and table toggles.
- Reduced motion removes gauge/field-ring animations; final values remain.
- 8th-grade copy; add handbook entries for millimetre, ET, curtailment, VRI and fertigation.
- 360 px: tabs scroll as a row, pass preview stacks charged above delivered with the explanation under both, 44 px stepper targets, axe-clean, frost chip and right gauge expose numbers as text.

## Player mental model and learnability

- **Prerequisites:** water comes from a right and a well; crops need water at particular stages; frost protection uses water; pipes burst when not winterised.
- **Likely misconception:** rain means unlimited water. The card separates rainfall from soil water (`season-plan.ts:91-99`) and rights from supply, with curtailment shown separately (`irrigation-pass-wizard.tsx:384-393`).
- **First success:** the first pass that completes inside the right and visibly raises soil water.
- **Teaching order:** status → right → schedule → precision → frost/winter → season.
- **Safe practice:** practice mode; a pass can be re-planned any day; preview appears before every confirm.

## Usability risks

- **Irrigating past the right** - prevention: remaining volume before run; recovery: refusal names cap and offers partial pass.
- **Sensor advice read as measured moisture** - prevention: range plus freshness date, never hidden truth; recovery: cross-check field status.
- **Charged mistaken for delivered** - prevention: two figures side by side with explanation; recovery: receipt keeps both.
- **Trust risk - energy looks settled when it is a guess** - prevention: labelled estimate then settled ledger line; recovery: energy history.
- **Pass disabled with invisible reason** - prevention: Irrigate button says "22 mm left in the right" or "pivot due for service" on its face; recovery: partial pass or service action.
- **Zero hides a missing reading** - prevention: "no reading", never 0 mm/0 kW (`irrigation-pass-wizard.tsx:246`, `:459-462`); recovery: manual check.
- **Raw engine code on player surface** - prevention: run `nextRejectionCode` through `explainCode` (`language.ts`) instead of printing it (`irrigation-pass-wizard.tsx:380`); recovery: plain-language next action.

## Emotional experience and pacing

- **Before:** attention to sky and soil.
- **During:** focus at the valve - a satisfying kind of constraint.
- **After:** relief when a dry field recovers; acceptance when the right is curtailed.
- **Peak and ending:** first well-timed irrigation; ending is a season spent within the right. Remove the feeling that water vanished with no accounting.

## Juice and feedback moments

- **Pivot starts** (level 1): field ring shows will-run window and rate; reduced motion: static ring; sound: none.
- **Soil water recovers** (level 2): gauge rises to settled value; reduced motion: final gauge; sound: soft water, opt-in.
- **Frost protection armed** (level 2): chip locks with tonight's low; reduced motion: static chip; sound: one low note, opt-in.
- **Season within the right** (level 3): right and yield settle together; reduced motion: final numbers; sound: warm chime, opt-in.

## Open questions

- Should rights read as an auditable ledger or as a story of drought and neighbours? The current build leans ledger.
- How much engineering detail is fun before the valve becomes a spreadsheet? The pass wizard is already detailed but calm.
- Should the charged-vs-delivered difference be a teaching moment or only a receipt line? The build treats it only as a retained-mm note.

## Acceptance criteria

- [ ] No JSON/tool names or raw well/right ids on player surfaces; ids only in the rights card disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Water status shows rights, wells, use, drought-adjusted flow, stage, frost and energy before a pass (`water-desk.tsx:917-1003`, `:662-686`).
- [ ] Right purchase previews price, cap, flow and NAV.
- [ ] Pass preview shows charged mm and delivered mm per zone separately.
- [ ] Pump failure leaves a partial-pass receipt that cannot be double-counted.
- [ ] Sensor advice appears as a noisy range with its date, never hidden moisture.
- [ ] Fertigation rolls back both legs when one cannot be booked.
- [ ] Frost shows forecast, armed state and actual Night outcome.
- [ ] Winterisation has a deadline and a burst pipe has a costed repair.
- [ ] All mm/multipliers/dates bounded, unit-labelled and defaulted where safe.
- [ ] Pass dialog shows remaining right and both water figures, ending in a receipt with repeat.
- [ ] Water desk axe-clean, 360 px no overflow, Escape returns focus to field water card.
- [ ] A test names the behaviour: a partial pass keeps both figures and can never be counted twice.

## Core dependencies (out of scope)

- ET/Ky yield factors, soil water, drought-adjusted flow, pumping energy, right caps, well capacity, curtailment, frost/burst outcomes, variable-rate settlement, right prices and source limits are engine and catalog authority (`src/farmbench/...`). The UI shows published pass results and honestly separates charged from delivered.
- Typing the water/energy desk slices (`protocol.ts:2735-2839`) is a server data need listed above, not an engine change.
