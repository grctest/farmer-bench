# Swine - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/07-swine.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A swine herd page exists with Home, Feed, Litter, Health, Breeding, Sell and History tabs (`src/_astro/src/game/herd-plan.ts:1115-1121`), and it renders condition, reserves, a ration card, withdrawal clocks and a litter panel that names cold-wet risk (`src/_astro/src/components/game/animals-desk.tsx:567`, `:1388-1429`). Manure compliance is handled on a separate `ManureDesk` with a Compliance tab and penalty notices (`src/_astro/src/components/game/manure-desk.tsx:201-207`, `:274`). But the dairy-style sow calendar is explicitly not published on the litter panel (`animals-desk.tsx:1424-1427`), and there is no processor-capacity queue, no priced one-tap water/repair/creep-heat actions and no density or water status on the herd page. The player can inspect a herd, not run the pen.

## What the prompt asks for

- See the baseline: herd ids, head, sow count, pen density, health, care ages, ration and switch stamps, water delivery, manure storage, quarantine, withdrawal and mortality debt.
- Name the trigger: overcrowded pen, water or feed failure, ration gap or abrupt switch, heat stress, a sick pen mixed with a clean one, sow neglect or cold-wet piglets.
- Feel the first effect: health, welfare, ration, water, manure, disease and mortality debt change visibly.
- Watch it compound: density stress, feed and water debt, nutrient gap, disease spread, manure accumulation and survival decline under clear bounds.
- See it spread: neighbouring pens and herds, shared water/fence/workers, manure zones and fields, neighbours, buyers and processors.
- Find it again after the year boundary: disease, quarantine, withdrawal, manure debt, mortality debt and carcass grade history.
- Act on a first warning that names cause, severity, affected ids, deadline and the enabling action.
- Recover at a real cost: thin, repair water/feed, correct ration, treat, clean, cull, dispose, with residual damage kept.
- Face the processor: sick, withdrawn, overdense or out-of-condition pigs are condemned/downgraded/refused, and capacity overflow is named in words.
- Reconcile inventory removal, cash, receivables, liabilities and NAV exactly once.
- Keep pen, ration, field, sow and pickers contextual; never type a carcass grade or price.
- Keep estimates labelled and missing readings as "not measured", not zero.

## Current UX support

Legend: yes = a dedicated player surface exists today; partial = reachable through a generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header: head, sows, density against cap, welfare | partial | partial | no | `SpeciesHeader` `src/_astro/src/components/game/animals-desk.tsx:779`; `ConditionGauge` `:668`; herd facts `src/_astro/src/game/herd-plan.ts:1879-1900` |
| Pen card: bunk cm/head, water delivery, cleaning due | partial | partial | no | `CareDueCard` `animals-desk.tsx:2243-2265` (bedding age); no water/density rows in `HerdWorkCard` `:101` |
| Ration card and switch penalty | partial | partial | no | `RationCard` `animals-desk.tsx:567-667`; ration summary `:2070-2074` |
| Sow / farrowing / creep heat / cold-wet | partial | no | no | `LitterPanel` `animals-desk.tsx:1388-1429`; four-slot ration and sow calendar "not published" `:1424-1427` |
| Manure storage, MMP deadline, fine and field spread | partial | partial | no | `ManureDesk` `src/_astro/src/components/game/manure-desk.tsx:201-207`, overflow fine `:274`, `ManureSpreadWizard` `:23` |
| Health board: disease cards, quarantine, withdrawal | partial | partial | no | `TreatmentClockList` `animals-desk.tsx:963-974`; `quarantine` verb `src/_astro/src/game/action-catalog.ts:441-448` |
| Pen picker with health/quarantine chip per option | no | partial | no | generic `SelectControl` `src/_astro/src/components/game/action-inputs.tsx:354-428`; no pen option detail in the herd page |
| Processor capacity / overflow state / booked slots | no | no | no | no capacity surface in `market-desk.tsx`; `saleGate` covers blocks only `src/_astro/src/game/herd-plan.ts:855` |
| Sale gate: grade, welfare floor, refusal, release | partial | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; livestock cull quote `animals-desk.tsx:2124-2128` |
| Carcass grade estimate, buyer multipliers | partial | partial | no | `buyerComparison` `src/_astro/src/game/lot-quality.ts:345`; `MarketDesk` `market-desk.tsx:1273` |
| Work orders / crew / skipped chores | partial | partial | no | `HerdWorkCard` `animals-desk.tsx:101`; `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`, capacity `:184-200` |
| Receipt with welfare delta, cost, grade | partial | partial | no | receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043-1085`; `ToolReceipt` `:1082` |
| Year-boundary carry-over of disease/debt/grade | no | no | partial | History tab current records `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |
| Empty state with purchase prerequisite | partial | n/a | n/a | generic "No herds on the farm yet" `animals-desk.tsx:2945-2946`; `ShopDialog` `shop-dialog.tsx:340-397` |

## Gaps

- The pen has no status card. There is no density-against-cap row, no bunk centimetres per head and no water-delivery reading on the herd page; `HerdWorkCard` (`animals-desk.tsx:101`) lists owner/care actions, not pen telemetry.
- Cold-wet piglets are only a boolean. `LitterPanel` shows `coldWetRisk === true` (`animals-desk.tsx:1401-1403`) and the sow calendar is reported "not published" (`:1424-1427`), so farrow night has no gestation day, window or creep-temperature input.
- Manure compliance lives on a different desk (`ManureDesk` `manure-desk.tsx:201-207`) with no cross-link from the swine herd page; a player managing a pen will not see the MMP deadline until they open the manure hub.
- No priced one-tap water, repair, clean, creep-heat or farrow-assist actions appear on the herd page. The catalog's generic verbs (`action-catalog.ts:441-448`, `:606-614`) appear through the tool browser, not as context actions with a cost beside the pen.
- No processor capacity queue exists: neither `saleGate` (`herd-plan.ts:855`) nor `MarketDesk` (`market-desk.tsx`) publishes capacity or booked slots, so an overflow would be a bare code rather than "waitlisted" or "refused" in words.
- The pen picker does not carry a health or quarantine chip. `SelectControl` supports disabled options with a visible detail line (`action-inputs.tsx:411-428`), but no pen options are built for this flow.
- Raw ids are printed as labels (`herd.id` `animals-desk.tsx:1985`; `pond.id` `:1605`), and the inbox renders `entry.tool` directly (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`).
- Action buttons are 28 px (`button.tsx:25`, `animals-desk.tsx:1642-1650`), below the 44 px target.

## Proposed UX

**Mode presentation.** Guided Farm leads with the pen, litter and manure cards, using warm level-2 explanation and a single level-3 farrowing beat; the shared `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:48`) keeps refusal wording identical across families. Manual uses the livestock, manure and sales tool groups at level 1, exposing ration, cleaning and delivery forms without ambient motion (`src/_astro/src/game/action-catalog.ts:441`, `:755`, `:779`) and with no celebration on a clean load. The AI cockpit stays at 0-1: status, log/timeline and tool-call chips in `AIScreen` (`src/_astro/src/islands/AIScreen.tsx:87`, `:245-247`, `:253`, `:636`) with cancel (`:406`), never a mascot or fake thinking. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Animals desk → herd board → swine herd card → Herd page. `SpeciesHeader` (`animals-desk.tsx:779`) carries head, sows, density against cap as text ("48 of 60 head"), welfare band with a word ("fair"), health and withdrawal chip.
- **Pen card (new section on the Home tab):** bunk centimetres per head, water delivery with "not measured" when absent, cleaning due in days and pen condition. Water and cleaning are priced one-tap actions ending on a receipt with the welfare delta.
- **Feed tab (reuse `RationCard`):** components against the phase with the switch penalty priced inline; a "rebalance" preview shows gain and cull-value effect before commit.
- **Litter tab (reuse `LitterPanel`, sow picker):** gestation day and farrowing window from the breeding timeline, piglet count defaulted to the litter, creep temperature and cold-wet band, one-tap Farrow assist and Creep heat/dry bedding with cost and effect.
- **Health board (reuse `TreatmentClockList`, `quarantine` verb):** disease cards with pen name, quarantine from the same card, treatment product with withdrawal days on the option; a pen picker that shows health and quarantine chips and keeps disabled options visible with their reason (`action-inputs.tsx:221-223`).
- **Manure card (reuse `ManureDesk`, `ManureSpreadWizard`):** storage, MMP filing deadline counting down, the fine amount and a field picker with tonnes bounded by storage and the fine shown beside the field; surface a "Move manure" entry point on the herd page that deep-links to the hub.
- **Processor queue (reuse `ContractBook`, sale gate, market desk):** capacity, booked slots and an overflow state; a delivery picker shows remaining capacity per slot; an overflow receipt says "waitlisted" or "refused" in words with the next valid slot.
- **Sale gate (reuse `SaleGateBanner`):** carcass grade estimate, welfare floor, denial reason and remedy button; a withdrawn/sick/overdense pig is refused at every outlet.
- **Records and plan queue:** stage water → ration → clean → treat → deliver; a skipped duty appears as a missed task in `WorkOrdersDesk`. No new desk is needed — the manure hub and market desk already exist.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history are separate routes (`:144-159`, `:182`). The UI needs per-herd projection of: density/cap, bunk cm/head, water delivery or "not measured", cleaning due, phase-ration match and switch penalty, sow gestation day/farrowing window, cold-wet and crushing risk, disease pressure, quarantine, withdrawal, manure storage/deadline/fine and processor capacity/slots.
- Publish the carcass grade and welfare floor on the sale gate and the final grade on the settlement ticket; `lot-quality.ts` already models grade discount, dockage and buyer standing (`:57-73`, `:144-156`), but not a processor capacity outcome.
- Keep raw ids in technical details and use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- The server redacts provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); no player surface should expose benchmark identity. Preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: herd board → Herd page → tablist (`animals-desk.tsx:2004-2033`) → pen/action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Density, disease, withdrawal, quarantine, cold-wet and overflow stay icon + text; the welfare band carries a word ("fair") beside any colour.
- Numbers in cm, kg, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:970-973`); a missing water reading says "not measured", never zero or 100%.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); farrow, clean-pen and remedy buttons need 44 px.
- At 360 px the pen, litter and manure cards must stack; `LineTable` is two-column (`animals-desk.tsx:908`) and needs a one-column fallback.
- Reduced motion: welfare gauge settles instantly; no flashing on farrowing or disease; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with manure and sale dialogs open; "Clean pen" accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** pigs need space, water, feed and clean pens; sows farrow and piglets need warmth.
- **Likely misconception:** "pigs are hardy." The pen card must show welfare and disease pressure rising before any death, so the slope is visible.
- **First success:** a pen that holds welfare through a week and sells a clean load.
- **Teaching order:** feed and water → density → cleaning → ration → sows and piglets → disease → processing → manure compliance.
- **Safe practice:** Practice mode with a fixed seed; ration switch and delivery are previewed; a refused load does not end the run.

## Usability risks

- **A sick pen is mixed with a clean one** - prevention: pen picker shows health and quarantine chips; recovery: quarantine from the same card, treat, watch state change.
- **Manure compliance is discovered at the fine** - prevention: manure card counts days down and shows the fine before spread; recovery: spread late and read the fine on the receipt.
- **A withdrawal block reads as a bug** - prevention: sell button names product and days remaining, linked to the health-board countdown; recovery: wait or route to a permitted outlet.
- **Trust risk: carcass grade is an estimate until the processor settles** - prevention: label it and show grade/welfare inputs; recovery: ticket shows final grade and deductions.
- **Capacity overflow looks like a missing button** - prevention: processor picker shows remaining capacity and an overflow row with words; recovery: waitlist or rebook from the receipt.
- **Disabled buyer/slot with no visible reason** - prevention: keep disabled rows listed with the gate reason under the control (`action-inputs.tsx:221-223`); recovery: fix from the same dialog.

## Emotional experience and pacing

- **Before:** the weight of a herd that depends on routine.
- **During:** busy chores, a farrowing night, a disease card; decision surfaces stay at juice level 1.
- **After:** relief at a clean load, or a hard cull with the loss itemised.
- **Peak and ending:** a farrowing is the peak; the processor ticket is the ending. Remove panic, keep the stakes.

## Juice and feedback moments

- **Piglets born** (level 3): litter appears with count and creep warmth settles; reduced motion: static litter; sound: soft grunts, opt-in.
- **Pen cleaned** (level 1): pen-condition bar resets; reduced motion: static bar; sound: none.
- **Disease warning** (level 2): calm amber card names the pen and action; reduced motion: static card; sound: one low note, opt-in.
- **Load settles** (level 3): grade, kg and deductions on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- How much sow and farrowing depth belongs in a first herd, given the sow calendar is not published today?
- Should manure compliance be a standard-ruleset pressure or a `realism_v1` one?
- Should processor capacity be visible as a queue or only as a refusal?
- Would a per-pen health chip be legible at 360 px without becoming a colour wall?

## Acceptance criteria

- [ ] A student can feed, water, clean, treat and deliver without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Density above the cap is refused and priced in welfare.
- [ ] Water and ration gaps progress under clamps and show in the status readout.
- [ ] Disease spreads pen-to-pen and quarantine blocks sale.
- [ ] Piglet loss is caused by cold-wet or crushing, not at random, and the cause is named.
- [ ] A withdrawn or sick pig is condemned or refused at every outlet.
- [ ] Manure deadlines and fines are visible before they post.
- [ ] Pen picker shows health/quarantine; manure spread is bounded by storage with deadline and fine visible.
- [ ] Delivery receipt shows kg, grade, welfare floor and cash; overflow named in words.
- [ ] The swine page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with manure and sale dialogs open.

## Core dependencies (out of scope)

- Growth, gestation, disease spread, cold-wet crushing and mortality are engine calibration; the UI displays them and never derives the outcome.
- Carcass grade, welfare floor, processor capacity and MMP filing rules are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles the ticket but never mints a price.
- Year-boundary carry-over of disease, withdrawal, manure and grade debt depends on engine persistence; an unpublishable value keeps an honest unavailable state.
