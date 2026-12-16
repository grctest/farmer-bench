# Weather damage to panels, buildings and the cold store - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Storm damage is settled on structures and published as condition, storm-damage percent and resale value with a repair tool, but there is no Structures desk, no per-event damage report, no hail swath, no NAV write-down attribution and no repair-or-replace dialog - and solar panels are not modelled as assets at all.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/43-weather-damage-to-panels-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Asset condition, capacity and value are visible before the next storm | gap holds | gap: there is no Structures desk; the Equipment desk shows machine condition but no per-asset capacity and value list, and no storm outlook strip - WD-07 adds that the structure status row carries no field, technology or linked site and always advertises repair_structure [assertion: Error: expect(locator).toBeVisible() failed] |
| A damage event names its cause, asset, capacity lost and value lost | gap holds | gap: there is no damage report card; no hail, derecho or blizzard event is named with an asset and its capacity and value losses - WD-01 has every structure take the full regional severity of every event, WD-02 double-damages structures on fire, and WD-03 keeps the calibrated severity bands out of the damage [assertion: Error: expect(locator).toBeVisible() failed] |
| A repair previews cost, downtime and what it restores, and its receipt reconciles | gap holds | gap: there is no repair dialog for structures; the machine-care flow lists costs but no structure repair restores capacity or value with a reconciling receipt - WD-04 requires a completed loader construct order before any repair, with no insurance path [assertion: Error: expect(locator).toBeVisible() failed] |
| The hail swath can be read as a list, not only a map | gap holds | gap: there is no hail swath overlay and no text list of the assets inside it - WD-01 shows the swath is only applied to crops and field-linked infrastructure assets, never to structures or energy installations [assertion: Error: expect(locator).toBeVisible() failed] |
| An event with no registered structural damage says so plainly | gap holds | gap: no damage event card exists to state that crops were hit but no structure damage was recorded; WD-01 also makes that statement untrue today, since every structure takes damage from every storm event [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or asset id appears on a player surface; the repair dialog shows… | gap holds | gap: machine rows print raw record ids in monospace, and no structure repair dialog exists to show a quote, downtime or restored capacity/value with a receipt - WD-07 has the status always advertise repair_structure even when WD-04 preconditions block it [assertion: Error: expect(locator).toBeVisible() failed] |
| Capacity, value and currency are unit-labelled with tabular figures, the storm outlook… | gap holds | gap: there is no storm outlook band and no asset value readout; no structure card marks an unpublished value as unavailable - WD-06 has the declared extreme triggers aspirational against provisional live bands, and WD-08 lets settlement assume a pristine structure when its record is missing [assertion: Error: expect(locator).toBeVisible() failed] |
| The asset and crew pickers carry context and disabled reasons, and an expired quote is… | gap holds | gap: there is no structure asset picker or repair crew picker, so no context, disabled reason or expired-quote re-quote path is shown; WD-04 keeps the loader construct-order precondition out of the status too [assertion: Error: expect(locator).toBeVisible() failed] |
| The asset list and repair dialog have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-43-w-5a30f-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-43-w-5a30f-erious-critical-violations-/error-context.md) |
| A test names the behaviour: a repair raises capacity and NAV by the posted amounts, and… | gap holds | gap: no structure repair posts capacity or NAV, and no hail swath list can be compared with map highlights; WD-09 shows the persona counterfactual only varies power availability and an electricity lot, and WD-01 means siting makes no difference to hail exposure [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The asset list and repair dialog have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.

<!-- test-run-evidence:end -->

## What the prompt asks for

- An estate view: every panel array, building and cold store with condition, capacity and asset value.
- Named storms - hail, derecho, blizzard - with intensity, so the event feels real when it lands.
- A damage report that names the structure, the cause and what it lost in capacity and value.
- The NAV consequence shown as its own write-down line, not folded into a total.
- A genuine repair-or-replace decision: quote against remaining value and capacity, with the replacement price beside it.
- Visible recovery: a repair restores capacity and value, and the receipt reconciles the quote.
- Resilience learning: the season recap compares repaired, replaced and neglected assets.
- An honest empty state and honest unavailable values ("Value unavailable", never a guessed NAV).
- A hail swath readable as a list, not only a map, and no dent drawn on an asset the engine did not damage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Asset list with condition and value | partial | partial | partial | Structures are projected with condition, resale value, storm damage and cold-store flag (`observe-views.ts:2840-2860`; `protocol.ts:2127-2140`), but only grain-storage structures render them (`storage-desk.tsx:700-745`) and the Security desk shows flood-path structures only (`security-desk.tsx:343-377`) |
| Named storm event with cause | partial | partial | partial | Storm kinds are catalogued (`infrastructure-assets.ts:115-118`) and the structure keeps `cause` (`observe-views.ts:2856`); the Disaster desk lists the event by name and severity (`disaster-desk.tsx:66-155`), with no storm outlook strip |
| Damage attribution per event | no | partial | partial | Hail swath intensity is applied to assets (`infrastructure-assets.ts:1394-1398`) into a bounded cumulative stamp (`:1273,1416-1417`); no per-event card names asset, cause, capacity lost and value lost |
| Capacity and value shown separately | partial | partial | no | Structure resale value and condition are published; storage capacity lives on the storage slice (`observe-views-slices.ts:122-139`); no panel capacity figure exists |
| NAV write-down as its own line | no | partial | partial | NAV is an aggregate KPI (`office-dialog.tsx:deskKpis`) and a Finance breakdown (`finance-desk.tsx:754-782,1297-1318`); journal postings are listed in the Money tab (`integrity-desk.tsx:544-561`) with no storm attribution |
| Repair quote before commit | partial | partial | partial | `repair_structure` prices the gain from the full-condition basis (`machinery-repair.ts:501-620`), but the generic dialog has no preview unless the tool supports a dry run (`action-dialog.tsx:467-473`) |
| Repair receipt reconciling the quote | partial | partial | partial | The action dialog ends in a receipt stage (`action-dialog.tsx:443-455`); no capacity-before/after or NAV line specific to a structure repair |
| Hail swath as map and list | no | no | no | The farm board draws field blocks only, with no weather overlay (`farm-board.tsx:479-556`) |
| Season resilience comparison | no | no | no | The recap's weather block is rain, regime and heat dome only (`season-recap.ts:355-415`) |
| Empty state | no | no | no | No structures surface exists to carry one |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The Structures desk does not exist. Equipment shows a storage-structure count chip (`equipment-desk.tsx:355-357,771`) and the Security desk shows structures only when they are cold stores or flood-protected (`security-desk.tsx:143-156`), so a barn dented by hail has no home screen.
- `stormDamagePct` is rendered as a badge only on storage structures (`storage-desk.tsx:723-735`) and on Security when `cause === 'flood'` (`security-desk.tsx:371-375`); a hail or derecho write-down on a shed is invisible.
- No damage report card exists: the event id, cause, capacity lost and value lost are printable from the structure record but never assembled into one player sentence.
- No repair dialog: `repair_structure` opens the generic action form with a structure picker (`entity-options.ts:376-384`) and no quote, downtime, restored capacity or replacement comparison on screen.
- The NAV movement from a storm is not attributable: the write-down hides inside the NAV total and the posting memo, with no per-asset line linking ledger to structure.
- No hail swath overlay or its text equivalent, so the "which assets were in the footprint" question has no answer on screen.
- The season recap prices no resilience: repaired, replaced and neglected assets look identical in the weather block (`season-recap.ts:355-415`).
- Solar panels are not an asset kind: the infrastructure inventory kinds are ditch, culvert, lane, entrance, fence, gate, barn, silo, bin, well, pump, generator and flower cooler (`observe-views.ts:2421-2437`); "solar" survives only as a display regex (`power-plan.ts:16`; `office-dialog.tsx:147`). The UI must not imply a panel array exists.
- The cold store's produce value is explicitly not itemised (`security-desk.tsx:404-407`), and the empty state has no structure surface to teach from.

## Proposed UX

- Add a **Structures** section to the Equipment desk (one desk, one mental model), headed by three chips: `Structures 6 · Damaged 2 · Cold store 1`, with a filter select (all, damaged, in storm footprint, most valuable) and a `Sort: most damaged` toggle.
- **Asset row** (collapsed): icon by kind (barn, bin, cold store, shed), name, `Condition 62%` bar with numeric readout, `Value $18,400`, `Storm -12%`, and a one-word status (`Healthy`, `Watch`, `Damaged`, `Failed`) whose reason is visible on expand. Every figure carries its unit; `Value unavailable` replaces a missing resale quote with the reason.
- **Damage report card** (on expand): `Hail · day 143` as the heading, then `Shed 2 lost 12% condition · $2,210 value`, a plain line `No capacity figure is published for this structure`, and two verbs: `Repair` and `Compare replace`.
- **Repair dialog** as a three-line deal before Confirm: `Quote $840 · 2 days downtime`, `Restores 20% condition`, `Replacement $6,100 for a new shed`; the crew line shows availability with a disabled reason; Confirm names the structure. Quote expiry disables Confirm with `Quote expired` and a `Re-quote` button.
- **Receipt stage** in the same dialog: quote versus posted, condition before -> after, value before -> after, the NAV line, and a link to the journal notice.
- **Storm outlook strip** above the list: `Storm season · next system 3 days` with an uncertainty band, and `2 assets in the likely footprint` linking to the filter.
- **Hail swath**: a hatched footprint on the farm board with each structure tile labelled, and directly beneath it the same assets as a text list (`Shed 2 - in swath`, `Bin 1 - outside`) so the map is never the only route.
- **NAV ledger line**: each storm write-down and repair posting appears in the Money tab with the event tag and an `Open asset` link (`integrity-desk.tsx:544-561` already lists postings; add the attribution).
- **Empty state**: `No structural damage this season. Check the storm outlook - the assets inside the footprint are listed first.`
- **Progressive disclosure**: condition and value first; the damage card after the first storm; repair comparison once a structure drops below 70%; resilience summary in the recap later.

## Data and server needs

- The structures slice (`protocol.ts:2127-2140`) is close: it needs the asset's display name (not only id), a capacity figure where one exists with its unit, and a per-event damage record (`eventId`, cause, condition lost, value lost, day).
- Publish the storm footprint as asset membership plus intensity band, from `hailSwathIntensity` (`weather.ts:1550`) and the asset stamp in `infrastructure-assets.ts:1394-1398`; never a client-side geometry.
- Publish a repair quote for structures as structured fields (cost, downtime, condition restored, value restored) beside the replacement price - `repair_structure` currently returns cost inside a tool result (`machinery-repair.ts:501-620`).
- Expose the NAV delta of a structure write-down and repair on the structure row or the posting, so the ledger link is data, not inference.
- The panel-array gap is engine work: there is no solar asset kind (`observe-views.ts:2421-2437`), so panel capacity and panel damage stay a core dependency until one exists.

## Accessibility

- Keyboard path: Equipment desk -> Structures filter -> asset row -> damage card -> Repair -> Confirm, with Escape closing the dialog before Confirm and focus returning to the asset row.
- Damage is icon, word and number (`Damaged · storm -12%`), never a red pin alone; the swath has its text list equivalent.
- Currency uses tabular figures with the farm currency; condition is percent with a numeric readout, not a bar alone; estimates (quote, outlook) are styled distinctly from posted values.
- Reduced motion: the swath appears statically with one short highlight; no screen shake for a storm.
- Plain copy on first use: `capacity`, `NAV`, `write-down`, `condition`.
- At 360 px each asset stacks name / condition / value under the icon, the table collapses to cards, and no row overflows horizontally; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** structures hold value and produce capacity, and weather can lower both.
- **Likely misconception:** "NAV only changes when I buy or sell." The damage card exists to show a storm quietly lowering value, and the ledger line proves it.
- **First success:** repairing one hail-dented shed and watching both the condition bar and the NAV line recover.
- **Teaching order:** condition -> storm -> damage card -> capacity -> NAV -> repair versus replace.
- **Safe practice:** a practice storm on a small shed; the repair is previewed and cancelable before the fee posts.

## Usability risks

- **A NAV drop is mistaken for a market move** - prevention: each write-down carries its event tag on the ledger; recovery: the recap separates storm losses from price changes.
- **The repair quote is trusted but the posting differs** - prevention: quote before, receipt after, the same line items; recovery: open the receipt from the journal.
- **The hail swath is unreadable on the map** - prevention: the text list beside the overlay; recovery: the "in footprint" filter.
- **Capacity and value are confused** - prevention: two labelled figures with units on every row; recovery: the repair dialog says what each fix restores.
- **An absent value reads as zero** - prevention: `Value unavailable` with the reason, and NAV totals mark the asset excluded; recovery: the condition figure still stands.
- **Storm-damaged crops are assumed to mean a hit estate** - prevention: the card lists only structures with a registered loss and says plainly when none was recorded; recovery: the filter confirms what is actually damaged.

## Emotional experience and pacing

- **Before:** pride in a built estate and mild storm-season watchfulness.
- **During:** the storm passes, then focused inspection - sorting, reading, comparing.
- **After:** resolve: repaired, replaced, or accepted with the risk named.
- **Peak and ending:** the peak is the repair receipt restoring condition and NAV together; the ending is the resilience summary. Remove mystery deductions - every loss names its storm.

## Juice and feedback moments

- **Storm hits the estate** (level 2): damage pins appear with one grounded rumble and the list re-sorts by damage; reduced motion: static pins and list; sound: a distant storm bed, opt-in.
- **Repair completes** (level 3, earned milestone): the condition bar fills to the settled value and the NAV line ticks up; reduced motion: final values; sound: one warm mechanical finish, opt-in.
- **NAV write-down posts** (level 2): the ledger line lands with the event tag and the total settles; reduced motion: final total; sound: none.

## Open questions

- Is insurance a player-facing choice for structures, and how is a claim shown without implying the engine has one?
- How granular should structure condition be before the estate becomes a spreadsheet?
- Should a storm ever be survivable with zero damage, to keep hope in the loop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every structure is listed with condition, value and storm damage before the next storm.
- [ ] A damage event names its cause, asset, condition lost and value lost.
- [ ] A repair previews cost, downtime and what it restores, and its receipt reconciles.
- [ ] The hail swath can be read as a list, not only a map.
- [ ] An event with no registered structural damage says so plainly.
- [ ] No raw tool name, JSON or asset id appears on a player surface; the repair dialog shows quote, downtime and restored condition/value before commitment and ends in a reconciling receipt.
- [ ] Condition, value and currency are unit-labelled with tabular figures, the outlook carries its uncertainty, and an unpublished value is "unavailable", never a guess.
- [ ] The asset and crew pickers carry context and disabled reasons, and an expired quote is explained with a re-quote path.
- [ ] The asset list and repair dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a repair raises condition and NAV by the posted amounts, and the swath's text list matches the highlighted map assets.

## Core dependencies (out of scope)

- Storm generation and extreme calibration are engine-owned; the UI shows the band and the named event.
- Hail damage, structure condition and NAV write-downs are engine authority; the UI attributes and displays them.
- Whether a hail swath reaches panel arrays as well as crops is engine work, since no solar asset kind exists (`observe-views.ts:2421-2437`); until it does, the UI must not imply a panel was hit.
- Repair pricing and posting are engine-owned; the UI reconciles the quote against the receipt.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
