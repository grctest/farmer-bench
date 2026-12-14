# Dairy cow and milk - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/03-dairy-cow-and-milk.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - dairy is the best-served animal enterprise, with a dedicated Milk room, a labelled tank gauge, cooler and withdrawal badges and per-herd dairy actions, but SCC and mastitis are silently dropped, and milking cadence, the permanent miss penalty, milk hold, grade and the milk sale gate have no surface.

## What the prompt asks for

- See the baseline: head, lactation day, daily milk kg, SCC and grade, tank temperature and cooler capacity, component tests, dry-off and rebreeding clocks, care stamps, milk hold and withdrawal.
- Name the trigger: a skipped milking session, a skipped udder check or SCC test, a failed cooler, milk held too long, a dirty tank, an overrun dry-off, or a diseased cow commingled into the tank.
- Feel the first effect: milking factor, yield, SCC and grade, tank temperature, hold stamp and treatment record change visibly.
- Watch it compound: a missed session permanently removes yield, mastitis lifts SCC, the component discount deepens, the tank heat-leaks, the spoilage share grows toward a dump, and dry-off overrun costs condition.
- See spread: one high-SCC or HPAI cow contaminates the common tank; a failed cooler spoils every commingled lot; the cull and calf outlets carry the same health truth.
- Find records after the year boundary: SCC, mastitis and treatment records, withdrawal, milk hold, tank and dump stamps, lactation and dry-off state, dumped-lot history and cull records.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the tank dumps.
- Recover at a real cost: restore cadence, treat with withdrawal, run the diagnostic, service the cooler, clean the tank, dump the load, enforce dry-off, cull and replace - charged once and bounded.
- Face the buyer: warm, high-SCC, positive-screen or held milk is refused or discounted, and a diseased cow's milk never pays premium at any outlet.
- Reconcile exactly once: milk lot quantity, dumped share, cash, receivables, veterinary liability, replacement purchase and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd and tank header (head, lactation, milk units, withdrawal) | yes | partial | no | `dairy-desk.tsx:108-203` Milk room; header badges `dairy-desk.tsx:241-275` |
| Tank temperature with a safe band | yes | partial | no | `MetricGauge` `dairy-desk.tsx:143-161`; display bands `dairy-plan.ts:12-41` |
| Cooler state and service action | yes | partial | no | Cooler badge `dairy-desk.tsx:120-130`; `dairy-service-cooler` `action-catalog.ts:324-332`; bind and emergency cool `action-catalog.ts:301-322` |
| Milking cadence and the permanent miss penalty | no | no | no | No milking card; `milkingsPerDay` is matched by `DAIRY_KEY` `dairy-plan.ts:102-103` but not carried into `DairyHerdRow` `dairy-plan.ts:74-88` |
| SCC, grade, components and discount factors | no | partial | no | `scc` and `mastitisCases` are matched by `DAIRY_KEY` `dairy-plan.ts:103` and dropped from `DairyHerdRow` `dairy-plan.ts:74-88`; SCC appears only in a tool description `foundation.ts:141` |
| Mastitis cases, treatment and withdrawal | partial | partial | no | Withdrawal badge and sentence `dairy-desk.tsx:131-140`, `dairy-desk.tsx:197-203`; `dairy-treat-mastitis` `action-catalog.ts:334-342`; no case list |
| Milk hold | no | no | no | No hold field is read in the dairy desk; only `withdrawal` `dairy-plan.ts:43-67` |
| Dry-off and rebreeding clocks | partial | partial | no | Lactation day and calving due `dairy-desk.tsx:164-195`; no dry-off verb in `action-catalog.ts` |
| Dump share, threshold and dump action | partial | partial | no | `dumpShareText` `dairy-desk.tsx:53-58`; `summary.dumpingHerdIds` `dairy-plan.ts:211-237`; no threshold, cause or guided dump |
| Milk sale gate | no | partial | no | `sell` is a generic product action `action-catalog.ts:446-451`; no grade, discount or refusal view |
| Year-boundary carry-over | no | no | no | Nothing in the dairy desk reads prior-year tank, dump or lactation history |
| Reconcile a milk lot once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:3`; `milkSummary` totals units but no price `dairy-plan.ts:205-237` |

## Gaps

- `DAIRY_KEY` deliberately matches `scc`, `mastitisCases` and `milkingsPerDay` (`dairy-plan.ts:102-103`), but `DairyHerdRow` has no such fields, so the desk filters dairy herds by data it then discards (`dairy-plan.ts:74-88`). The most important milk-quality numbers never reach the player.
- The tank is farm-level, not herd-level: `bulkTankObservation(dairyHerds)` aggregates every dairy herd (`observe-views.ts:3484-3487`), and each `HerdMilkRoom` repeats the same tank temperature. A student cannot tell which cow contaminated the shared tank.
- `dumpShareText` shows a percentage but no dump threshold, no cause, no countdown and no Dump button (`dairy-desk.tsx:53-58`); the dump action exists only as an engine/tool path.
- The tank gauge is a current reading with no trend. `MetricGauge` has no history, so heat-leak (the compounding mechanic) is invisible until it is critical (`game-ui.tsx:45-84`).
- No milking card exists, so the 15%-per-miss permanent loss - the prompt's central misconception - is neither shown nor taught.
- The dairy page shows lactation day and calving due but has no dry-off or rebreeding action (`dairy-desk.tsx:164-195`, `action-catalog.ts:301-352`); a cow past 305 days has no guided remedy.
- Milk price, grade and component discounts are absent by design of the observation (`dairy-plan.ts:205-210` comments that no milk price is invented), but nothing tells the player that either; the sale is a generic form.
- Withdrawal is the only hold: `withdrawalActive` (`dairy-plan.ts:52-67`) never sees a reportable-screen milk hold, which the prompt treats as a first-class state.
- Nothing in the desk reads prior-year lactation, dump stamps or cull records, and no card reconciles a milk lot against cash.

## Proposed UX

- **Entry:** Animals desk -> Dairy tab -> Milk room. It already exists; keep it as the home and add depth rather than a second page.
- **Tank card:** temperature with the teaching band, a 24-hour trend line, cooler capacity, spoilage share, the dump threshold, active holds, and one primary action ("Service cooler", "Emergency cool", "Dump load") chosen by engine state. The display-only disclaimer stays next to the number.
- **Milking card:** sessions due today, the last session, and a permanent-loss row ("2 missed sessions: -30% yield, not recoverable"). A double session is explicitly labelled as not repaying it.
- **Component card:** fat and protein, SCC band, grade, and each discount factor with its cause, all labelled estimate or settled. The collection-time reading is visually separate from the settlement.
- **Health board:** mastitis cases with severity, the treatment log, withdrawal countdown, HPAI hold, and a commingled-tank note naming contributing herds.
- **Dry-off and rebreeding card:** days in milk, dry date, next breeding window, and a Dry off action with its condition cost.
- **Milk sale gate:** price with discount lines, refusal code in plain words, release path, and a "estimate until buyer settles" label. A refused load keeps the lot selected.
- **Primary flow:** Milk room -> notice the tank band and the milking row -> open the tank card -> service or dump with a cost preview -> confirm -> watch the temperature settle and the journal line post -> return to the herd with the hold still visible.

## Data and server needs

- Carry `scc`, `mastitisCases` and `milkingsPerDay` (or session state) into `DairyHerdRow` from the herd observation or a dairy detail projection (`dairy-plan.ts:74-88`).
- Publish the tank's contributing herd ids and a `tankId` so the shared tank is attributable (`observe-views.ts:3484-3487`).
- Add dump threshold, dump cause and hold state to the dairy projection; the engine already owns them.
- Project milk grade, component tests and the discount factors with estimate/settled labels from the dairy operations model (`dairy-operations.ts`).
- Expose the dry-off and rebreeding clocks as persisted fields, not only lactation day (`dairy-desk.tsx:175-180`).
- Surface the milk sale gate's refusal code and release tool in the milk lot view.

## Accessibility

- Keyboard: Dairy tab -> Milk room -> tank card -> action -> confirm; the shared action dialog traps focus (`action-dialog.tsx:64`).
- The gauge exposes `aria-valuetext`; the band label is always text as well as tone (`game-ui.tsx:76-81`, `dairy-plan.ts:29-41`).
- Units in °C, kg, L, days and dollars, tabular figures (`dairy-desk.tsx:157-160`).
- Reduced motion: the tank needle and trend settle instantly; a dump is a static notice, never a flashing alarm.
- Colour-blind path: cool/warm/critical keep their words; no meaning relies on the progress accent alone.

## Player mental model and learnability

- **Prerequisites:** cows must be milked on schedule, a tank must stay cold, and treated milk has a withdrawal.
- **Likely misconception:** "a missed milking can be made up later." The milking card shows the loss already taken, and a double session does not restore it.
- **First success:** one full day of on-time milking with the tank holding in the safe band.
- **Teaching order:** milking cadence -> tank temperature -> SCC and mastitis -> treatment and withdrawal -> milk hold -> dry-off -> cull and replace.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; a dump is previewed with its loss.

## Usability risks

- **Warm milk is sold before it dumps** - prevention: the tank card shows the trend and the dump threshold, and the sell action is blocked at the gate; recovery: dump, service the cooler, retry.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and days remaining; recovery: a link straight to the health board countdown.
- **A missed milking is assumed recoverable** - prevention: the milking card shows the permanent loss; recovery: restore the cadence, but the loss stays on the record.
- **Trust risk: SCC and grade are estimates until the buyer settles** - prevention: label the collection-time reading separately from settlement; recovery: the milk ticket shows the final grade and discount.

## Emotional experience and pacing

- **Before:** the rhythm of animals that depend on you twice a day.
- **During:** tension when the tank climbs; tenderness when a cow comes back.
- **After:** quiet pride in a clean load, or grief at a cull.
- **Peak and ending:** the dump notice is the peak - dread with a deadline - and the settlement ticket is the ending. Remove panic, keep urgency.

## Juice and feedback moments

- **Clean milking** (level 1): the milk level rises and the tank temperature holds; reduced motion: static fill; sound: none.
- **Tank cooling** (level 2): the needle settles into the safe band; reduced motion: final number; sound: soft hum, opt-in.
- **Load settles** (level 3): grade, litres and discount land on one ticket; reduced motion: final ticket; sound: quiet chime, opt-in.
- **Dump** (level 2): the tank empties with a sober notice, never a celebration; reduced motion: static notice; sound: one low note.

## Open questions

- Should the player see per-cow SCC or only the tank reading?
- How harsh should a missed milking be for a student's first week?
- Should HPAI milk holds appear in the standard ruleset or only in `realism_v1`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milking card shows the permanent yield loss from a missed session, and a double session does not restore it.
- [ ] Tank temperature comes from the engine's head-weighted reading and a caller-supplied reading cannot clear it.
- [ ] A mastitis case raises SCC, starts a withdrawal and discounts the commingled load.
- [ ] The dump notice appears before the full-dump threshold and names the enabling action.
- [ ] A held or warm load is refused or discounted at every milk outlet.
- [ ] Dry-off and rebreeding read persisted clocks and cannot be skipped for free.
- [ ] A replacement cow inherits no phantom premium from the culled cow.

## Core dependencies (out of scope)

- Milk yield, SCC uplift, spoilage and tank temperature are engine calibration; the UI displays them.
- Milk grade, settlement multipliers and hold rules are engine/catalog truth.
- Settlement, dump share and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `DAIRY_KEY` deliberately matches `scc`, `mastitisCases` and `milkingsPerDay` (`dairy-plan.ts:102-103`), but `DairyHerdRow` has no such fields, so the desk filters dairy herds by data it then discards (`dairy-plan.ts:74-88`). The most important milk-quality numbers never reach the player.
  - The tank is farm-level, not herd-level: `bulkTankObservation(dairyHerds)` aggregates every dairy herd (`observe-views.ts:3484-3487`), and each `HerdMilkRoom` repeats the same tank temperature. A student cannot tell which cow contaminated the shared tank.
  - `dumpShareText` shows a percentage but no dump threshold, no cause, no countdown and no Dump button (`dairy-desk.tsx:53-58`); the dump action exists only as an engine/tool path.
  - The tank gauge is a current reading with no trend. `MetricGauge` has no history, so heat-leak (the compounding mechanic) is invisible until it is critical (`game-ui.tsx:45-84`).
  - No milking card exists, so the 15%-per-miss permanent loss - the prompt's central misconception - is neither shown nor taught.
  - The dairy page shows lactation day and calving due but has no dry-off or rebreeding action (`dairy-desk.tsx:164-195`, `action-catalog.ts:301-352`); a cow past 305 days has no guided remedy.
  - Milk price, grade and component discounts are absent by design of the observation (`dairy-plan.ts:205-210` comments that no milk price is invented), but nothing tells the player that either; the sale is a generic form.
  - Withdrawal is the only hold: `withdrawalActive` (`dairy-plan.ts:52-67`) never sees a reportable-screen milk hold, which the prompt treats as a first-class state.
  - Nothing in the desk reads prior-year lactation, dump stamps or cull records, and no card reconciles a milk lot against cash.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
