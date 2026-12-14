# Farm structures, fuel and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk lists structures and carries a Power & outage card, a fuel-reserve gauge, a service queue and a dryer asset, but there is no storm or flood protection comparison, no active-outage state, no automation-load-versus-backup budget, no fuel grade or delivery board, no greenhouse climate card and no incident center.

## What the prompt asks for

- The baseline of the fixed farm: barn, machine shed, grain bin, fuel tank, water system and perimeter fence with condition and resale; protected-cultivation kinds; solar, wind, digester and generator with power state and fuel reserve.
- The named limits: barn and shed square footage, bin bushels, the 2,000 L fuel tank, fence acres, lay-up cover per implement and installed automation load in kW.
- First effects: a storm-damaged roof, fuel below reserve, a grid outage that stops automation, a greenhouse climate fault.
- Compounding: condition decay, spoilage of stored contents, reserve depletion, outage hours, repair and decommission debt, found again after the year boundary.
- The spread of a failure: a failed bin spoils grain, a leak reaches machines and workers, an outage stops irrigation, cooling and milking, a broken fence lets livestock out.
- First warnings with cause, ids, deadline and action: storm forecast, low reserve, leak, outage, fence gap.
- Recovery at a real cost: repair or rebuild, protect, clean up, refuel or correct grade, service the generator, replace - once and bounded.
- Buyer consequences for downgraded stored products and distressed structures; one reconciliation of repair, cleanup, fuel, energy, product sales, liabilities and NAV.
- Guided surfaces: Homestead structure cards, fuel board, power panel (generation, load, outage banner, generator reserve), protected-cultivation climate card, incident center, market desk for stored lots.
- Manual structure, fuel and power groups with structure, tank and energy-asset pickers.
- AI cockpit: the affected structures, fuel or power state deltas, and any refused repair or refuel with its code.
- Accessibility and learnability: icon-plus-text storm/outage/leak/spoilage/grade, sq ft/bu/L/kW/%/$, reduced motion, and plain-language tooltips for sandbagging, load shedding, reserve and co-storage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure inventory with condition and resale | partial | yes | partial | `equipment-desk.tsx:668-684`; `storage-desk.tsx:320-356` |
| Storm/flood stamps and protection comparison | no | no | no | engine `infrastructure.structures` (`observe-views.ts:2274-2287`) is not read by any component |
| Fuel level, tank capacity and reserve gauge | partial | partial | partial | `power-panel.tsx:160-189`; `power-plan.ts:238-261` |
| Fuel price and delivery | no | no | no | `fuelLadder` is defined but unused (`input-plan.ts:609`) |
| Fuel grade / contamination | no | no | no | only a `winterDiesel` badge (`power-plan.ts:147-152`, `power-panel.tsx:100-105`) |
| Active outage banner with day count | no | no | no | `power.gridUp` / `outageDaysRemaining` are projected (`observe-views.ts:2297-2313`) but unread; `riskLine` is fuel-only (`power-panel.tsx:49-73`) |
| Automation load versus backup capacity | no | no | no | `installedAutomationLoadKw` / `generatorReserveHours` unread; only per-asset `Power kW` (`equipment-desk.tsx:1382-1384`) |
| Generator usable, failed or transfer tested | partial | partial | partial | backup badges (`power-panel.tsx:191-207`), status column (`:95-107`) |
| What pauses during an outage | no | no | no | engine policy is skip-all (`power-system.ts:762-796`), no UI list |
| Greenhouse climate card | no | no | no | `greenhouse-climate.ts` is engine-only |
| Incident center (fire, leak, spill, storm) | no | no | no | `binDustRisk` projected (`observe-views.ts:2314-2329`); heating badges only (`storage-desk.tsx:349-356`) |
| Structure contents saved or lost | partial | partial | partial | `storage-desk.tsx:320-356`, lot flags `:434` |
| Fence enclosure and predation | no | no | no | `predation.ts` is engine-only |
| Dryer asset and service | yes | yes | partial | `equipment-desk.tsx:1440-1486` |
| Power summary with nights-left estimate | yes | partial | no | `equipment-desk.tsx:1526-1566`; `automation-plan.ts:239-269` |
| Service queue and standby assets | yes | yes | partial | `equipment-desk.tsx:1568-1645` |

Legend: yes = the surface shows it with real values today; partial = only some values, a generic list or a raw record; no = absent. Evidence cites the current dashboard module and line.

## Gaps

- There is no farmstead overview. Structures are split between the Equipment desk record list and the Storage desk, so the barn, bin, tank, water system and fence are never shown as one set of living assets (`equipment-desk.tsx:668-684`; `storage-desk.tsx:320-356`).
- The engine already publishes structure condition, resale, `stormDamagePct`, `floodProtected` and `cause` (`observe-views.ts:2274-2287`), plus `binDustRisk` and `assetWatch`, but no frontend reads them; only `winterisation` and `assets` are read from that projection (`water-desk.tsx:350-373`).
- `PowerPanel` rebuilds power state from machines and records (`power-panel.tsx:119-127`; `power-plan.ts:213-231`) instead of the engine's `power` slice, so an active outage can still read "outage ok" when fuel is adequate (`riskLine` `:49-73`). Outage day count, cause and generator reserve hours are never shown.
- Automation load is never compared with generator backup. The automation card lists a per-asset `Power kW` badge and upkeep (`equipment-desk.tsx:1344-1395`), while the engine publishes the installed load and reserve hours (`observe-views.ts:2307-2308`).
- There is no fuel board: tank levels are per asset, with no aggregate tank, reserve line, diesel price, grade at the machine or delivery action. `LOW_FUEL_PCT` exists as a constant only (`power-plan.ts:23`).
- No storm forecast card and no protection comparison; `SANDBAGGING_COST_CENTS` and the storm-damage bounds exist in the engine (`infrastructure-assets.ts:122-157`) with no surface.
- No incident center. Storage heating and dust risk surface as small badges, not as status cards with cleanup quotes and containment (`storage-desk.tsx:349-356`).
- No protected-cultivation climate card, no fence/predation card, and no energy-site or decommission-liability card; the `energy` and `digester` actions are generic catalog buttons (`action-catalog.ts:842-864`).
- Contents saved or lost are not itemised when a structure fails; the bin card lists lots but does not reconcile a loss.
- Fuel and energy entries reach the journal as generic turn lines (`language.ts:66-76`), not as a receipt the player can reconcile.

## Proposed UX

- **A Farmstead band on the Equipment desk** (not a new tab) with three groups: **Shelter**, **Fuel & Power**, **Climate & Incidents**. Each group is one card stack; everything else stays under the existing record search.
- **Shelter:** structure rows for barn, shed, bin, tank, water system and fence. Each row: kind icon plus kind, condition bar with a threshold mark, storm and flood chips (`Storm -12%`, `Flood protected`), a contents summary (`1,240 bu corn · heating risk`), resale, and `Inspect` / `Protect` / `Repair`. The storm forecast sits at the top: "Storm in 3 days. Bin A is at 55% condition; sandbags cut flood exposure for $250."
- **Protection compare:** a two-line preview - `Do nothing: expected damage 8-18%` versus `Sandbag $250: expected damage 0-8%` - labelled as an estimate, then confirm.
- **Fuel board:** aggregate tank gauge (`1,240 / 2,000 L`), reserve line, grade chip (`winter diesel`), diesel price with its change, `Schedule delivery` with litres and cost preview, and a machine list that would run dry at the current burn. Copy: "Below reserve: two machines cannot start tomorrow."
- **Power panel:** generation by source, current load, automation load in kW, backup capacity, a stacked bar of `load vs backup`, an outage banner with day count and cause, a generator card (`fuel`, `nights left`, `transfer ok/failed`, `Test`), and a list of what pauses during an outage. The engine is skip-all (`power-system.ts:762-796`), so the copy must say "Automation pauses during an outage" rather than offering a fake shed switch.
- **Climate & Incidents:** per protected structure, climate on/off, temperature, humidity, disease factor and protected-yield factor; incident cards for fire, leak, spill, storm with status, containment and a cleanup quote.
- **Primary flow:** storm forecast -> choose a structure -> compare protect versus repair -> confirm -> cards settle after the event -> contents summary saved/lost -> journal receipt.
- **Outage flow:** banner -> reserve versus expected outage length -> `Start generator` or `Refuel` -> automation list -> after restore, a one-line receipt of what paused.
- **Fuel flow:** reserve low -> `Schedule delivery` -> litres and price preview -> confirm -> gauge rises to the settled litres.

## Data and server needs

- Add a typed `InfrastructureDeskView` to `DeskViews` (`protocol.ts:931-962`) instead of `infrastructure?: unknown` (`:935`), matching the engine's published shape (`observe.ts:2627-2679`): `assetWatch`, `structures`, `power`, `binDustRisk`, `winterisation`.
- Read `power` fields directly: `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation`, `pausedAutomationAssetIds` (`observe-views.ts:2297-2313`).
- Aggregate fuel capacity across assets (`power-plan.ts` already sums it) and expose a tank list with grade; feed diesel price from `marketPrices` through `fuelLadder` (`input-plan.ts:609`).
- Surface `structures[].stormDamagePct`, `floodProtected`, `cause`, `resaleValueCents` (`observe-views.ts:2274-2287`) and `SANDBAGGING_COST_CENTS` (`infrastructure-assets.ts:157`) in a protection preview.
- Add guided catalog actions for `protect_flood_assets`, `repair_structure`, `build_structure`, `refuel_generator`, `service_automation` and `get_automation_status` (`tools/registry/infrastructure.ts:391-820`; `tools/registry/operations.ts:721-877`); today only generic `energy`, `digester` and `repair-machine` exist (`action-catalog.ts:520-533`, `842-864`).
- Keep the existing redaction; structure and fuel figures are not seed-bearing.

## Accessibility

- Keyboard path: Equipment -> Farmstead -> structure row -> `Protect`/`Repair` -> preview -> confirm; the outage banner is not focus-stealing.
- Storm, outage, leak, spoilage and grade are icon plus text plus number; the outage banner must not flash (reduced motion: static banner, no pulse).
- Units: sq ft, bu, L, kW, %, $ and outage nights with tabular figures.
- Gauges settle instantly under reduced motion; the fuel and condition gauges never animate during a form.
- Tooltips for sandbagging, load shedding, generator reserve nights, co-storage and fuel grade; none of these terms is in `glossary.ts` today.

## Player mental model and learnability

- **Prerequisites:** structures protect things; fuel runs machines; power runs automation; a storm and an outage can happen at once.
- **Likely misconception:** "the farm is safe between events." The cards should show slow condition decay and reserve draw so the next storm is not a surprise.
- **First success:** protecting a bin before a storm and keeping the grain sound.
- **Teaching order:** inspect and condition -> storm protection -> fuel reserve and grade -> outage and generator -> greenhouse climate -> fence and livestock -> year boundary.
- **Safe practice:** practice mode; protection is priced before commit; repairs are quoted; an outage can be rehearsed.

## Usability risks

- **A structure is believed fine because it has not failed yet** - prevention: condition, threshold mark and storm chip on the row; recovery: repair before the event.
- **Contaminated fuel is spread by refuelling** - prevention: grade on the fuel board and at each machine; recovery: quarantine the lot and clean the machines.
- **The generator is started without checking reserve** - prevention: power panel shows reserve nights against expected outage length; recovery: refuel and re-check the paused list.
- **Grain loss stays hidden inside a bin** - prevention: the bin row shows lots and spoilage risk; recovery: the loss is itemised when the bin is opened.

## Emotional experience and pacing

- **Before:** the settled feeling of a well-kept farmstead.
- **During:** a spike of attention in a storm or outage; satisfaction in a quick, competent fix.
- **After:** relief when the contents survived; a careful reckoning when they did not.
- **Peak and ending:** the peak is a storm passing with barn, bin and fuel intact; the ending is the year-boundary condition and NAV. Remove panic: an outage is a checklist, not chaos.

## Juice and feedback moments

- **Storm passes protected** (level 3): structure rows settle with lower damage and the contents stay bright; reduced motion: final rows; sound: distant thunder fading, opt-in.
- **Power restored** (level 2): the outage banner clears and the automation chips relight in order; reduced motion: final chips; sound: a soft relay click, opt-in.
- **Fuel delivered** (level 2): the tank gauge rises to the settled litres and the reserve line clears; reduced motion: final gauge; sound: a pump stop, opt-in.
- **Outage begins** (level 2 warning): a static banner with the day count and the paused list; no klaxon, no flashing; reduced motion: the same banner.

## Open questions

- How much of the energy system should be visible as numbers versus a simple on/off?
- Should insurance be a real product with a deductible, or a narrative safety net?
- Is a multi-day outage good drama or just a pause button for a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Storm and flood exposure, with the protection comparison, is shown before the event.
- [ ] Fuel reserve and grade are visible on the fuel board and at each machine.
- [ ] An outage shows which automation is at risk and whether the generator can cover it.
- [ ] A failed structure's contents are itemised as saved or lost.
- [ ] A fence failure reaches livestock escape and predation through the asset state.
- [ ] Repair, cleanup, fuel and energy entries reconcile once in the ledger.

## Core dependencies (out of scope)

- Structure decay, storm and flood damage, spoilage, power, fuel burn, greenhouse climate and predation are engine models; the UI displays them.
- Condition, capacity, energy contracts, decommission liability and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no farmstead overview. Structures are split between the Equipment desk record list and the Storage desk, so the barn, bin, tank, water system and fence are never shown as one set of living assets (`equipment-desk.tsx:668-684`; `storage-desk.tsx:320-356`).
  - The engine already publishes structure condition, resale, `stormDamagePct`, `floodProtected` and `cause` (`observe-views.ts:2274-2287`), plus `binDustRisk` and `assetWatch`, but no frontend reads them; only `winterisation` and `assets` are read from that projection (`water-desk.tsx:350-373`).
  - `PowerPanel` rebuilds power state from machines and records (`power-panel.tsx:119-127`; `power-plan.ts:213-231`) instead of the engine's `power` slice, so an active outage can still read "outage ok" when fuel is adequate (`riskLine` `:49-73`). Outage day count, cause and generator reserve hours are never shown.
  - Automation load is never compared with generator backup. The automation card lists a per-asset `Power kW` badge and upkeep (`equipment-desk.tsx:1344-1395`), while the engine publishes the installed load and reserve hours (`observe-views.ts:2307-2308`).
  - There is no fuel board: tank levels are per asset, with no aggregate tank, reserve line, diesel price, grade at the machine or delivery action. `LOW_FUEL_PCT` exists as a constant only (`power-plan.ts:23`).
  - No storm forecast card and no protection comparison; `SANDBAGGING_COST_CENTS` and the storm-damage bounds exist in the engine (`infrastructure-assets.ts:122-157`) with no surface.
  - No incident center. Storage heating and dust risk surface as small badges, not as status cards with cleanup quotes and containment (`storage-desk.tsx:349-356`).
  - No protected-cultivation climate card, no fence/predation card, and no energy-site or decommission-liability card; the `energy` and `digester` actions are generic catalog buttons (`action-catalog.ts:842-864`).
  - Contents saved or lost are not itemised when a structure fails; the bin card lists lots but does not reconcile a loss.
  - Fuel and energy entries reach the journal as generic turn lines (`language.ts:66-76`), not as a receipt the player can reconcile.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
