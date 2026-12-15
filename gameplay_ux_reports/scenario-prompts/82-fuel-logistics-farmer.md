# Fuel-logistics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/82-fuel-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk already draws an honest yard gauge, tier ladder, delivery estimate and machine reserve list from published engine values, but there is no Fuel desk, delivery queue, burn ledger or season fuel report, the yard-delivery path is unreachable from the form (machine is required), and the tier ladder never shows the resulting unit price per break.

## What the prompt asks for

- See the whole fuel picture: machine tanks, usable fuel above reserve, yard diesel, pending deliveries, burn demand, work windows and shocks.
- Buy on the tier: the 500 L and 1,000 L breaks, the delivery fee and one honest unit price.
- Respect the limits: the 2,000 L yard capacity, machine tank capacity, the 5 L unreachable reserve and any yard reserve floor.
- Time delivery for the next morning, and know when the pump premium beats waiting.
- Account for burn: weight uplift, terrain and calibration change consumption; a dry tank pauses work.
- Survive shocks with inventory, without paying for fuel never received.
- A Fuel desk, yard gauge, machine list, price board, refuel dialog, delivery queue, shock banner, burn ledger, season report and suggestions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fuel board with yard gauge and capacity | partial | partial | partial | Fuel card `equipment-desk.tsx:859-901`; `FuelDeskView` `protocol.ts:2917-2940` |
| Machine tanks, usable fuel and reserve | yes | partial | partial | machine list `equipment-desk.tsx:986-1015`; `FuelMachineView` `protocol.ts:2936-2944` |
| Tier ladder with unit price per break | partial | partial | partial | ladder rows `equipment-desk.tsx:921-943` show litres and % off only; tiers `fuel-pricing.ts:15-19` |
| One price basis across surfaces | partial | partial | partial | quote `equipment-desk.tsx:872-879`; delivery fee and pump premium `:944-952`; pricing `fuel-pricing.ts:21-56` |
| Delivery queue and arrival state | no | no | no | no component; deliveries are next-morning engine state (`machinery-logistics.ts:890, 1370`) |
| Refuel preview with tank after and cash after | partial | partial | partial | delivery review `equipment-desk.tsx:954-981`; generic dry run `action-dialog.tsx:420-500` |
| Burn ledger reconciling tank movement | no | no | no | only a rated L/h from the dealer catalog `equipment-desk.tsx:487-502, 1002-1004` |
| Shock banner with window and cover | partial | partial | partial | diesel move text `equipment-desk.tsx:902-919`; shock rows on `market-desk.tsx:874-905` |
| Season fuel report | no | no | no | no fuel rows in the season recap |
| "No fuel tank" machine labelled | no | partial | partial | refuel refuses with `POWER_UNIT_REQUIRED` `machinery-logistics.ts:920-930`; no row in the list |
| Dry-tank recovery resumes the same order | yes | partial | partial | paused order rows `equipment-desk.tsx:1016-1069`; refuel button `:1046-1065` |
| Empty state that teaches | partial | n/a | n/a | yard-empty sentence `equipment-desk.tsx:1071-1077`; no first-load guidance |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- Fuel is a card inside the Equipment desk (`equipment-desk.tsx:859`), not a Fuel desk the player can enter from the farmstead map.
- The gauge shows on-hand litres and capacity (`equipment-desk.tsx:886-901`) but not incoming litres, although the engine tracks the next-morning delivery.
- There is no delivery queue: scheduled, in-transit and delivered loads with ETA, prepaid amount and state are not rendered anywhere, and `FuelDeskView` carries no deliveries (`protocol.ts:2917-2940`).
- The refuel action requires `machineId` (`action-fields.ts:459`), so the yard-restock path the engine supports without a machine (`machinery-logistics.ts:890, 1370`) cannot be reached from the dashboard form.
- The tier ladder shows `500 L+ · 2% off` but not the resulting `$/L` at each break, and it highlights the tier for the current headroom rather than the tier the player is choosing (`equipment-desk.tsx:921-943`).
- The delivery review is one estimated total (`About $X at the N% tier; the engine settles the delivered price`, `equipment-desk.tsx:971-977`); there is no itemized `litres x unit price + fee = total` and no cash-after line.
- There is no burn ledger. Rated L/h comes from the dealer catalog (`equipment-desk.tsx:487-502`), not from work-order hours and litres, so tank movement cannot be reconciled.
- There is no season fuel report or fuel suggestion card; the long view the prompt asks for does not exist.
- The shock rows live on the Market desk (`market-desk.tsx:874-905`) while the fuel card can only say the shock/macro split is not published (`equipment-desk.tsx:915-919`); there is no fuel-side banner with inventory cover.
- `fuelLadder` is defined (`input-plan.ts:1194-1250`) and rendered nowhere.
- A machine with no tank is refused at refuel time (`machinery-logistics.ts:920-930`) rather than listed as "no fuel tank" in the machine list.
- A caller grade on a yard draw is echoed as ignored (`machinery-logistics.ts:850-867`), and the dialog does not disclose that before submit.
- Glossary entries exist for a generic reserve (`glossary.ts:831-837`) but not for "tier" or "rationing", which the prompt asks to explain on first use.

## Proposed UX

- **Fuel desk (one card reachable from Equipment):** a yard gauge with on-hand, incoming and capacity; a reserve line; a burn forecast in L/day; the next delivery; a shock badge. Two primary verbs: Order diesel and Fill a machine.
- **Yard gauge:** 2,000 L, incoming litres ghosted above the fill, the reserve shaded, and a fill slider capped at safe headroom with `400 L of space` written out.
- **Price board:** a three-row table - pump, delivered 500 L, delivered 1,000 L - each with `$/L`, fee and effective total; the row the current order sits in is marked in words.
- **Refuel dialog:** a receipt-style preview - litres, unit price, tier discount, delivery fee, total, tank after, cash after. Winter grade shows where the grade comes from or is marked ignored.
- **Delivery queue:** rows with load id, litres, ETA, prepaid amount and state (scheduled / in transit / delivered / rationed), plus a "merged, not doubled" note for a duplicate order.
- **Burn ledger:** work order, machine, hours, litres, uplift and cost, with a total that reconciles to tank movement.
- **Shock banner:** multiplier, rationing limit, remaining window and inventory cover, linking to the Market desk row that owns the shock.
- **Primary flow:** Fuel desk -> gauge -> Order -> preview -> confirm -> queue row -> morning delivery -> gauge and ledger update.
- **Progressive disclosure:** one desk with the gauge and two verbs; the queue, ledger and season report are tabs behind it, not stacked panels.

## Data and server needs

- Extend `FuelDeskView` (`protocol.ts:2917-2940`) with incoming litres, pending deliveries (id, litres, ETA, prepaid cents, state), burn forecast and any yard reserve floor; the engine already computes the delivered litres and cost (`machinery-logistics.ts:1370-1450`).
- Make `machineId` optional in the refuel input plan (`action-fields.ts:459`) so the yard-restock path is reachable, and keep `litres` clamped to usable headroom.
- Return the same fields to the dry-run preview that the refuel settlement returns (`machinery-logistics.ts:1430-1450`) so the dialog can itemize the price.
- Reuse the supply-shock rows already shown on the Market desk (`market-desk.tsx:874-905`) in the fuel view.
- A burn-per-work-order projection is needed to reconcile litres; if the engine does not publish it, the desk must say so like the other not-published notes.

## Accessibility

- Keyboard: map -> Fuel desk -> yard or machine row -> dialog -> confirm; focus trapped and restored.
- Reserve, shock and rationing carry an icon and a word, never colour alone (`equipment-desk.tsx:880-884` already pairs a badge with text).
- Units always with tabular figures: L, $/L, hours and percent.
- The burn ledger is a table with a text summary; the gauge has a numeric text equivalent ("1,240 of 2,000 L").
- Reduced motion removes the gauge fill animation while the settled litres remain; sound is opt-in.
- 360 px: the board and dialog fit one column; the tier table scrolls inside itself rather than the page; 44 px stepper and confirm targets; axe has no serious/critical violations on the board and in the dialog.

## Player mental model and learnability

- **Prerequisites:** engines burn fuel; tanks have a size; prices differ by where you buy.
- **Likely misconception:** a litre is a litre - that pump, delivered and burned prices are the same. The price board must name each basis and the burn ledger must reconcile.
- **First success:** filling the yard tank across a tier break and starting a work window with fuel to spare.
- **Teaching order:** read the gauge -> fill a machine -> buy a yard load -> time a delivery -> watch burn -> survive a shock.
- **Safe practice:** practice mode with a small tank; every order is previewed; a dry tank pauses work rather than destroying it.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge, dialog and work-order cost; recovery: a basis toggle.
- **The reserve is assumed usable** - prevention: the gauge shades the reserve and the fill control stops at the usable line; recovery: the dry-order warning explains it.
- **A partial delivery is read as full** - prevention: the queue row says "60% delivered" and the cash line matches; recovery: reorder the remainder.
- **A shock price is assumed permanent** - prevention: the banner shows the window and inventory cover; recovery: the trend view shows reversion.
- **A tank reading of "0 L" is shown when the engine has not measured it** - prevention: the gauge distinguishes empty from not measured with words; recovery: the next status read fills it.
- **The Order button is disabled with no visible reason** (no cash, tank full, no machine) - prevention: the reason is written under the button; recovery: the line links to the fix (sell a lot, fill a machine, pick another).

## Emotional experience and pacing

- **Before:** stewardship and a touch of worry - the fleet depends on this.
- **During:** calm arithmetic - litres, tiers, windows.
- **After:** relief when the delivery lands and the window starts.
- **Peak and ending:** the peak is a dry-tank recovery that saves a work window; the ending is the season fuel report. Remove busywork: the gauge and ladder should make each decision quick.

## Juice and feedback moments

- **Yard tank fills** (level 2): the gauge rises to the delivered litres and the tier label settles; reduced motion: final level; sound: a quiet pump stop, opt-in.
- **Delivery arrives** (level 2): the queue row flips to delivered and the prepaid line converts; reduced motion: static row; sound: a low truck-door thunk, opt-in.
- **Tier break reached** (level 1): the ladder row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Dry-tank recovery** (level 3): the paused work order resumes and the burn ledger resumes from the same hours; reduced motion: final state; sound: a warm engine catch, opt-in.

## Open questions

- Should the yard reserve floor be a hard rule, a soft warning, or a player-set preference?
- Is a delivery fee best shown per load or folded into `$/L`?
- How much burn detail (uplift, terrain, calibration) is teachable before it is noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across purchase, tank and work-order cost.
- [ ] The yard gauge shows capacity and incoming litres, and the machine reserve is labelled; a yard floor appears only if enforced.
- [ ] The tier ladder shows the unit price at each break and the delivery fee.
- [ ] A machine with no fuel tank is labelled, not silently exempt.
- [ ] A delivery posts once and the tank matches the delivered litres, including a partial load.
- [ ] A dry tank pauses work and recovery resumes the same order.
- [ ] Any value the engine does not publish - a future price, a shock end date - shows an honest unavailable state.
- [ ] No raw tool name, JSON or product id appears on the fuel board or in the refuel dialog; every litre figure carries its unit and every price its basis.
- [ ] Litres are bounded by usable headroom with a default, grade defaults to the season, and the slider stops at the safe maximum with the reason stated.
- [ ] The dialog shows current tank, incoming litres and cash before the order beside the new choice, and the deal - unit price, fee, total, tank after, cash after - before commitment.
- [ ] Every order ends in a receipt with ordered versus delivered litres and `Do another`; a partial delivery reconciles its cash line.
- [ ] Empty and not-measured tank states are worded differently; neither renders as a silent zero.
- [ ] The board and dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: an order larger than the tank headroom is clamped with the reason, and a rationed delivery posts cash for delivered litres only.

## Core dependencies (out of scope)

- Fuel pricing, discount tiers, delivery cost, supply shocks and rationing are engine models (`fuel-pricing.ts`, supply shocks); the UI displays their outputs.
- Tank capacities, reserve, burn, uplift and dry-order pausing are engine rules.
- Prepaid expense, cash, inventory lots and NAV are engine authority.
- If the engine does not publish a future price or a shock duration, the UI shows an honest unavailable state rather than a forecast.
