# Welfare-premium farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/50-welfare-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine derives a full welfare index with band, premium multiplier, component scores and transport welfare, and the Animals desk already shows housing capacity, condition, withdrawal clocks and sale blocks, but the welfare band is computed into the herd tile and never rendered, there is no Welfare Desk, no care ledger, no premium comparison and no transport planner.

## What the prompt asks for

- Read the welfare state: herd and farm scores, bands, premium multipliers, care ages, neglect flags, housing and transport readiness on one screen.
- Keep care current: record feed, water, bedding, cleaning, vaccination, deworming, foot trim, shearing, inspection, vet and disposal with intervals, coverage and gaps visible.
- House humanely: capacity, barn headroom, fence and water gates, 21-day paddock rest, residual limits and stocking density.
- Handle gently: calving assistance, routine procedures and shearing with dystocia risk, skilled operators and paid complications.
- Transport carefully: the condition and hours a load will use, the mortality and shrink risk, and the price effect on each outlet.
- Settle the premium: know which outlet pays the welfare multiplier, which applies a processor floor, and which ignores the standard.
- Prove the year: reconcile care, housing, transport and treatment against premium cash, blocked sales, mortality and NAV.
- A Herd card and Welfare Desk with Score, Care, Housing, Husbandry, Transport, Premium and History tabs; suggestion cards; journal and inbox results.
- Warnings for overdue care, neglect, overstocking, unrested paddocks, lameness, dystocia, long transport and premium at risk.
- Keyboard path, non-colour band, units everywhere, chart text alternatives, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare band on the herd tile and header | partial | no | no | `view-model.ts:175-178,215` builds `welfareBand` into `HerdTile`; `farm-board.tsx:238-290` renders only the health band (`265-270`); `animals-desk.tsx:630-644` Herd page header shows id and species only |
| Welfare Desk with Score, Care, Housing, Husbandry, Transport, Premium, History | no | no | no | `animals-desk.tsx:517-548` has Home/Feed/Health/Breeding/Sell/History only; `office-dialog.tsx:53-189` has no Welfare tab; `certification-desk.tsx:14-18` covers certification records, not the live welfare index |
| Read the welfare report per herd | partial | yes | no | `action-catalog.ts:734-739` declares the welfare read with no herd target and no inputs; `animal-care.ts:858-898` accepts `herdId` and returns components plus `careDutyCoverage`; the result arrives as a generic inbox receipt |
| Care ledger with intervals, coverage and gaps | partial | partial | no | `care.ts:22-31` care tasks and `58-176` task specs with intervals; `observe.ts:1629-1655` HerdCareObservation reaches `desks.readiness.herdCare` (`2811-2814`, `observation.ts:625-639`) and is read by nobody; `herd-plan.ts:281-329` shows withdrawal clocks only |
| Housing capacity and headroom | partial | partial | no | `animals-desk.tsx:999-1034` capacity gauges; `herd-plan.ts:218-226` headroom line; `livestock-welfare.ts:101-110` scores density against the species cap, which the gauge never shows |
| Paddock rest, residual and stocking density | no | partial | no | `grazing.ts:81` 21-day rest and `478-482` rest alert; `action-catalog.ts:199-206` pasture action; `housing.ts:1132,1298,1323` rotate/graze/assign tools; no paddock panel or rest-day display |
| Husbandry with dystocia risk and skill | partial | partial | no | `husbandry_task` supports foot_trim and shear (`animal-care.ts:344-351`, `care.ts:101-113`); `livestock-husbandry.ts:622-669` calving dystocia; calving assist is a `manage_livestock` verb (`livestock.ts:97`); no procedure card |
| Transport planner with shrink, mortality and price effect | no | partial | no | `livestock-welfare.ts:331-377` computes condition, hours, shrink and mortality; `animal-care.ts:1019-1029` cull hardcodes standard/4h and returns caller transport args as ignored; no UI |
| Premium comparison across outlets | no | no | no | `livestock-processing.ts:1014,1138` and `markets.ts:1972` apply the multiplier inside engine sales; `sale-estimate.ts:13-50` has no welfare row; `settlement-preview.ts:49-59` drops `welfareScore`/`welfareMultiplier` from the ticket |
| Warnings: care overdue, neglect, overstock, unrested, lameness, dystocia, transport, premium | partial | partial | no | `herd-plan.ts:573-600` herd alerts; care heuristic `animals-desk.tsx:795-800`; `suggestions.ts:222-258` herd risk; `grazing.ts:478-482`; no premium-at-risk or dystocia-watch warning |
| Season recap reconciling care, transport, premium, mortality and NAV | partial | no | no | `season-recap.ts:139-163` reports settled cash/debt/NAV and estimated inventories; no welfare, premium or mortality attribution |
| Keyboard, non-colour, units, chart alternatives, reduced motion | partial | partial | partial | Herd tablist arrow keys `animals-desk.tsx:608-626`; `MetricGauge` progress with `aria-valuetext` `game-ui.tsx:45-85`; `MoneyValue` estimate marker `87-111`; reduced motion `global.css:216-232`; no band chart or table toggle |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The welfare index never reaches the player: `HerdTile.welfareBand` is built (`view-model.ts:175-178,215`) and never rendered, and `herdConditionBand` (`herd-plan.ts:486-522`) prefers health, so welfare appears only when health is missing.
- The welfare report's components (`spaceScore`, `housingScore`, `beddingScore`, `sccScore`, `careScore`, `procedureScore`, `facilityScore`, `issues`) are returned by `herdWelfare` (`livestock-welfare.ts:210-226`) but no screen breaks them out.
- No care ledger: care ages, coverage and gaps live in `HerdCareObservation` (`observe.ts:1629-1655`) and `careStatus` (`care.ts`), but the Health tab is withdrawal clocks plus alerts (`animals-desk.tsx:711-721`).
- The housing gauge (`animals-desk.tsx:999-1034`) measures housing capacity, not the species stocking density that drives the welfare space score (`livestock-welfare.ts:101-110`).
- No paddock surface: rest days, residual and stocking rate exist only in `PaddockState` (`grazing.ts:39-53`) and specialist tools.
- Transport welfare is computed but unreachable: the cull action fixes condition and hours (`animal-care.ts:1019-1029`) and `process_livestock` takes no transport inputs at all (`1136-1290`).
- The premium is invisible at decision time: no outlet comparison, and the settlement filter (`settlement-preview.ts:49-59`) keeps a generic `priceMultiplier` but drops the welfare-specific keys.
- No premium-at-risk warning and no `herdCare` routing in `suggestions.ts`.
- No welfare glossary term: `glossary.ts` has `withdrawal`, `scc`, `animal-unit` and `setback` but not welfare, band, premium multiplier or dystocia.

## Proposed UX

- **Herd tile:** keep the health band and add a second chip - `4/5 Good · +4%` - with an icon, a word and the multiplier, so colour is never the carrier (`farm-board.tsx:238-290`).
- **Welfare Desk:** one tab in the Animals office with seven sub-tabs: Score, Care, Housing, Husbandry, Transport, Premium, History. The header always shows band, score, multiplier, care overdue count, stocking pressure and certification state.
- **Score:** the band meter with the eight components as a labelled bar list, each with its points and its issue word from `issues`; a trend line with a text summary and a table toggle.
- **Care:** a ledger calendar, one row per task - last done, interval, next due, coverage, gap flag - with the crew roster for standing duties beside it. Rows open `husbandry_task` with herd and task prefilled.
- **Housing:** a capacity bar per housing with head, species cap, headroom and fence/water chips, plus a paddock list with rest days, residual cm and AU/ha; a rotate action states the 21-day rule.
- **Husbandry:** calving watch with days left and dystocia risk, procedure cards with operator skill and the complication cost, and a shearing card with the annual guard.
- **Transport:** a load planner - outlet, head, average weight, hours, condition - showing shrink %, expected mortality head and the net price effect before the sale; the sale dialog carries the chosen condition and hours instead of ignoring them.
- **Premium:** an outlet comparison for the same lot - base, welfare multiplier, processor floor, net - with a note naming which outlet ignores the standard; rows labelled `settled` or `estimate`.
- **Primary flow:** herd tile chip -> Welfare Desk -> Score explains why -> Care closes one overdue task with a preview -> the chip updates and the journal says "Care age reset; band 3 -> 3; multiplier +2%" -> Premium compares two outlets -> the chosen sale previews shrink and net -> the settled ticket posts the premium line.

## Data and server needs

- Project `HerdObservation.welfare` (score, band, premiumMultiplier, eligible) and `standstill` into `HerdChoice` and the Herd page (`entity-choices.ts:83-95`, `herd-plan.ts:35-45`).
- Add a typed welfare desk slice to `DeskViews` (`protocol.ts:931-962`) fed from `farmWelfare`/`herdWelfare` components and `careStatus`, or give `desks.readiness.herdCare` a typed consumer.
- Publish transport inputs on the cull/process schemas and stop returning `transportCondition`/`transportHours` as ignored (`animal-care.ts:1019-1029`).
- Include `welfareScore`, `welfareMultiplier` and `premiumMultiplier` in the settlement preview allowlist (`settlement-preview.ts:49-59`) with explicit labels.
- Expose paddock state (rest days, residual, AU/ha) in the field or herd projection rather than only through `rotate_pasture` results.
- Surface the processor floor and per-outlet welfare rules from the catalog in the sale quote view.

## Accessibility

- Keyboard path: map -> herd tile -> Welfare Desk tablist (arrow keys, as `animals-desk.tsx:608-626`) -> subtab -> task -> dialog -> confirm; `useFocusTrap` keeps focus in the office and action dialogs (`office-dialog.tsx:305`, `action-dialog.tsx:64`).
- The band is never colour-only: number, band word, multiplier and an icon together; the same for transport risk and stocking pressure.
- Units everywhere: head, AU/ha, cm residual, hours, % shrink, $/head, days rest, and the score phrased as "out of 100".
- Each chart (band trend, stocking) has a text summary and a table toggle; the component list is the table.
- Reduced motion removes the band-meter settle; final numbers appear (`global.css:216-232`).
- 8th-grade copy with welfare, band, premium multiplier, AU/ha, residual, shrink and dystocia explained on first use; add them to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** animals need care and space; welfare is a condition, not a sticker; a rested paddock regrows; transport stress costs weight and sometimes lives.
- **Likely misconception:** a welfare label raises every price. The Premium tab must show which outlet pays the multiplier, which applies a floor and which ignores it.
- **First success:** completing a care round and seeing the band hold or rise on the herd chip.
- **Teaching order:** care -> housing -> husbandry -> transport -> premium -> certification.
- **Safe practice:** practice mode with a small herd; the transport load is previewed; a sale can be cancelled before confirm.

## Usability risks

- **A completed care task is read as a premium** - prevention: the care row shows done, but the band and the outlet premium stay separate; recovery: the Score tab shows the factors.
- **The welfare label is assumed to gate every outlet** - prevention: each outlet row names multiplier, floor or none; recovery: the premium comparison.
- **Transport hours are underestimated** - prevention: the planner derives hours from distance and shows the limit; recovery: split the load.
- **Overstocking creeps in** - prevention: capacity and species-cap pressure are always on the Housing tab; recovery: move animals with a preview.
- **Trust risk - the premium looks settled before the sale** - prevention: the plan marks the premium `estimate` and the ticket marks it `settled` (`game-ui.tsx:87-111`); recovery: the settled ticket.

## Emotional experience and pacing

- **Before:** pride and duty - the animals depend on a routine.
- **During:** steady care with small worries - a lame ewe, an unrested paddock, a load that is too long.
- **After:** satisfaction when the premium posts; discomfort when an audit fails.
- **Peak and ending:** the first premium sale is the peak; the certification recap is the ending - band, care coverage and money. Remove moralizing: failures are information, not shame.

## Juice and feedback moments

- **Care round complete** (level 1): ledger rows stamp done and the band chip settles; reduced motion: static stamps; sound: a soft pen tick, opt-in.
- **Premium sale** (level 3): the multiplier line lights and the net counts to the settled value, skippable; reduced motion: final ticket; sound: a warm coin settle, opt-in.
- **Paddock rested** (level 2): the paddock card turns ready after 21 days; reduced motion: static ready badge; sound: none.
- **Transport delivered** (level 2): the load card stamps delivered with shrink and mortality; reduced motion: static card; sound: a low truck door, opt-in.

## Open questions

- Should welfare be one band or a set of standards (housing, handling, transport) with separate premiums?
- How much of the premium should be visible before the sale and how much discovered?
- Is the processor floor a fair second path or a trap?
- Can a student feel the difference between a label and a practice in one short season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The welfare band shows its contributing factors and trend.
- [ ] Care tasks show intervals, coverage and gaps.
- [ ] Housing shows capacity, rest days, residual and stocking density.
- [ ] Transport shows the condition and hours actually used, shrink and mortality risk.
- [ ] The premium screen distinguishes the welfare multiplier, the processor floor and outlets that ignore the standard.
- [ ] A welfare rejection names the failing factors and the recovery.
- [ ] Care and premium post once, with no repeated shearing or care credit.

## Core dependencies (out of scope)

- Welfare scoring, band thresholds, premium multipliers, stocking penalties and transport effects are engine models; the UI displays their outputs.
- Processor minimums, outlet rules and animal prices are catalog/engine truth.
- The sale gate, care ledger and paddock rest are engine rules; the UI surfaces the state and the reason.
- If the engine cannot attribute a premium to a lot, the ticket says "no welfare premium applied" rather than implying one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - The welfare index never reaches the player: `HerdTile.welfareBand` is built (`view-model.ts:175-178,215`) and never rendered, and `herdConditionBand` (`herd-plan.ts:486-522`) prefers health, so welfare appears only when health is missing. - likely addressed - verify
  - The welfare report's components (`spaceScore`, `housingScore`, `beddingScore`, `sccScore`, `careScore`, `procedureScore`, `facilityScore`, `issues`) are returned by `herdWelfare` (`livestock-welfare.ts:210-226`) but no screen breaks them out. - likely addressed - verify
  - No care ledger: care ages, coverage and gaps live in `HerdCareObservation` (`observe.ts:1629-1655`) and `careStatus` (`care.ts`), but the Health tab is withdrawal clocks plus alerts (`animals-desk.tsx:711-721`).
  - The housing gauge (`animals-desk.tsx:999-1034`) measures housing capacity, not the species stocking density that drives the welfare space score (`livestock-welfare.ts:101-110`). - likely addressed - verify
  - No paddock surface: rest days, residual and stocking rate exist only in `PaddockState` (`grazing.ts:39-53`) and specialist tools.
  - Transport welfare is computed but unreachable: the cull action fixes condition and hours (`animal-care.ts:1019-1029`) and `process_livestock` takes no transport inputs at all (`1136-1290`).
  - The premium is invisible at decision time: no outlet comparison, and the settlement filter (`settlement-preview.ts:49-59`) keeps a generic `priceMultiplier` but drops the welfare-specific keys.
  - No premium-at-risk warning and no `herdCare` routing in `suggestions.ts`.
  - No welfare glossary term: `glossary.ts` has `withdrawal`, `scc`, `animal-unit` and `setback` but not welfare, band, premium multiplier or dystocia.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
