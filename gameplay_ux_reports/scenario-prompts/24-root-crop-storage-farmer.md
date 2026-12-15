# Root-crop storage specialist (potatoes and sugar beets) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/24-root-crop-storage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk already speaks root: it converts capacity between cwt and tonnes, shows clamp condition and root holding bands, and the lot passport reports storability and cumulative storage loss, but there is no Root card or desk, no Guided action stores or configures a root lot, and Night shrink and grade change are never posted as visible lines.

## What the prompt asks for

- A Root card on the farmstead map and a Root desk with Field, Harvest, Storage, Lots and Sell tabs.
- Planning around planting and harvest windows, root price units, rotation pressure and storage space.
- Clean planting with rotation spacing and seedbed preparation, then scouting, spraying within label and re-entry gates, blight watching and irrigation.
- Harvest into graded lots carrying blight, cure outcome, damage, tare, root units, grade and storage quality.
- Building root storage, curing properly, storing by weight, and seeing Night shrink and grade change.
- Selling spot or through a supported direct channel with grade and storage adjustment, freight, lien and withdrawal gates in view.
- Learning the pile: sell before or after curing, watch a long-stored lot downgrade, compare a second cycle.
- Warnings, journal results, full keyboard, non-colour state, units, chart alternatives and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Root card on the farmstead map | no | n/a | no | `farm-board.tsx:483-488` draws fields, herds, buildings and one apiary tile; no root enterprise tile |
| Root desk with Field / Harvest / Storage / Lots / Sell | no | no | no | No root desk exists; work is split across Crop, Storage and Market desks (`office-dialog.tsx:74,134,176`) |
| Plan around windows, price units, rotation, space | partial | partial | no | Rotation verdict `crop-desk.tsx:1889-1925`; storage capacity `storage-desk.tsx:396-418`; no root window or cwt price board |
| Plant clean and tend (scout, spray, blight, irrigate) | yes | yes | partial | Standard field actions in `action-catalog.ts`; pest/disease cards in the Pest desk; irrigation wizard `irrigation-pass-wizard.tsx` |
| Harvest into graded lots with blight, cure, damage, tare, grade, storage quality | partial | partial | no | Lot passport shows grade, storability, storage loss `lot-quality.ts:425-460`; the harvest action is generic (`harvest_field` with machine and operator) and has no blight, cure outcome, damage or tare readout |
| Build root storage | no | yes | no | `build_root_storage` exists server-side `tools/registry/operations.ts:528`; structures are read in `storage-desk.tsx:373-446`; no Guided action builds storage; root-store configuration is server-side only `tools/registry/storage.ts:3201` |
| Cure and store a root lot | partial | yes | no | `store_root_crop` exists server-side `tools/registry/storage.ts:2793`; clamp condition is displayed as a fact `storage-desk.tsx:263,290`; no frontend store action |
| Store by weight, Night shrink and grade change visible | partial | partial | no | Capacity and weight equivalents `storage-desk.tsx:64-82,396-418`; cumulative `storageLossPct` in the passport `lot-quality.ts:449-455`; no Night shrink line and no grade trend |
| Sell with grade/storage adjustment, freight, lien, withdrawal | partial | yes | no | Settlement line labels for grade discount, storage and freight `settlement-preview.ts:63-75`; sale gate banner `sale-gate-banner.tsx:35` used in `grain-sale-wizard.tsx:156-160`; lien and withdrawal copy `language.ts:28-32,128-130` |
| Learn the pile (before/after cure, downgrade, second cycle) | no | no | no | No side-by-side comparison; no stored-versus-harvest grade pair |
| Harvest card with each value's source | partial | partial | no | Generic harvest preview in `action-dialog.tsx`; no source-labelled blight/tare/cure block |
| Storage card with condition, capacity, shrink, grade trend, attention | partial | partial | no | Structure detail `storage-desk.tsx:373-446` has capacity, condition, storm damage, flood protection and prep freshness; no shrink-to-date or grade trend |
| Lot passport: harvest grade vs now, quantity now vs harvest, cwt to tonnes | partial | partial | no | `lot-quality.ts:425-460` shows current quantity and grade; no harvest baseline; conversions exist only for structure capacity `storage-desk.tsx:64-82` |
| Season view: storage capital, shrink, freight, proceeds, NAV | partial | partial | no | NAV and cash rows `season-recap.ts:167-172`; no storage, shrink or freight line |
| Warnings (blight, frost, full, shrink, grade, lien, withdrawal) | partial | partial | no | Storage gate flags `storage-desk.tsx:294-320`; sale gates `sale-gate-banner.tsx:35`; no blight, frost or grade-slip warning in the Guided surface |
| AI root view with lot deltas and codes | no | no | no | Raw log `AIScreen.tsx:790-806`; domain grouping only `decision-trace-panel.tsx:107-155` |
| Teaching of cure, tare, cwt, storability | partial | partial | n/a | `glossary.ts:594-598` defines compost curing, not root curing; no tare, cwt or storability entries |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Native buttons and focus trap `action-dialog.tsx:137`; clamp is a word `storage-desk.tsx:290`; reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no root enterprise surface: no map tile and no desk. A root grower must find storage under the Storage desk and sales under the Market desk with no thread connecting them.
- The root storage verbs are engine-only. `store_root_crop` (`tools/registry/storage.ts:2793`) records curing, storability, clamp regime, cellar temperature and humidity, and `configure_root_store` (`tools/registry/storage.ts:3201`) corrects them; neither appears in `action-catalog.ts`.
- The only storage verb in the Guided catalog is "Dry grain" (`action-catalog.ts:830-836`). For roots that is exactly the wrong action, and the good root guidance that says "skip grain-style drying" (`lot-quality.ts:864-866`) is buried in a hints drawer.
- Night shrink is invisible as an event: the passport shows a cumulative `storageLossPct` (`lot-quality.ts:449-455`) with no date, cause or rate, so a student cannot tell storage loss from a sale discount.
- There is no grade-at-harvest versus grade-now pair and no quantity-at-harvest baseline, so the "alive in storage" story cannot be seen.
- Clamp condition is rightly a read-only fact (`storage-desk.tsx:263,290`), matching the prompt's "never typed settings", but no screen shows it as a property chosen by the structure and the stored lot; the store form is where `clampCondition` and `clampHoldDays` are actually decided (`tools/registry/storage.ts:2841-2855`).
- Harvest quality fields - blight score, cure outcome, damage, tare - are not in the harvest action or preview; the harvest is a machine-and-operator form.
- No storage cost or capital preview exists before building or filling; the structure detail shows capacity and condition but not the cost of the next bin.
- `season-recap.ts` has no storage capital, shrink, freight or root sale lines; the recap cannot reconcile the pile.
- No root suggestion exists in `suggestions.ts`; no blight or frost warning appears before the loss.
- The glossary lacks root curing, tare, cwt and storability, the exact words the storage guidance uses (`lot-quality.ts:833-878`).

## Proposed UX

- **Root card:** a map tile showing root fields, lots stored against capacity in cwt, average days stored, the grade trend arrow and the current price. It opens the Root desk.
- **Root desk header:** fields, lots, "4,200 of 6,000 cwt stored", average days stored, grade trend and price with units. One next enabling action on the right.
- **Harvest tab:** the harvest card with blight score, cure outcome, harvest damage, tare, units, grade and storage quality, each with its source ("engine", "estimate") and a "storage fit" line before the lot is committed.
- **Storage tab:** bins with structure condition, capacity bar in cwt and tonnes, clamp condition, temperature and humidity bands, shrink to date and a "needs attention" chip. A "Store this lot" verb opens a form with the lot, bin, curing days and clamp regime; a "Configure store" verb corrects readings. Both use the server tools.
- **Lots tab:** the lot passport with harvest grade and grade now side by side, quantity at harvest versus now, the unit conversion, storability, and a history of shrink and grade events.
- **Sell tab:** lot picker, base price, grade adjustment, storage adjustment, freight and net, each sourced; lien and withdrawal gates shown as blocking rows with their release path.
- **Season tab:** storage capital, shrink, freight and sale proceeds against NAV.
- **Primary flow:** Root card -> Harvest -> Store -> watch the shrink line -> Sell or hold -> receipt -> Season.
- **Empty state:** "No root lots yet. Harvest a field and the storage card will show what fits."

## Data and server needs

- Frontend catalog entries for `store_root_crop` and `configure_root_store` (`tools/registry/storage.ts:2793,3201`), with the lot and structure pickers and the clamp regime as structure-derived defaults.
- A Guided entry for `build_root_storage` (`tools/registry/operations.ts:528`) with cost, capacity and siting, or an explicit note that storage comes from a structure profile (`tools/registry/storage.ts:523`).
- Publish Night shrink and grade-change deltas per lot with day, cause and rate, rather than only the cumulative `storageLossPct` (`lot-quality.ts:449-455`).
- Publish harvest quality fields (blight, cure outcome, damage, tare) on the lot, and keep the harvest grade as an immutable baseline beside grade now.
- Publish root lot capacity occupancy in the same unit the structure uses (`engine/storage-logistics.ts:140-152` is the conversion authority).
- Market pricing, grade discounts and freight already flow through the settlement preview (`settlement-preview.ts:63-75`); add the root channel list.
- Keep `redactSeeds`; grade, weight and price fields must survive redaction.

## Accessibility

- Keyboard path: map -> Root card -> tablist -> lot or bin -> dialog -> confirm; focus trapped and restored (`action-dialog.tsx:137`, `hooks/use-focus-trap.ts:38-41`).
- Stored, curing, shrinking, downgraded and lien each carry an icon and a word, never colour alone.
- Units always with tabular figures: cwt, t, %, °C, $/cwt, and the cwt-to-tonne conversion on the same line.
- Storage and grade history need text summaries and table toggles, not gauge-only readings.
- Reduced motion (`global.css:216`) removes fill and count-down effects; settled values remain.
- 8th-grade copy; add cure, tare, cwt and storability to the glossary used at `glossary.ts:594-598`.

## Player mental model and learnability

- **Prerequisites:** roots are alive in storage; curing heals them; temperature and condition affect rot; grade can fall over time; root lots are weighed in cwt or tonnes.
- **Likely misconception:** "Storage is a shelf, and grain drying rules apply." Root curing is not grain drying; the storage card must say so plainly and never ask for bin preparation.
- **First success:** storing the first lot and seeing its first shrink line the next morning.
- **Teaching order:** plan, plant, tend, harvest, cure and store, sell, then compare.
- **Safe practice:** practice mode; a sale is previewed with the grade adjustment; storage cost is previewed before filling; a lot can be inspected before selling.

## Usability risks

- **Grain drying rules are applied to roots** - prevention: root-specific language and no bin-prep step; recovery: a one-line explainer with the root curing path.
- **The player is asked to type storage conditions** - prevention: clamp condition, temperature and humidity are shown as properties of the structure and the stored lot, never free-form fields; recovery: configure the store through the guided form.
- **Shrink is mistaken for a bug** - prevention: a nightly shrink line with its cause and rate; recovery: the lot history.
- **Trust risk: a storage-adjusted price is shown without the grade** - prevention: the ticket shows grade at harvest and grade now before the price; recovery: the receipt repeats both.
- **A missing shrink value reads as zero shrink** - prevention: a bin with no reading says "shrink not yet measured", never 0%; recovery: the next Night line fills it.
- **The sell dialog traps the player** - prevention: Escape closes with a discard guard and focus returns to the lot row; recovery: the draft quantity is preserved.

## Emotional experience and pacing

- **Before:** custodial pride - the harvest is only half the job.
- **During:** watchful calm over a living pile, with a decision when the grade slips.
- **After:** satisfaction when a lot holds; resolve when it has to be sold.
- **Peak and ending:** the first post-storage sale is the peak; the season reconciliation is the ending. Remove the mystery around shrink.

## Juice and feedback moments

- **Lot stored** (level 2): the bin fills and the lot passport gets its grade seal; reduced motion: the final bin; sound: a soft pour, opt-in.
- **Night shrink** (level 1): the quantity ticks down with the cause beside it; reduced motion: static delta; sound: none.
- **Grade downgrade** (level 2): a calm amber card with the lot and the cause; reduced motion: static card; sound: one low note, opt-in.
- **Winter sale** (level 3): the ticket settles line by line; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- Should shrink be visible daily, or only at sale, to keep storage from feeling like a spreadsheet?
- How many days should a student store before the grade lesson lands?
- Is cwt or tonnes the better default unit for students?
- Should root storage live inside the Storage desk or get its own Root desk with the pile as its centrepiece?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Harvest shows blight, cure outcome, damage, tare, units, grade and storage quality with their sources.
- [ ] Root storage capacity is in cwt, and a lot's occupancy converts correctly.
- [ ] Grain bin preparation and drying are never required for root curing.
- [ ] Storage conditions come from the structure, never from typed fields.
- [ ] Night shrink and grade change appear with a cause.
- [ ] Sale applies the grade and storage adjustment, freight, lien and withdrawal gates, and rejects a caller price.
- [ ] The season view reconciles storage capital, shrink, freight and sales.
- [ ] No raw lot, bin or tool id is shown on the Root desk; ids live only in the lot passport disclosure.
- [ ] Quantity, build size and sell amount are bounded, unit-labelled (cwt, t, $/cwt) and defaulted from the lot or bin.

## Core dependencies (out of scope)

- Blight, cure outcome, sugar-beet quality, shrink and grade decay are engine models (`engine/storage-logistics.ts`, root handling profiles).
- Root unit conversion and storage capacity are engine authority (`engine/storage-logistics.ts:140-152`).
- Storage profiles and structure costs are catalog truth (`tools/registry/storage.ts:523`).
- Market pricing, grade discounts and freight are engine and catalog truth.
- Root lots must not be routed through grain drying or bin preparation.
