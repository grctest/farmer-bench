# Weather damage to panels, buildings and the cold store - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree does publish structure condition and storm damage: the Security desk lists exposed structures with a cold-store badge, protection state, resale value and "storm damage N%" (`src/_astro/src/components/game/security-desk.tsx:344-374`), the Storage desk marks structures with storm damage and status words (`src/_astro/src/components/game/storage-desk.tsx:97-150`, `:421-423`, `:720-732`), the Water desk renders a structure-condition gauge on each energy site (`src/_astro/src/components/game/water-desk.tsx:1311-1327`), and NAV has a breakdown panel (`src/_astro/src/components/game/finance-desk.tsx:1432-1453`). There is no estate-wide Structures desk, no per-event damage report naming cause/capacity/value lost, no hail swath overlay or list, no NAV write-down line attributed to a storm, and no repair-or-replace dialog; `repair_structure` appears only as an action-family tag in Manual (`src/_astro/src/components/play/holdings-card.tsx:153`).

## What the prompt asks for

- An estate list of panel arrays, buildings and cold stores with condition, energy capacity and asset value.
- Named hail, derecho and blizzard events with intensity, arriving as real weather.
- A damage report per event naming the structure, the cause, capacity lost and value lost.
- A NAV consequence shown as its own write-down line, not folded into a total.
- A repair-or-replace decision: quote against remaining value and capacity with the replacement price beside it.
- A repair receipt that reconciles quote, capacity restored and NAV posting.
- A season recap comparing repaired, replaced and neglected assets.
- A storm outlook band and a hail swath overlay with a text list of assets inside it.
- Honest empty and unavailable states, including "no structural damage recorded" and "Value unavailable".
- Pickers for assets and crew with context and disabled reasons; an expired quote disables Confirm and offers Re-quote.
- Accessibility: icon + text + number damage, units, reduced motion, 360 px single column, axe-clean, focus return.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card, fact row or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Estate list with condition and value | partial | partial | partial | Security desk shows resale value and storm damage for cold stores/flood-exposed structures (`security-desk.tsx:344-374`); Water desk shows energy-site condition (`water-desk.tsx:1311-1327`) |
| Panel capacity per asset | partial | partial | no | Energy sites show `capacityKw`, but not as a panel-specific estate row (`water-desk.tsx:1329-1335`) |
| Named storm event | partial | partial | partial | Disaster desk event cards name events and severity (`disaster-desk.tsx:67-155`), not hail/derecho/blizzard damage |
| Storm outlook band | no | no | no | Weather strip has heat-dome and spike bands, no storm/hail band (`weather-strip.tsx:96-147`) |
| Damage report with cause and losses | no | no | no | Structures carry a `cause` and `stormDamagePct`, but no per-event card (`protocol.ts:2296-2306`; `security-desk.tsx:372-374`) |
| Capacity + value shown separately | partial | partial | no | Value and condition on one row; capacity lives on energy sites (`water-desk.tsx:1329-1353`) |
| NAV write-down as its own line | no | partial | partial | NAV total and residual breakdown only (`finance-desk.tsx:1117`, `:1432-1453`) |
| Repair quote before commit | no | partial | no | No guided repair dialog; `repair_structure` is only an action-family tag (`holdings-card.tsx:153`) |
| Repair receipt reconciling quote | no | partial | no | Generic receipt stage exists but no capacity/NAV lines (`action-dialog.tsx:1043-1082`) |
| Hail swath map + list | no | no | no | Farm board draws field, herd, building and apiary cards with no weather overlay (`farm-board.tsx:476-581`) |
| "No structural damage" statement | no | no | no | No damage card exists to state it; storage status only flags damage when present (`storage-desk.tsx:421-423`) |
| Replace alternative beside quote | no | no | no | No replacement price on any structure surface |
| Season resilience comparison | no | no | no | Recap weather block is rain, gap and regime (`season-recap.ts:393-432`) |
| Empty state / unavailable value | partial | partial | no | Storage/energy empty copy exists; no "Value unavailable" on a structure card (`water-desk.tsx:1290-1294`; `security-desk.tsx:399-407`) |

## Gaps

- **No estate view.** Structure facts are scattered across Security, Storage and Water desks; no single list sorts by most damaged or most valuable (`security-desk.tsx:344-374`; `water-desk.tsx:1282-1366`).
- **No per-event attribution.** `cause` and `stormDamagePct` are published on structures but never joined into a damage card that names the storm and what was lost (`protocol.ts:2296-2306`; `security-desk.tsx:372-374`).
- **No storm outlook.** The weather strip's bands are heat dome, heat spike and rain run, not hail/wind intensity (`weather-strip.tsx:96-147`).
- **NAV hides the write-down.** NAV is a chip and a residual breakdown with no storm line (`finance-desk.tsx:1117`, `:1432-1453`).
- **No repair deal.** The generic action dialog can run a tool with a preview, but no structure picker, quote, downtime, restored capacity/value or replacement price is staged (`action-dialog.tsx:115`, `:476-506`; `holdings-card.tsx:153`).
- **No swath.** The farm board has building capacity and condition in titles but no spatial hazard layer or text list of assets in a swath (`farm-board.tsx:293-355`, `:476-581`).
- **Crops-vs-estate ambiguity is unstated.** No surface says "hail was registered on fields but no structure damage was recorded."
- **No resilience learning.** The recap has no repaired/replaced/neglected comparison (`season-recap.ts:393-432`).
- **Raw ids and no unavailable value.** Structure rows print `structure.id` in monospace, and no card says "Value unavailable" when the engine has no resale value (`security-desk.tsx:349`, `:370`; `entity-options.ts:377`).

## Proposed UX

- **Estate panel on the Water desk's Infrastructure tab** (reuse, do not add a desk): one card per panel array, building and cold store with condition gauge, capacity (kW or storage units) and value, grouped by "damaged / at full condition" and sortable by most damaged or most valuable. Reuse `StatusCard`, `MetricGauge` and `NotPublished` (`game-ui.tsx:138`, `:213`, `:624`).
- **Storm outlook on the Weather strip** as a band with uncertainty, stating which assets lie in a predicted swath; keep all effects inside the strip, never full-screen.
- **Damage report card in the Disaster desk** reusing `DisasterEventCard`'s status-card idiom (`disaster-desk.tsx:67-155`): event name, cause, asset, capacity lost and value lost. If no structure was hit, say so plainly and keep the field-hail line separate.
- **Hail swath as list first.** Add a text list of affected assets beside the farm board; each row is the same information a highlighted tile would carry, satisfying the non-visual path (`farm-board.tsx:476-581`).
- **Repair flow through the action dialog.** Asset picker with condition/capacity/value context, crew picker grouped available/busy/off-shift with disabled reasons, and a Review block with quote, downtime, capacity restored, value restored and replacement price side by side. An expired quote disables Confirm with a Re-quote button. The **receipt stage** keeps quote vs posted, capacity and NAV lines, and a link to the journal (`action-dialog.tsx:115`, `:1043-1082`).
- **NAV ledger.** Add a write-down line per event on the existing NAV breakdown panel, with a link back to the asset (`finance-desk.tsx:1432-1453`).
- **Season recap.** Add a resilience block comparing repaired, replaced and neglected assets using only settled outcomes (`season-recap.ts:393-432`).
- **Empty/unavailable states.** "No structural damage this season - check the assets in the storm outlook swath first"; "Value unavailable - the engine has no resale value for this asset", keeping the capacity figure.
- **Reused building blocks:** the **action dialog** stages the repair quote and receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds cost and downtime fields with units (`schema-form.tsx:441-455`); **entity pickers** group available and busy crew with disabled reasons (`entity-options.ts:124-125`, `:127-136`); the **farm map** carries the swath with a matching text list (`farm-board.tsx:476-581`); the **Disaster desk** hosts damage cards (`disaster-desk.tsx:67-155`); the **finance desk** NAV breakdown hosts write-down lines (`finance-desk.tsx:1432-1453`); the **season recap** closes the resilience story (`season-recap.ts:393-432`).

## Data and server needs

- A per-asset estate projection with asset kind, condition, energy/storage capacity and resale value; structures currently publish condition, resale value, storm damage and cause but no capacity (`protocol.ts:2296-2306`).
- A per-event damage record: event name, cause, asset id, capacity lost, value lost, and a flag distinguishing crop-only events.
- A storm outlook band with uncertainty and a swath footprint list.
- Repair quote with expiry, downtime, capacity restored, value restored and a replacement price; no such projection reaches the client (`holdings-card.tsx:153`).
- NAV write-down postings attributed to an event, so the ledger can show its own line (`finance-desk.tsx:1432-1453`).
- Redaction/privacy: contractor and neighbour identities stay behind the desk; show asset kind, location and numbers. Replace id-bearing labels with names + metadata (`entity-options.ts:377`, `:454`).

## Accessibility

- Keyboard path: estate list → storm outlook → damage card → repair dialog → receipt, with focus restored to the asset on close; shared dialog traps focus and handles Escape before receipt (`action-dialog.tsx:264-285`).
- Damage is icon + text + number, never a red pin alone; swath has a list equivalent (`farm-board.tsx:476-581`).
- Currency and capacity carry units and tabular figures; estimates styled differently from posted values (`game-ui.tsx:233`).
- Reduced motion: swath appears statically with a short highlight; no screen shake; receipt announced as a live region.
- Plain copy for capacity, NAV and write-down on first use; accessible names match visible badges (e.g. "condition 42 percent, damaged").
- At 360 px the asset list is one column with condition/capacity/value stacked under the name, no horizontal overflow, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** structures produce capacity and hold value; storms can damage both.
- **Likely misconception:** "NAV only changes when I buy or sell." The damage card and NAV write-down line make a storm's value loss visible.
- **First success:** repairing one hail-dented array and watching both the capacity bar and the NAV line recover.
- **Teaching order:** condition → storm → damage → capacity → NAV → repair → replace.
- **Safe practice:** a practice storm on one small asset; repair previewed and cancelable before Confirm.

## Usability risks

- **NAV drop mistaken for a market move** - prevention: each write-down attributed to an event; recovery: recap separates storm losses from price changes.
- **Quote trusted but posting differs** - prevention: quote before, receipt after, same line items; recovery: open the receipt from the journal.
- **Swath unreadable on the map** - prevention: text list beside the overlay; recovery: asset filter "in swath".
- **Capacity and value confused** - prevention: two labelled figures with units on every card; recovery: dialog shows what each fix restores.
- **Absent value read as zero** - prevention: "Value unavailable" with reason and NAV marks the asset excluded; recovery: capacity still stands.
- **Trust risk: storm damage percent looks exact** - prevention: name the event and basis; recovery: damage card explains the band it came from.
- **Expired quote disables Confirm with no reason** - prevention: "quote expired - re-quote" on the button and in the review block; recovery: Re-quote keeps the old price for comparison.

## Emotional experience and pacing

- **Before:** pride in a built estate and mild storm-season watchfulness.
- **During:** focused inspection after the storm — sorting, reading, comparing.
- **After:** resolve: repaired, replaced or accepted with the risk named.
- **Peak and ending:** the repair receipt restoring capacity and NAV together; the season resilience summary. Remove mystery deductions — every loss names its storm.

## Juice and feedback moments

- **Storm hits the estate** (level 2): damage pins appear with one grounded rumble and the asset list re-sorts; reduced motion: static pins/list; sound: distant storm bed, opt-in.
- **Repair completes** (level 3): condition bar fills to the settled value and the NAV line ticks up; reduced motion: final values; sound: one warm mechanical finish, opt-in.
- **NAV write-down posts** (level 2): the ledger line lands with its event tag and the total counts down; reduced motion: final total; sound: none.

## Open questions

- Is insurance a player-facing choice, and how is a claim shown without implying the engine has one?
- How granular should asset condition be before the estate becomes a spreadsheet?
- Should a storm ever be survivable with zero damage, to keep hope in the loop?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Asset condition, capacity and value are visible before the next storm.
- [ ] A damage event names its cause, asset, capacity lost and value lost.
- [ ] A repair previews cost, downtime and restored capacity/value and its receipt reconciles.
- [ ] The hail swath can be read as a list, not only a map.
- [ ] An event with no registered structural damage says so plainly.
- [ ] No raw tool name, JSON or asset id appears; the repair dialog shows the deal before Confirm.
- [ ] Capacity, value and currency are unit-labelled; an unpublished value is "unavailable", never a guess.
- [ ] Asset and crew pickers carry context and disabled reasons; an expired quote offers Re-quote.
- [ ] Asset list and repair dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: a repair raises capacity and NAV by the posted amounts and the swath list matches the map.

## Core dependencies (out of scope)

- Extreme calibration and storm-event generation are engine-owned; the UI shows the band and the named event.
- Hail damage, event settlement, structure condition and NAV write-downs are engine authority; the UI attributes and displays them.
- Whether a swath reaches panels as well as crops is engine work; until it does, the UI must not imply a panel was hit.
- Repair pricing, expiry and posting are engine-owned; the UI reconciles quote against receipt.
- Publishing capacity per asset, per-event damage and attributed NAV postings is engine/observation work.
