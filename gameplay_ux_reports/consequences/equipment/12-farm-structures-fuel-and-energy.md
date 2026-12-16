# Farm structures, fuel and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - fuel, the power seam, energy export, bin risk and incident response are each genuinely strong, but they live on four different desks with no Homestead structure ledger, no storm-protection comparison before an event, no fuel grade or contamination surface, and no commit path from the fuel board.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/12-farm-structures-fuel-and-energy.e2e.ts` · 9 expected · 4 unexpected · 0 flaky · 176 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Storm and flood exposure, with the protection comparison, is shown before the event | gap holds | gap: storm and flood are readouts on the structure; no card compares forecast exposure with sandbag cost before the event, and the structure ledger is split across Storage, Security, Equipment and Water (report; verification passes bounded, event-stamped storm/flood write-downs, and F1 keeps a damaged greenhouse at full protected yield) [assertion: Error: expect(locator).toBeVisible() failed] |
| Fuel reserve and grade are visible on the fuel board and at each machine | gap holds | gap: reserve is shown, but grade is invisible - the only grade surface is a winter-diesel badge on power assets, with no grade select, contamination state or machine-level grade (report; gate 8 proves fuelLotExitGate gates every outlet once a grade exists) [assertion: Error: expect(locator).toBeVisible() failed] |
| An outage shows which automation is at risk and whether the generator can cover it | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Fuel on hand') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Fuel on hand') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--99e2f-the-generator-can-cover-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--99e2f-the-generator-can-cover-it-/error-context.md) |
| A failed structure's contents are itemised as saved or lost | gap holds | gap: the structure detail lists the lots inside, but no failed-structure card itemises them as saved or lost when the bin heats or fails (report; gate 4 proves a failed bin raises Night spoilage on the stored lots engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| A fence failure reaches livestock escape and predation through the asset state | gap holds | gap: the fence is one asset row - no escape or predation consequence is carried from its state, because gates live on Security and predation on Animals with no shared state (report; gate 4 proves a failed enclosure feeds predation risk engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| Repair, cleanup, fuel and energy entries reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--23f1d-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--23f1d-concile-once-in-the-ledger-/error-context.md) |
| No raw structure id (`grain_bin_hopper`, `fuel_tank`), tool name or JSON appears on a… | gap holds | gap: structures are named in words, but their raw ids also print inline (row, detail and meter labels) outside any disclosure [assertion: Error: expect(locator).toBeVisible() failed] |
| Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Not published - no yard tank capacity\.\|Yard tank \d+ L/) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--74c72--reads-not-published-not-0-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--74c72--reads-not-published-not-0-/error-context.md) |
| The repair and fuel dialogs show the deal (cost, condition gain or exposure reduction,… | gap holds | gap: the board previews a delivery but has no Order diesel button - the commit path is the generic Order supplies verb elsewhere - and no fuel receipt with "Do another" (report; gate 7 prices the repair and flood protection recoveries) [assertion: Error: expect(locator).toBeVisible() failed] |
| The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--1231e-ad-reads-without-the-gauge-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-12--1231e-ad-reads-without-the-gauge-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `An outage shows which automation is at risk and whether the generator can cover it` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Fuel on hand') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Fuel on hand') resolved to 2 elements:.
- **New truth** - `Repair, cleanup, fuel and energy entries reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Not published - no yard tank capacity\.|Yard tank \d+ L/) · Expected: visible · Timeout: 20000ms.
- **New truth** - `The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Strict-mode ambiguity, not missing text, in 2 tests: `getByText('Fuel on hand')` matched 2 elements (the "Fuel reserve is an estimate…" paragraph and the `· Fuel on hand` span) and `getByText('Year boundary')` matched 2 (the heading and the "No carryover is reported yet…" paragraph).
- `getByText(/Not published - no yard tank capacity\.|Yard tank \d+ L/)` timed out after 20000ms even though the fuel board reads `Yard tank 1000 / 2000 L` - the regex only accepts a single number before `L`, not the current/capacity form.
- `axeClean` found one serious violation in the outage dialog: `color-contrast: Elements must meet minimum color contrast ratio thresholds`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The baseline: barn, shed, bin, fuel tank, water system and fence with condition and resale, protected-cultivation kinds, solar/wind/digester/generator power state and fuel reserve.
- Named limits: barn and shed square footage, 1,000 bu bin, 2,000 L tank, 40 ac fence, lay-up cover, installed automation kW.
- First effects: a storm-damaged roof, a reserve below the line, an outage that stops automation, a greenhouse climate fault.
- Compounding and spread: decay, spoilage, reserve depletion, outage hours, repair debt; a failed bin spoils grain, a leak reaches machines, an outage stops irrigation, cooling and milking, a broken fence lets livestock out.
- Year-boundary memory: condition, storm and flood stamps, spoilage, contamination, outage debt, fuel grade.
- First warnings with cause, ids, deadline and action: storm forecast, low reserve, leak, outage, fence gap.
- Recovery once and bounded: repair or rebuild, protect, clean up, refuel or correct grade, service the generator, replace.
- Buyer and ledger consequences: stored products downgraded or refused, structures sold distressed, and one reconciliation of repair, cleanup, fuel, energy, product sales, liabilities and NAV.
- Guided surfaces: Homestead structure cards, fuel board, power panel, climate card, incident center and market desk for stored lots.
- Manual structure/tank/energy pickers; AI cockpit with affected structures, fuel or power deltas and refused repair/refuel codes.
- Accessibility: keyboard path, icon-plus-text states, sq ft/bu/L/kW/%/$, reduced motion, tooltips, 360 px and axe-clean outage dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Structure condition, storm damage and flood protection | yes | partial | no | Storage desk (`storage-desk.tsx:91-151`, `:400-440`); security incidents (`security-desk.tsx:369-373`) |
| Structure resale and distress sale | partial | partial | no | Resale on security cards (`security-desk.tsx:331`, `:369`); `sell_structure` (`structures.ts:176`) |
| One structure ledger on the Homestead desk | no | no | no | Split across storage, security, equipment records and water asset watch |
| Fuel tank level, capacity, gauge and quote | yes | partial | no | Fuel card (`equipment-desk.tsx:817-930`); yard gauge (`:846-860`) |
| Delivery tiers and cost preview | yes | no | no | Ladder and review (`equipment-desk.tsx:874-932`); estimate (`:432-439`) |
| Fuel grade and contamination | no | no | no | Only a winter-diesel badge (`power-panel.tsx:112-114`) |
| Fuel commit path from the board | partial | partial | no | Refuel machine (`action-catalog.ts:1519-1526`); Order supplies (`:655-666`); generator refuel (`power-panel.tsx:145-147`) |
| Grid state, outage days, generator fuel and reserve | yes | partial | partial | `PowerSeamBlock` (`power-panel.tsx:124-266`); seam readout (`power-plan.ts:115-153`) |
| Load versus backup and paused automation | yes | partial | no | `power-panel.tsx:173-249`; `power-plan.ts:66-83` |
| Generator refuel and report outage verbs | partial | partial | no | Buttons only when actions are available (`power-panel.tsx:250-263`) |
| Storm protection comparison before an event | partial | partial | no | Flood-path card and protect verb (`security-desk.tsx:279-300`, `action-catalog.ts:1538-1546`); no storm compare |
| Incident center with deadline, loss and priced actions | yes | partial | partial | Incident card (`security-desk.tsx:157-278`); response recap (`disaster-desk.tsx:157-211`) |
| Bin contents, heating risk and prep freshness | yes | partial | no | `structureStatus` (`storage-desk.tsx:91-151`); bin badges (`:700-750`) |
| Greenhouse climate state and service | yes | partial | no | `greenhouseHouses` (`field-desk.tsx:293-341`); board (`:353-380`) |
| Fence, gates, perimeter and predator control | partial | partial | no | Gate access (`security-desk.tsx:589-640`); perimeter summary (`protocol.ts:2192-2198`) |
| Energy sites, condition and export settlement | yes | partial | no | Energy & export card (`water-desk.tsx:1282-1420`); `energySiteRows` (`water-plan.ts:1287-1335`) |

Legend: yes = surfaced and reachable; partial = some of it is shown or only in one mode; no = not surfaced in that mode.

## Gaps

- No Homestead structure ledger: the same barn appears as a generic record (`equipment-desk.tsx:1109`), a bin in Storage (`storage-desk.tsx:690`), an exposed asset in Security (`security-desk.tsx:144`) and a row in Water asset watch (`water-desk.tsx:1981`), with no one card carrying condition, resale, stamps and contents together.
- The fuel board reads well but cannot commit: no Order diesel button sits in the card (`equipment-desk.tsx:817-930`); the student must find the generic Order supplies verb (`action-catalog.ts:655-666`) or a machine Refuel (`:1519-1526`).
- Fuel grade is invisible: `PowerAsset.winterDiesel` is a badge (`power-panel.tsx:112-114`) but no grade select, contaminated-lot state or machine-level grade exists, despite the prompt's "correct the grade" recovery.
- Storm exposure is only priced after the fact: storm damage shows on the structure (`storage-desk.tsx:91-151`) and flood protection can be bought (`security-desk.tsx:279-300`), but no card compares forecast exposure with sandbag cost before the night.
- `InfrastructureDeskView.structures` carries `condition`, `resaleValueCents`, `stormDamagePct`, `floodProtected` and `cause` (`protocol.ts:2162-2171`), yet only Storage and Security consume slices of it; nothing renders the whole list.
- The bin card shows capacity, condition and risk flags (`storage-desk.tsx:700-750`) but not the lots inside or a saved/lost itemisation when a bin heats.
- Power reserve is shown in hours and nights (`power-panel.tsx:214-228`) while outage days sit in a separate line (`:167-171`); the comparison "reserve 8% vs outage day 2" is never made in one sentence.
- `get_bin_safety_status` (`infrastructure.ts:510`) and `get_structure_status` (`:477`) exist as tools but have no dedicated guided surface.
- Greenhouse climate is isolated in the Field desk (`field-desk.tsx:353-380`); a climate fault never appears beside power or structures.
- No year-boundary panel for condition, storm stamps, spoilage, outage debt or fuel grade.

## Proposed UX

- Homestead desk, first card: "Farmstead" - one row per structure with a condition ring, resale, storm/flood stamp, contents summary and one primary verb (Inspect, Repair, Protect, Sell). Keep the detail drawer for linked assets and history. Feed it from `InfrastructureDeskView.structures` (`protocol.ts:2162-2171`).
- Fuel board: header gauge with reserve line and grade chip, then a single "Order diesel" primary. The order dialog is bounded by tank headroom, defaults to the reserve line, previews litres x tier price + delivery fee, and shows cash before → after; it ends in a receipt with the settled litres and price (`equipment-desk.tsx:432-439` already computes the estimate).
- Storm card: forecast severity, each structure's exposure band, sandbag cost versus expected loss, and a "Protect" verb that reports what it saved. Reuse the incident/flood pattern (`security-desk.tsx:279-300`).
- Power panel: a load budget row - backup kW, installed automation kW, reserve hours, outage days remaining - plus a "Shed load" control with named groups and the order they shed (`power-panel.tsx:173-249`).
- Incidents: keep the strong card (`security-desk.tsx:157-278`) and add the response receipt (action taken, cost, score, loss avoided) so the student sees the outcome of a priced action.
- Bin card: a "Contents" disclosure with lots, moisture, temperature, heating risk and the itemised loss if it spoils (`storage-desk.tsx:91-151` plus lots).
- Greenhouse climate card: temperature and humidity against target, disease factor, and a "Service climate" verb beside the power state (`field-desk.tsx:293-380`).
- Fence card: enclosure head capacity, condition, predation band and the guardian or control installed, beside the gate list (`security-desk.tsx:589-640`).
- Keep the desks shallow: Farmstead (structures, fuel, power) is one desk with three collapsible cards; details open in a drawer, not another page.

## Data and server needs

- `InfrastructureDeskView` already carries `structures`, `binDustRisk`, `power`, `gates`, `perimeter`, `winterisation` and `automation` (`protocol.ts:2158-2242`). A typed Structures view can be consumed without engine changes.
- `InfrastructurePowerView` has `generatorKw`, `autoTransfer`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` (`protocol.ts:2072-2092`); the reserve-versus-outage sentence is a UI join of `generatorReserveHours` and `outageDaysRemaining`.
- Fuel grade and contamination need a typed `FuelDeskView` (grade, contaminated flag, per-machine grade, delivery quote); today the fuel card reads loose fields (`equipment-desk.tsx:432-439`).
- Existing tools: `refuel_generator` (`infrastructure.ts:759`), `protect_flood_assets` (`:847`), `get_bin_safety_status` (`:510`), `get_structure_status` (`:477`), `respond_to_incident` (`emergency-response.ts:47`), `get_grid_status` (`grid.ts:138`), `sell_power_export` (`diversification.ts:301`).
- Bin lot detail and saved/lost itemisation must come from the storage/market projection; the card currently has capacity and risk only (`storage-desk.tsx:400-440`).

## Accessibility

- Keyboard path: Homestead desk → structure row → verb → dialog → receipt; rows are buttons (`equipment-desk.tsx:1109-1125` is the pattern) and the power seam is a `dl` of text values (`power-panel.tsx:173-194`).
- Storm, outage, leak and grade states are icon plus words with numbers (`power-panel.tsx:160-171`), never a gauge alone; the reserve gauge is explicitly marked `estimate` (`:214-228`).
- Units are always shown: sq ft, bu, L, kW, h, % and $ (`power-panel.tsx:173-194`; `equipment-desk.tsx:913-932`).
- Reduced motion: the outage banner must not flash; the current panel has no animation, so the fallback is the default.
- 360 px: the power asset table (7 columns, `power-panel.tsx:394-431`) is the overflow risk; wrap it in a scroll region or switch to stacked rows.
- The refuel/outage buttons are `size="sm"` (`power-panel.tsx:252-261`); verify 44 px targets in the outage dialog.

## Player mental model and learnability

- **Prerequisites:** structures protect things; fuel runs machines; power runs automation; a storm and an outage can happen at once.
- **Likely misconception:** "the farm is safe between events." Slow condition decay and reserve draw should be visible every day, not only at failure (`storage-desk.tsx:91-151` shows condition; the fuel gauge shows reserve).
- **First success:** protecting a bin before a storm and keeping the grain sound (`security-desk.tsx:279-300` plus the bin card).
- **Teaching order:** inspect and condition → storm protection → fuel reserve and grade → outage and generator → greenhouse climate → fence and livestock → year boundary.
- **Safe practice:** practice mode; protection is priced before commit; an outage can be rehearsed by staging a shed-load plan.

## Usability risks

- **A structure is believed fine because it has not failed yet** - prevention: condition and storm stamps on the card with a threshold warning (`storage-desk.tsx:91-151`); recovery: repair before the event.
- **Contaminated fuel is spread by refuelling** - prevention: grade shown on the board and at each machine; recovery: quarantine the lot and clean the machines.
- **The generator is started without checking reserve** - prevention: reserve versus expected outage in one line (`power-panel.tsx:167-228`); recovery: shed load and refuel.
- **A repair is believed to restore the crop or livestock loss** - prevention: the receipt separates asset recovery from output loss; recovery: the loss stays in the journal for the year.
- **A missing tank gauge reads as empty or full** - prevention: "not published - no reading" with the reserve line drawn (`power-panel.tsx:133-143` is the honest pattern); recovery: an inspection fills it in.
- **The fuel board's numbers look settled** - prevention: keep the "engine settles the delivered price" note (`equipment-desk.tsx:927-929`) and label every estimate.

## Emotional experience and pacing

- **Before:** the settled feeling of a well-kept farmstead with many quiet clocks.
- **During:** a spike of attention in a storm or outage, then the satisfaction of a quick, competent fix.
- **After:** relief when contents survived; a sober reckoning when they did not, with the loss itemised.
- **Peak and ending:** the peak is a storm passing with barn, bin and fuel intact; the ending is the year-boundary condition and NAV. Remove panic: an outage is a checklist, not chaos.

## Juice and feedback moments

- **Storm passes protected** (level 3, milestone): structure cards settle with lower damage and the contents stay bright; reduced motion: final cards; sound: distant thunder fading, opt-in.
- **Power restored** (level 2): the outage banner clears and automation chips relight in order; reduced motion: final chips; sound: soft relay click, opt-in.
- **Fuel delivered** (level 2): the tank gauge rises to the settled litres and the reserve line clears; reduced motion: final gauge; sound: pump stop, opt-in.
- **Incident contained** (level 1-2): the deadline chip turns to "contained" and the loss-per-day line stops; no sound.

## Open questions

- How much energy should be numbers versus a simple on/off for a first-year student?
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
- [ ] No raw structure id (`grain_bin_hopper`, `fuel_tank`), tool name or JSON appears on a player surface.
- [ ] Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The repair and fuel dialogs show the deal before Confirm and end in a receipt with "Do another".
- [ ] The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve versus load reads without the gauge.

## Core dependencies (out of scope)

- Structure decay, storm and flood damage, spoilage, power, fuel burn, greenhouse climate and predation are engine models; the UI displays them.
- Condition, capacity, energy contracts, decommission liability and settlement are engine/catalog truth.
- Fuel grade and contamination need an engine field before the UI can show them; any value the engine does not publish keeps an honest unavailable state.
