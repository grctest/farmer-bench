# Maintenance-shop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/45-maintenance-shop-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Equipment desk already behaves like a shop foreman's board: fleet chips (machines, average condition, out of service, laid up), a machine dossier with engine hours, service-due day and resale/book value (`src/_astro/src/components/game/equipment-desk.tsx:713-760`), a repair quote with parts/labour/total/downtime (`:761-777`), a quote comparison merging shop and dealer offers (`:571-575`, `:666`), a cold watch that labels the engine's published 25% threshold (`:1121-1267`), a fuel card with delivery ladder and paused orders (`:854-1075`), and a machine-care wizard with a workspace-tab shell (`:839-852`). What is missing is the promised single machine card with service countdown and the one enabling verb, a parts shelf with on-hand/incoming/ETA, a service planner with evening slot and bay conflicts, and a repair receipt that reconciles quote to posting line by line. Wear, breakdowns and prices are engine truth.

## What the prompt asks for

- Know every machine: condition, engine hours, service countdown, open jobs, grounded state and next due item on one card.
- Buy parts ahead: see on-hand stock, lead days and cost before a breakdown forces your hand.
- Service on time: schedule maintenance for the evening so it completes without stealing a work window.
- Repair deliberately: compare shop vs dealer/repair on quote, parts, bay hours, downtime and skill.
- Avoid breakdowns: understand wear inputs (fuel, terrain, cold starts) and the orders that pause when grounded.
- Value the fleet honestly: repair vs replace vs sell with resale and NAV from engine values.
- Learn the budget: season summary separating preventive, reactive and no-maintenance outcomes.
- Deal visible before commitment: quote, parts ETA, downtime days, paused orders and cash before/after in one block.
- In-dialog ticket reconciling quote to posted cash line by line with "Do another".
- Accessibility: keyboard map→desk→card→dialog, non-color state, tabular units, chart table toggles, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card (condition, hours, service, grounded) | partial | partial | no | Fleet rows show condition gauge + Down/Laid up/Repair badges; dossier shows hours/service due/resale (`src/_astro/src/components/game/equipment-desk.tsx:247-290`, `:713-760`). |
| Parts shelf (on-hand, ETA, needed machines) | partial | partial | no | `partsTable` exists via dossier but no shelf with incoming/ETA (`src/_astro/src/game/machine-dossier.ts:313`, `src/_astro/src/components/game/equipment-desk.tsx:563-566`). |
| Service planner with evening slot / bay conflict | no | partial | no | No planner; `serviceQueue` is a flat list (`src/_astro/src/game/automation-plan.ts`, `src/_astro/src/components/game/equipment-desk.tsx:413`). |
| Quote comparison (shop vs dealer) | yes | yes | no | `quoteComparison` + `shopCompare` merged and sorted (`src/_astro/src/components/game/equipment-desk.tsx:166-185`, `:571-575`, `:666`). |
| Repair preview (parts, labour, downtime, paused orders) | partial | partial | no | `repairEntries` shows parts/labour/total/downtime; `resumeRows` lists paused work (`src/_astro/src/components/game/equipment-desk.tsx:628-631`, `:761-777`). |
| Grounded machine's paused orders | partial | partial | no | Fuel paused orders and cold watch list held orders, but not repair-grounded ones (`src/_astro/src/components/game/equipment-desk.tsx:444-451`, `:1011-1065`). |
| Breakdown banner with plain component | partial | partial | no | Down/Repair badges and cold-watch copy; no named failed component on a banner (`src/_astro/src/components/game/equipment-desk.tsx:273-277`). |
| Fleet value / resale / NAV | partial | partial | no | Dossier publishes resale and book value; no resale-vs-repair-vs-replace panel (`src/_astro/src/components/game/equipment-desk.tsx:749-760`). |
| Repair vs replace vs sell | partial | partial | no | `auctionImpact` and `sell-machine` exist; no side-by-side value decision (`src/_astro/src/components/game/machine-dossier.ts:679`). |
| In-dialog receipt reconciling quote to posting | partial | yes | no | Shared receipt shows settled lines but no quote-vs-posting reconciliation for repairs (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:985-1006`). |
| "Not published" honesty for wear/breakdown | yes | yes | no | "Wear explanation: not published", "Breakdown receipt: not published", "not modelled" (`src/_astro/src/components/game/equipment-desk.tsx:1257-1260`). |
| AI cockpit fleet view | no | no | partial | Decision trace lists calls/rejections, no state deltas (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No single machine card with one enabling verb.** The fleet list and the selected-asset panel are separate; `ActionButtons`/`prioritize` scatter up to six verbs rather than one next action (`src/_astro/src/components/game/equipment-desk.tsx:149-164`, `:220-245`).
- **No parts shelf with ETA.** `partsTable` renders rows but no on-hand/incoming/ETA or "machines that need it" grouping (`src/_astro/src/game/machine-dossier.ts:313`, `src/_astro/src/components/game/equipment-desk.tsx:563-566`).
- **No service planner or evening slot** and no bay-conflict warning (`src/_astro/src/components/game/equipment-desk.tsx:413`).
- **Raw ids on a player surface.** `MachineRow` and the selected panel print `font-mono` machine ids and a "Copy id" button (`src/_astro/src/components/game/equipment-desk.tsx:271-273`, `:1344-1352`).
- **Quote-to-posting reconciliation is absent.** The shared receipt settles current details; nothing shows "quoted $X → posted $Y" for a repair (`src/_astro/src/components/game/action-dialog.tsx:1006`).
- **Wear/breakdown inputs are unpublished.** Cold watch explicitly says wear explanation and breakdown receipt are not published (`src/_astro/src/components/game/equipment-desk.tsx:1257-1260`).
- **No season maintenance summary** separating preventive/reactive/no-maintenance outcomes.

## Proposed UX

Reuse the Equipment desk, `MachineCareWizard`, shared `ActionDialog`, `Receipt`, `MetricGauge`, `CalendarStrip`, `WorkspaceTabs`, plan queue and inbox — no new desk.

- **Machine card** (one card on the fleet panel): name plus condition/hours ("Planter 4 — 62%, 310 h"), service countdown with unit, parts readiness, bay state, grounded badge and exactly one enabling verb computed from readiness. Reuse `MachineRow`/condition gauge and the dossier numbers (`src/_astro/src/components/game/equipment-desk.tsx:247-290`, `:713-760`).
- **Parts shelf** as a tab in the care wizard: part rows with on-hand count, incoming quantity, ETA in days and the machines needing each; Order opens a dialog with bounded quantity defaulted to the shortfall, unit cost, total and cash after beside it (`src/_astro/src/game/machine-dossier.ts:313`).
- **Service planner** reuses `CalendarStrip`: next evening slot, machines due, cost preview and a warning when two machines want the same bay; scheduling is previewed before the Night pass runs it.
- **Repair job card** quotes parts, labour, dealer premium and downtime days, lists the paused work orders with links and a resume preview; shop and dealer offers stay side by side using `mergeQuotes` (`src/_astro/src/components/game/equipment-desk.tsx:166-185`).
- **Breakdown banner** names the failed component in plain words, the blocking order and the recovery actions; grounded orders stay listed on the card and job sheet.
- **Fleet value panel** shows per-machine full-condition value, current resale, last repair quote and NAV contribution with basis, and marks unpublished post-repair resale honestly (`src/_astro/src/components/game/equipment-desk.tsx:749-760`).
- **Receipt** reconciles the quote block line by line against posted cash, shows condition delta and resumed orders, and offers "Do another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:985-1006`).
- **AI cockpit strip**: `machine call · state delta · rejected code`, no wear speculation.

**Mode standard.** Guided Farm is a shop, not a spreadsheet: level 2 for the routine loop (order a part, schedule service, complete a repair), with a level-3 beat reserved for a machine resuming the work order it was blocking — a rare, uncertain, player-caused, numerically shown event. The bench itself stays calm at level 1 while a quote or downtime is being read. Manual is precise and quiet at level 1: a mechanic can compare shop and dealer quotes, book a bay and post a repair with focus, tabular figures and no ambient animation. The AI cockpit is level 0–1: it lists maintenance calls, the machine-state delta and rejected job codes as facts, with no "happy machine" mascot and no wear speculation the engine does not publish. In every mode the quote-versus-posting receipt is identical; only motion, density and sound differ, and sound is always opt-in.

## Data and server needs

- Project a machine dossier view with condition, hours, service-due day/days-left, resale/book value and grounded/out-of-service state (`src/_astro/src/components/game/equipment-desk.tsx:713-760`).
- Publish a parts shelf: on-hand, incoming quantity, ETA days, machines needing the part, and unit cost.
- Publish service slots and bay capacity, plus a conflict flag when two machines request the same bay.
- Publish repair quotes with parts/labour/downtime and the paused-order list; publish the posted lines so the receipt can reconcile quote vs posting.
- Publish wear inputs (fuel, terrain, cold starts) when the engine exposes them; otherwise keep the honest "not published" states already present (`src/_astro/src/components/game/equipment-desk.tsx:1257-1260`).
- Keep wear rates, breakdown rolls, repair arithmetic, Night service, resale and NAV in the engine; the UI reads and labels them.
- Redaction/privacy: machine ids are farm-internal; lead with human names (the catalog supplies names via `equipmentId`), ids only as disambiguators (`src/_astro/src/components/game/equipment-desk.tsx:271-273`).

## Accessibility

- Keyboard path: map → Equipment desk → machine row → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Condition/urgency/grounded state carry icon + word + number; `coldWatchBand` maps to Cold/Watch/Warm words (`src/_astro/src/components/game/equipment-desk.tsx:1156-1181`).
- Tabular units: `310 h`, `62%`, `4 days`, `$`, `$/hour`; `formatValue` adds `%`/money (`src/_astro/src/components/game/equipment-desk.tsx:82-90`).
- Fleet/quotes have text summaries and sortable columns; charts have data-table toggles.
- Reduced motion removes the condition-bar fill; settled number unchanged.
- 8th-grade copy; bay hours, downtime and resale explained on first use (handbook chips).
- At 360 px the bench, shelf and repair preview stack in labelled rows with no horizontal overflow; bay/part rows ≥44 px, accessible names match visible content ("Planter 4, grounded, service due in 3 days"), axe clean with the job dialog open.

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and maintenance, and can break down.
- **Likely misconception:** a machine works until it breaks, and a repair quote equals the final bill. Wear/fuel/service are a slow budget; the job ticket reconciles quote to posting.
- **First success:** ordering a part that arrives before a breakdown and completing an evening service without losing a work window.
- **Teaching order:** inspect → parts → schedule service → repair a breakdown → compare dealer/shop → read fleet value.
- **Safe practice:** practice mode with one machine; repairs previewed with quotes; nothing irreversible except an auction sale.

## Usability risks

- **Quote trusted but posting differs** — prevention: show quote before and reconcile line by line after; recovery: open receipt from journal.
- **Machine sold while needed** — prevention: sale preview lists every dependent order; recovery: cancel before confirm.
- **Part ETA read as a promise** — prevention: label ETA as estimate with order date; recovery: shelf shows actual arrival when posted.
- **Trust risk — resale figure read as a settled sale** — prevention: mark "quote" and show basis; recovery: settled auction ticket.
- **Disabled-option risk** — an incompatible bay stays listed, grouped, with "needs 2 bay hours, this bay has 1"; recovery: job card suggests a compatible bay or dealer.

## Emotional experience and pacing

- **Before:** ownership and a touch of worry about the fleet.
- **During:** satisfaction matching the right machine, part and bay to the job.
- **After:** relief when a repair posts and the paused order moves.
- **Peak and ending:** a machine resuming the work order it blocked is the peak; the fleet value panel at season close is the ending. Remove spreadsheet drudgery — the bench should read like a shop.

## Juice and feedback moments

- **Repair completes** (level 2): condition bar fills to settled value and paused-order chip flips to queued; reduced motion: final values; sound: warm mechanical click, opt-in.
- **Machine breaks down** (level 2): tile shows down badge and blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Service runs overnight** (level 1): planner row ticks to done in the morning journal; reduced motion: static row; sound: none.
- **Auction settlement** (level 3): ticket counts to net and depreciation line dims; reduced motion: final ticket; sound: quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start?
- Is a dealer repair a real choice or a trap for the impatient?
- How should a "not published" wear explanation teach without looking like a missing feature?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Every machine card shows condition, hours, service countdown and grounded state.
- [ ] Parts show on-hand, incoming and ETA before an order is placed.
- [ ] Repair preview lists paused work orders and downtime in days.
- [ ] Job ticket reconciles quote against posted cash line by line.
- [ ] Fleet value panel shows resale and NAV from engine values with basis.
- [ ] Sale preview names every order that depends on the machine.
- [ ] Machine/part are pickers with human labels; no raw id or tool name on the desk.
- [ ] Parts quantity is bounded/defaulted to shortfall with unit cost, total and cash after before confirm.
- [ ] Every unpublished wear/resale value shows an honest unavailable state.
- [ ] A test names the quote-vs-posting reconciliation.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on the job dialog.

## Core dependencies (out of scope)

- Wear rates, breakdown rolls, cold-start risk, repair downtime and quote arithmetic are engine models; the UI displays their results.
- Parts catalog, lead times, bay capacity and dealer economics are engine/catalog truth.
- Service completion in the Night pass, cash settlement, resale and NAV are engine authority.
- If the engine cannot publish a post-repair resale or future quote, the UI says so plainly instead of estimating one.
