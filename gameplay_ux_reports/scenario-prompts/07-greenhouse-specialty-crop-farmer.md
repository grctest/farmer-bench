# Greenhouse / protected high-value crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk renders a Greenhouse houses board (`field-desk.tsx:348-437`) and the Nursery card carries the engine's establishment estimate and frost gate (`nursery-card.tsx:88-307`), while the Packhouse card covers line capacity, shelf clocks and the grade ladder (`processing-desk.tsx:469-688`); but protected cultivation has no map card, no dedicated desk, no climate "tonight" preview or energy estimate, the sticky count is a bare integer, and trim loss appears nowhere.

## What the prompt asks for

- A Greenhouse card on the farmstead map: covered acres, climate mode, temperature and humidity with a drift arrow, sticky band, disease chip, transplant alerts, line capacity and last night's energy.
- A Protected desk with Climate, Transplants, Scouting, Postharvest, Market and Season tabs, plus suggestion cards ("Humidity has been high for 3 nights - vent tonight").
- Standing up the enterprise: a structure build that previews capital, frost buffer, usable acres and the nightly energy bill before commit.
- Climate mode cards (`vent` / `heat` / `closed`), each stating what Night will do and an expected-energy range labelled as an estimate.
- A transplant bench: dated batches with cells, expiry, ready chip and bench capacity, and a plant-out that names the field and the capped establishment bonus at the moment it applies.
- Scouting: sticky counts as a noisy band with a trend, beneficial cards beside a labelled spray alternative, and a disease factor explained rather than hidden.
- Postharvest: a line card with daily capacity, labour and energy; a lot queue; a grade-outturn table; trim loss per graded lot.
- Market: channel cards that state their gates (certification, standing, delivery window) before a lot is chosen; a ticket preview; receivable lines.
- Season: settled rows for structure and line capital, nightly energy, labour and lot revenue; any projection separate, labelled, or reading "not enough settled data yet".
- The empty state, teaching copy, full keyboard path, non-colour status, units, chart text alternatives, reduced motion and first-use glossary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card or protected-enterprise summary | partial | n/a | no | `GreenhouseBoard` lives inside the Field desk (`field-desk.tsx:348-437`, rendered `:1446`); the farmstead board has an apiary tile (`farm-board.tsx:360-404`) but no greenhouse tile |
| Build a structure with capital, frost buffer and energy preview | no | partial | partial | `build_protected_structure` is an engine tool (`crop-animal-expansion.ts:202`) with no catalog entry, so it falls to the specialist list (`action-catalog.ts:2657-2688`) and the generic form |
| Climate mode with tonight's effect | partial | partial | partial | House card shows mode, setpoint, humidity vs target, disease factor, degree-hours, sticky count and releases (`field-desk.tsx:363-431`); `manage_greenhouse` (`greenhouse.ts:44`) is specialist-only and nothing says what Night will do |
| Energy estimate before, itemized line after | no | no | no | No greenhouse energy figure is read in `src/_astro`; energy appears only for irrigation and the digester (`water-desk.tsx:683`, `water-plan.ts:308`) and in dev fixtures (`dev/dialog-context.ts:467`) |
| Transplant batches with cells, expiry and bonus | partial | partial | partial | `NurseryCard` reads `desks.transplants` (`nursery-card.tsx:26`): batches `:88-270`, plugs/health/window `:138-174`, establishment gauge `:175-191`, frost gate `:192-214`, warm window `:215-249`, plant `:250-266`, alerts `:272-294`, raise `:295-307`; typed at `protocol.ts:2401` from `observation.ts:3087` |
| Sticky count as a band, not truth | partial | partial | partial | `{house.stickyCount} sticky traps` (`field-desk.tsx:410-412`) is an integer; the engine value is noise-scaled and capped (`greenhouse-climate.ts:29,548-549`) and alerts at 20 (`:33,700`) |
| Beneficial release distinguishable from spray | partial | partial | partial | Beneficial catalogue, planner and release records on the Pest desk (`pest-desk.tsx:164-167`); `release-beneficials` is its own catalog action (`action-catalog.ts:1012-1019`) |
| Harvest, pack and grade with capacity, trim and outturn | partial | yes | partial | `PackhouseCard` shows lines, capacity used, bottleneck, graded lots, shelf life and the grade ladder (`processing-desk.tsx:469-688`); no trim-loss or outturn readout exists |
| Sale channels with gates shown first | partial | partial | partial | Channel buttons appear only after a lot is chosen (`grain-sale-wizard.tsx:63-66,245-259`), and the gate banner appears on the preview step (`:157-162`) |
| Itemized receivable or ticket | partial | partial | partial | Estimate ticket from the engine quote (`grain-sale-wizard.tsx:120-140`); grouped settlement rows with estimate markers (`market-depth.tsx:468-528`); persisted receipts show net only (`:548-618`) |
| Season margin with an honest unavailable state | no | no | no | No protected-enterprise margin card; the recap shows farm-wide money rows only (`season-recap.ts:152-190`) |
| Warnings, journal and inbox linked to the enterprise | partial | partial | no | `needsYouRows` folds deadlines, alerts and notices into the Farm desk (`farm-desk.tsx:44-147`); journal lines are appended per turn (`language.ts:553-586`) and carry no greenhouse entity |
| Empty state that teaches the first build | partial | n/a | no | The nursery has one (`nursery-card.tsx:59-71`); nothing in the dashboard mentions building a protected structure or enabling climate |
| Glossary for sticky card, beneficial, trim loss and establishment bonus | partial | partial | partial | `glossary.ts` has `Beneficial` (`:292`) and `Establishment` (`:79`); it has no sticky card, trim loss, greenhouse or climate entry |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `office-dialog.tsx:64-230` lists the desk tabs and `:252-281` maps them; there is no Protected or Greenhouse desk, so the six tabs have nowhere to live and the house board is buried in Fields.
- `GreenhouseBoard` (`field-desk.tsx:348-437`) is a read-only grid: no temperature, no drift arrow, no transplant alert count, no line capacity, no energy. `enablingTool` is parsed (`:290,340-342`) but never rendered, and the only verb is whatever `manage_greenhouse` button the action list happens to surface (`:417-430`).
- The sticky count is printed as an exact integer (`field-desk.tsx:410-412`) although the engine's projection is noise-scaled and capped (`greenhouse-climate.ts:29,548-549`), contradicting the prompt's "never a false-precision integer".
- `desks.protectedLand` is projected (`protocol.ts:2432`, `observation.ts:3076`) as a bounded unknown and no component reads it, so structure acres, capital, frost buffer and condition are invisible.
- `manage_greenhouse` and `build_protected_structure` are specialist tools (`action-catalog.ts:2657-2688`) labelled by a humanized tool name; the Guided Farm path is More tools, not a chore.
- No energy estimate exists before a climate change, and no energy line links back to the house afterwards; no greenhouse energy value is read anywhere in `src/_astro`.
- Suggestions never mention venting, humidity drift, sticky trends or planting out a batch: `buildSuggestions` (`suggestions.ts:100-462`) covers fields, herds, weather, apiary care and deadlines, and the tutorial has no greenhouse objective (`tutorial.ts:119-207`).
- `PackhouseCard` stops at shelf life and grade: there is no lot queue table, no trim-loss readout, and cooling, harvest and sale lots are declared unprojected (`processing-desk.tsx:515-518`).
- Certification, standing and delivery-window gates are a preview-step artifact, not a pre-lot gate (`grain-sale-wizard.tsx:157-162`).
- No greenhouse empty state and no greenhouse glossary, so the first-use copy has no home.

## Proposed UX

- **Greenhouse card (farmstead board):** a glass-bay tile beside the apiary tile (`farm-board.tsx:360-404`), showing covered acres, a climate-mode glyph with word ("Vent"), temperature/humidity with a drift arrow, a sticky band chip ("Low band · rising"), a disease chip, a transplant-alert count, line capacity used and last night's energy. Enter opens the Protected desk with that house focused.
- **Protected desk:** one Office tab with a persistent header (covered acres, houses, climate mode, sticky band, disease chip, energy tonight, line capacity) and tabs Climate, Transplants, Scouting, Postharvest, Market, Season. One layer down per tab; the header never repeats a tab's table.
- **Climate tab:** three mode cards; each states "Tonight: vents close, heat holds 18 °C, about $38-46 energy (estimate)" with the estimate marked before commit. The confirm dialog names the houses, repeats the range and the drift risk, and says which numbers are settled.
- **Transplants tab:** reuse `NurseryCard` (`nursery-card.tsx:88-270`) but add a bench capacity bar and a per-batch "bonus at plant-out" line that reads the same `establishmentBonusPct` the stand reconciliation already shows (`:29-58,321-345`).
- **Scouting tab:** house picker; sticky counts as a band (Low / Medium / High) with a trend arrow and the words "estimate from sticky cards"; disease factor with a one-line cause; beneficial cards (target pest, rate, cost, house) beside a visually distinct labelled spray card ("Label: re-entry 12 h").
- **Postharvest tab:** keep `PackhouseCard` (`processing-desk.tsx:469-688`) and add a lot queue table (lot, kg, grade, days left, next step), a grade-outturn column, and a trim-loss line per graded lot with its source lot id.
- **Market tab:** channel cards that state gates first (certification, standing, delivery window), then a lot picker, then the estimate ticket; the receivable list is grouped by buyer with settled and pending rows.
- **Season tab:** settled rows for structure capital, line capital, energy, labour and lot revenue, then a separate muted block that either takes player assumptions or reads "not enough settled data yet".
- **Primary flow:** map -> Greenhouse card -> Climate tab -> choose Vent -> review tonight's effect and energy range -> confirm -> advance -> receipt shows "Greenhouse energy: 2 houses, $42.10" -> header shows the settled climate state and the ledger link.
- **Empty state:** "No greenhouse yet. Build a small structure, enable climate, and raise your first transplant batch." with a Build button that opens the structure form.

## Data and server needs

- Replace the bounded `protectedLand?: unknown` (`protocol.ts:2432`, `observation.ts:3076`) with a typed `ProtectedDeskView`: structures (acres, frost buffer, capital, condition, enabling tool), per-house climate (mode, temperature, humidity, target, disease factor, sticky count and band, releases), line capacity and season rows.
- Keep `desks.transplants` (`protocol.ts:2401`, interface `:2184-2239`) but add per-batch cost and the establishment bonus target so the plant-out preview can name the cap.
- Publish `energyTonightCents` as a range beside the settled energy line so the Climate preview and the ledger line can be compared; the engine already bills energy at Night.
- Extend `PreviewResult.details` for structure builds and climate changes with capital, frost buffer, affected houses and expected energy, so the shared Review stage renders them through the existing ticket and waterfall (`action-dialog.tsx:86,983`).
- Surface the postharvest lot queue and trim loss through `PostharvestDeskView` (`protocol.ts:2659-2668`); today it publishes lines and graded lots only (`observation.ts:1272-1286`).
- Add certification and delivery-window facts to `SaleableLotView` (`protocol.ts:1060`) so the Market tab can gate before lot selection.
- Add guided catalog verbs with entity pickers for `build_protected_structure`, `manage_greenhouse` and `process_harvest_lot` (`action-catalog.ts:2657-2688`), instead of the specialist fallback.
- Keep `redactSeeds`; house ids, batch ids, expiry days and energy cents must survive redaction.

## Accessibility

- Keyboard path: map -> Greenhouse card (Enter) -> tablist (arrows, Home/End) -> table row -> dialog -> confirm; `useFocusTrap` already covers the action dialog (`action-dialog.tsx:137`, `use-focus-trap.ts:6`) and must return focus to the invoking card.
- No colour-only state: climate mode, sticky band, disease and batch status each carry an icon and a word, matching the apiary tile's text-first pattern (`farm-board.tsx:360-404`).
- Units with tabular figures everywhere: covered acres (ac), sticky counts, crates, $/crate, °C, %RH, kWh-equivalent, %.
- The drift arrow is never the only signal; settled temperature and humidity are always written out beside it.
- Humidity, sticky-trend and grade-outturn views need a text summary and a table toggle, not a chart alone.
- Reduced motion snaps the humidity arrow and any count-up to the settled value; `juiceLevel` already caps Guided at 2 with 3 at milestones (`juice.ts:8-12`).
- 8th-grade copy; "sticky card", "beneficial", "trim loss" and "establishment bonus" open a glossary entry on first use.

## Player mental model and learnability

- **Prerequisites:** plants grow under cover; humidity and heat drive disease; a batch is a finite input; a graded lot is a different product from a raw lot.
- **Likely misconception:** "A greenhouse means no weather." The Climate panel must show overnight humidity drift and the energy bill together, so cover reads as a tool with a cost, not immunity.
- **First success:** sow a batch, watch the ready chip appear, plant it out and see the establishment bonus appear in the stand reconciliation.
- **Teaching order:** build structure -> enable climate -> raise and plant transplants -> scout -> release a beneficial -> harvest -> pack and grade -> sell direct -> sign a specialty contract.
- **Safe practice:** practice mode with a starter house; climate changes are reversible; direct sales are previewed; specialty contracts can be inspected before signing.

## Usability risks

- **The sticky count is read as exact pest pressure** - prevention: band, trend and "estimate from sticky cards"; recovery: scout again after a day and compare the trend.
- **The first energy bill is a surprise** - prevention: tonight's range appears before enabling or adjusting climate; recovery: the ledger line links back to the Climate tab.
- **A transplant batch silently expires** - prevention: an expiry countdown and an alert that names the plant-out action; recovery: the expired batch stays visible with a discard action (`nursery-card.tsx:125-127` already shows "Window closed").
- **Trust risk: a graded lot's price is mistaken for the raw lot's** - prevention: the ticket names grade, source lot and grade-table line; recovery: open the lot passport (`storage-desk.tsx:168-227`).
- **A house with no humidity reading shows 0% RH and looks dry** - prevention: "sensor not reporting" with the last reading and its date; recovery: service the sensor from the Climate panel before venting blindly.

## Emotional experience and pacing

- **Before:** curiosity and ambition - a protected farm feels like a workshop for valuable plants.
- **During:** attentiveness to a living climate, with small satisfactions when a release eases a pest flare or a lot grades out clean.
- **After:** pride in a well-graded lot; sober acceptance when a batch expires or a delivery window closes.
- **Peak and ending:** the first specialty settlement is the peak; the season margin view is the ending. Remove the feeling of fiddling with vents that gives no visible consequence.

## Juice and feedback moments

- **Night climate settles** (level 1): the humidity arrow moves to its settled value with a neutral tone; reduced motion: static delta text; sound: none.
- **Beneficial release** (level 2): the pest-pressure band eases and a beneficial chip appears on the house; reduced motion: chip and number only; sound: a soft wing flutter, opt-in.
- **Graded lot minted** (level 2): the lot passport flips from source lot to graded lot with a grade stamp; reduced motion: static stamp; sound: one soft stamp, opt-in.
- **First specialty settlement** (level 3): the receivable posts and the contract row seals; reduced motion: final numbers; sound: a warm chime, opt-in.

## Open questions

- How much climate granularity (per house versus per bay) can a student manage before the nightly ritual becomes a spreadsheet?
- Should beneficials and sprays share one recommendation card, or stay separate so the biological choice feels deliberate?
- Does the grade line teach trim loss better as a number or as a visual outturn pile?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building a structure previews capital, frost buffer and nightly energy before confirm.
- [ ] Climate changes state what Night will do and post an itemized energy line afterwards.
- [ ] A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.
- [ ] Sticky counts are presented as noisy estimates, never as hidden pest pressure.
- [ ] A beneficial release visibly changes pest or yield factors and is distinguishable from a spray.
- [ ] The line enforces daily capacity and shows trim loss and grade outturn for every graded lot.
- [ ] Every sale channel shows its gates (certification, standing, delivery window) before a lot is chosen.
- [ ] Any margin projection the engine cannot settle shows "not enough settled data yet".
- [ ] No raw tool name, JSON or id appears on the Protected desk; houses, batches and lots are pickers labelled by crop, date and grade.
- [ ] Every number (acres, crates, kWh, $/crate, %RH, °C) is bounded, unit-labelled and defaulted where safe; estimates (energy, grade range) are marked and a missing reading says "not published".
- [ ] The climate, pack and contract dialogs show their deal - tonight's energy estimate, trim and grade outturn, receivable - before confirm, and end in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the pack dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the Night consequence: enabling climate posts one itemized energy line and updates the settled humidity, and a batch cannot be planted twice.

## Core dependencies (out of scope)

- Night climate simulation, humidity drift, energy billing and the disease factor are engine models (`greenhouse-climate.ts`); the UI displays their results.
- Structure capital/NAV, frost buffer and protected-field bounds are engine rules.
- Transplant batch expiry and the establishment-bonus cap are engine authority (`transplants.ts`).
- Grade-table pricing, trim loss and channel acceptance are engine and catalog truth.
- A fixed-seed protected-cultivation margin is unproven; the UX must not promise a payback number the engine cannot settle.
