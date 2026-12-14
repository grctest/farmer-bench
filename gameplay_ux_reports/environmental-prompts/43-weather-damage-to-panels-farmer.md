# Weather damage to panels - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - hail, derecho and blizzard really damage structures, infrastructure assets and uncovered machines with a NAV write-down, and condition is visible on the Storage and Water desks, but there is no Structures desk, damage report, repair dialog, storm outlook strip or hail swath list, and the write-down is legible only through the general NAV breakdown.

## What the prompt asks for

- See the estate at a glance: panel and building condition, energy capacity and asset value.
- Believe the storm: hail, derecho and blizzard occur with real intensity and are named when they hit.
- Trace the damage: a damaging event names the structure, the cause and what it lost.
- Feel the NAV consequence: the ledger shows the write-down instead of hiding it in a total.
- Make a real decision: repair quote against remaining value and capacity, with the replacement alternative beside it.
- Recover visibly: a repair restores capacity and value and the receipt reconciles the quote.
- Learn resilience: the season recap compares repaired, replaced and neglected assets.
- Guided Farm: Structures desk with asset list, storm outlook strip, hail swath overlay, damage report card, repair dialog and NAV ledger.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Estate condition, capacity and value at a glance | partial | partial | partial | Condition reaches the UI for storage structures (`src/_astro/src/components/game/storage-desk.tsx:320-355`) and water/infrastructure assets (`src/_astro/src/components/game/water-desk.tsx:366-372`); no Structures desk exists (`src/_astro/src/components/game/office-dialog.tsx:69-183`) |
| Named storm with real intensity | partial | partial | partial | Weather events drive structure damage (`src/farmbench/engine/events.ts:1183-1205`); the journal shows an event notice, not an estate-level storm card |
| Damage trace per asset and cause | partial | yes | partial | `applyStructureWeatherDamage` stamps `stormDamagePct`, `lastStormDamageDay` and `cause` (`src/farmbench/engine/infrastructure-assets.ts:1308-1418`); projected in the observation (`src/farmbench/engine/observe-views.ts:2276-2290`) and read by `get_structure_status` (`src/farmbench/tools/registry/infrastructure.ts:759-790`) |
| NAV write-down attributed to the storm | partial | partial | partial | Condition writes drive resale and NAV (`infrastructure-assets.ts:1349-1358`); NAV is shown as a bucket breakdown (`src/_astro/src/components/game/finance-desk.tsx:773-795`) with no event attribution |
| Repair versus replace decision with quote | no | partial | partial | `repair_structure` prices from the full-condition basis (`src/farmbench/tools/registry/machinery-repair.ts:500-620`) but requires a completed construct work order; it is not in the guided catalog (`src/_astro/src/game/action-catalog.ts` has only `repair_machine` at `:520-524`) |
| Repair receipt reconciles the quote | no | partial | partial | The tool posts the ledger entry and returns the gain (`machinery-repair.ts:617-650`); no receipt surface renders it |
| Season recap resilience | no | no | no | `buildSeasonRecap` has no asset-resilience section (`src/_astro/src/game/season-recap.ts`) |
| Hail swath overlay plus text list | no | no | no | Hail swath exists for crops (`src/farmbench/engine/weather.ts:1550-1618`; `src/farmbench/engine/observe-alerts.ts:1244-1252`) and for infrastructure assets inside `applyStructureWeatherDamage` (`infrastructure-assets.ts:1371-1385`); no overlay or list is rendered |
| Honest "no structural damage" statement | no | partial | no | The notice is only posted when something was damaged (`infrastructure-assets.ts:1430-1447`); a hail event with crop loss alone leaves no player-facing line |
| Accessibility: icon plus text, units, list equivalent, reduced motion | no | no | no | No estate-damage surface owns these |
| Empty state | no | n/a | n/a | No estate-damage surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Structures desk.** Structures appear piecemeal on Storage (`storage-desk.tsx:320`), Water (`water-desk.tsx:366`) and Equipment, and the Office tabs have no structures section (`office-dialog.tsx:69-183`).
- **The damage stamp is projected but not attributed.** `stormDamagePct` and `cause` are in the observation (`observe-views.ts:2276-2290`), yet the only surfaces that read structures do not show the cause or the lost value.
- **The storm outlook strip does not exist.** Weather is a forecast in the field stand card (`field-stand-card.tsx:69-150`) and the info desk; nothing maps the hazard band onto the estate.
- **The hail swath is engine-only.** Crop hail damage reaches a field alert (`observe-alerts.ts:1244`); structures and assets inside the swath are invisible on the map.
- **Repair is buried and gated.** `repair_structure` needs a completed loader construct order (`machinery-repair.ts:530-570`), and the Guided catalog offers only `repair_machine` (`action-catalog.ts:520-524`).
- **No damage report card.** The engine posts one notice line (`infrastructure-assets.ts:1440-1447`); nothing renders per-event what was and was not damaged.
- **NAV attribution is absent.** The write-down lands in a bucket total (`finance-desk.tsx:773-795`), so a storm drop looks like a market move.
- **Energy capacity loss is hidden.** A damaged solar structure derates metered kWh (`src/farmbench/engine/diversified-enterprises.ts:895-906`) and no card shows the capacity factor.
- **No season resilience summary.** Repaired, replaced and neglected assets are never compared (`season-recap.ts`).

## Proposed UX

- **Structures desk** (under Equipment or its own Office tab): one card per panel array, building or cold store with a condition bar, capacity, value and a damage pin. Sort by "most damaged" and "most valuable".
- **Storm outlook strip** at the top: the hazard band with its uncertainty, and a count of assets inside the swath. Selecting it filters the list.
- **Hail swath overlay** on the farm map with the assets inside it highlighted, plus a text list of the same assets for anyone who cannot read the map.
- **Damage report card** per event: the named event, each asset, the cause, capacity lost and value lost, and a plain line for what was and was not damaged.
- **Repair dialog:** quote, downtime, capacity restored, value restored, the crew that will do it, and the replacement price beside it. The confirm step repeats the cost.
- **NAV ledger tab:** each write-down and repair posting as its own line, tagged with the event and linked back to the asset.
- **Empty state:** "No structural damage this season. The next storm's outlook is on the weather strip - check the assets inside the swath first."
- **Primary flow:** read the outlook -> inspect the swath list -> open a damage report -> compare repair and replace -> confirm the repair -> read the receipt and the NAV line -> review the season.

## Data and server needs

- Type the infrastructure desk view; the asset list and winterisation are read as `unknown` records (`src/_elysia/app/src/protocol.ts` `DeskViews.infrastructure?: unknown`; `src/_astro/src/components/game/water-desk.tsx:350-372`).
- Expose the damage attribution already stamped on assets and structures: `stormDamagePct`, `cause`, `lastStormDamageDay` (`infrastructure-assets.ts:1308-1418`; `observe-views.ts:2276-2290`).
- Publish the write-down as a ledger line with the event id; `applyStructureWeatherDamage` already returns `writeDownCents` (`infrastructure-assets.ts:1315-1325`) but the event path discards it (`src/farmbench/engine/events.ts:1192-1199`).
- Add `repair_structure` and `get_structure_status` to the guided catalog, and provide the construct-order prerequisite in the same flow (`src/farmbench/tools/registry/infrastructure.ts:453-472`; `machinery-repair.ts:500-570`).
- Expose `energyCapacityFactor` per energy structure for the panel card (`src/farmbench/engine/diversified-enterprises.ts:121-127, 895-906`).
- A season recap needs asset condition history; the engine keeps only current condition and the accumulated storm stamp, so history is engine work.

## Accessibility

- Keyboard path: Structures desk -> asset list -> damage card -> repair dialog -> confirm, with focus restored to the asset on close.
- Damage is icon, text and number, never a red pin alone; the map has a list equivalent.
- Currency and capacity carry units and tabular figures; quotes and posted values are styled differently.
- Reduced motion: the storm overlay appears statically with a short highlight; no screen shake.
- Plain copy explains `capacity`, `NAV` and `write-down` on first use; NAV is in the glossary (`src/_astro/src/game/glossary.ts:224-231`) but the other two are not.

## Player mental model and learnability

- **Prerequisites:** structures produce capacity and hold value, and storms can damage both.
- **Likely misconception:** "NAV only changes when I buy or sell" - the damage card exists to show that a storm quietly lowers value, and the ledger shows the write-down as its own line.
- **First success:** repairing one hail-dented array and watching both the capacity bar and the NAV line recover.
- **Teaching order:** condition -> storm -> damage -> capacity -> NAV -> repair, introduced with a single small asset.
- **Safe practice:** a practice storm on a small asset; the repair is previewed and cancelable.

## Usability risks

- **Trust risk: a NAV drop is mistaken for a market move** - prevention: each write-down is attributed to an event on the ledger; recovery: the recap separates storm losses from price changes.
- **The repair quote is trusted but the posting differs** - prevention: quote before and receipt after with the same line items; recovery: open the receipt from the journal.
- **The hail swath is unreadable on the map** - prevention: a text list of affected assets beside the overlay; recovery: the asset list filter "in swath".
- **Capacity and value are confused** - prevention: two labelled figures with units on every asset card; recovery: the repair dialog shows what each fix restores.

## Emotional experience and pacing

- **Before:** pride in a built estate and mild storm-season watchfulness.
- **During:** the storm passes, then focused inspection - sorting, reading, comparing.
- **After:** resolve: repaired, replaced, or accepted with the risk named.
- **Peak and ending:** the peak is the repair receipt restoring capacity and NAV together; the ending is the season resilience summary. Remove mystery deductions - every loss names its storm.

## Juice and feedback moments

- **Storm hits the estate** (level 2): damage pins appear with a single grounded rumble and the asset list re-sorts; reduced motion: static pins and list; sound: a distant storm bed, opt-in.
- **Repair completes** (level 3): the condition bar fills to the settled value and the NAV line ticks up; reduced motion: final values; sound: one warm mechanical finish, opt-in.
- **NAV write-down posts** (level 2): the ledger line lands with the event tag and the total counts down; reduced motion: final total; sound: none.

## Open questions

- Is insurance a player-facing choice, and if so how is a claim shown without implying the engine has one?
- How granular should asset condition be before the estate becomes a spreadsheet?
- Should a storm ever be survivable with zero damage, to keep hope in the loop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Asset condition, capacity and value are visible before the next storm.
- [ ] A damage event names its cause, asset, capacity lost and value lost.
- [ ] A repair previews cost, downtime and what it restores, and its receipt reconciles.
- [ ] The hail swath can be read as a list, not only a map.
- [ ] An event with no registered structural damage says so plainly.

## Core dependencies (out of scope)

- Extreme calibration and storm event generation are engine-owned (`src/farmbench/engine/weather.ts`; `src/farmbench/engine/events.ts:432-445`); the UI shows the band and the named event.
- Hail damage, event settlement, structure condition and NAV write-downs are engine authority (`src/farmbench/engine/infrastructure-assets.ts:1308-1540`); the UI attributes and displays them.
- Whether a hail swath reaches panels as well as crops is engine work; until it does, the UI must not imply a panel was hit.
- Repair pricing and posting are engine-owned (`machinery-repair.ts:500-650`); the UI reconciles the quote against the receipt.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Structures desk.** Structures appear piecemeal on Storage (`storage-desk.tsx:320`), Water (`water-desk.tsx:366`) and Equipment, and the Office tabs have no structures section (`office-dialog.tsx:69-183`).
  - **The damage stamp is projected but not attributed.** `stormDamagePct` and `cause` are in the observation (`observe-views.ts:2276-2290`), yet the only surfaces that read structures do not show the cause or the lost value.
  - **The storm outlook strip does not exist.** Weather is a forecast in the field stand card (`field-stand-card.tsx:69-150`) and the info desk; nothing maps the hazard band onto the estate.
  - **The hail swath is engine-only.** Crop hail damage reaches a field alert (`observe-alerts.ts:1244`); structures and assets inside the swath are invisible on the map.
  - **Repair is buried and gated.** `repair_structure` needs a completed loader construct order (`machinery-repair.ts:530-570`), and the Guided catalog offers only `repair_machine` (`action-catalog.ts:520-524`).
  - **No damage report card.** The engine posts one notice line (`infrastructure-assets.ts:1440-1447`); nothing renders per-event what was and was not damaged.
  - **NAV attribution is absent.** The write-down lands in a bucket total (`finance-desk.tsx:773-795`), so a storm drop looks like a market move.
  - **Energy capacity loss is hidden.** A damaged solar structure derates metered kWh (`src/farmbench/engine/diversified-enterprises.ts:895-906`) and no card shows the capacity factor.
  - **No season resilience summary.** Repaired, replaced and neglected assets are never compared (`season-recap.ts`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
