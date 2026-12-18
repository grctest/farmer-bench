# Swine herd - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-06-swine.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - swine are a distinct species module with Home, Feed, Litter, Health, Breeding, Sell and History tabs, a ration completeness card, a litter panel with newborn/bedding/cold-wet/heat rows, withdrawal clocks and an ordered sale gate. The barn the prompt describes is not assembled: the four ration slots are a completeness percentage and a plain component list, the sow calendar and farrowing/weaning flow have no action surface, and a standstill shows neither radius nor trace-back lock. Newly noted this run: `LitterPanel` renders an explicit `NotPublished` for "Four-slot ration and sow calendar" (`animals-desk.tsx:1424-1427`), and `rationReadout` publishes `components`, `missing`, `forbidden`, `code`, `bunkCmPerHead` and a `switch` penalty (`herd-plan.ts:1527-1555`) - rich fields the panel reduces to a percentage and a line table.

## What the prompt asks for

- Teach the four-part swine ration: grain, soy protein, roots, mineral; missing soy must be a visible, costly mistake.
- Make sows and litters the heartbeat: breeding, 114-day gestation, farrowing, 10-piglet litters, weaning at 7 kg, 160-day interval.
- Make biosecurity concrete: reportable disease → movement standstill and trace-back lock with a countdown.
- Show ventilation, water and stocking density as heat defences in a confinement barn.
- Keep the finish cycle clear: 120 days to 140 kg at 3.0 FCR, then graded pork and piglet sales.
- Swine barn card on the map, Herd detail screen, alerts for missing soy/heat/standstill, sow and piglet suggestions.
- Manual livestock tools scoped to swine; AI cockpit ration/breeding/biosecurity calls with a locked-site state.
- Ration and sale dialogs showing current state (4/4, cash before → after) next to the choice before commit.
- Farrowing, weaning and sale end on an in-dialog receipt and post to the journal/inbox.

## Current UX support

Legend: yes = rendered end to end; partial = a value or shell exists; no = nothing reaches the screen.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Swine as a distinct herd family with tabs | partial | partial | partial | `speciesModule` swine tabs incl. `litter`, `breeding`, `sellable: true` (`herd-plan.ts:1115-1122`) |
| Buy 0-100 head into a facility | partial | yes | yes | Catalog `0-100 (0-8 sows)`, 30000¢/head, 180-day purchase age (`animals.json`); shop card (`shop-dialog.tsx:345-393`); form head min 1 (`action-fields.ts:598-606`) |
| Facility picker with capacity + ventilation profile | no | partial | partial | Housing options `confined` / `range` only (`action-fields.ts:607-612`); `create_housing` has `ventilation` free text (`action-fields.ts:623-626`) |
| Four-slot ration with stock on hand and "missing" per slot | partial | partial | partial | `RationCard` completeness % + missing names (`animals-desk.tsx:609-660`); `rationReadout` `components`/`missing` (`herd-plan.ts:1527-1528`) |
| Missing soy marked unmissably with Shop shortcut | no | no | no | Missing is a comma list in one row (`animals-desk.tsx:638-646`); no per-slot Shop action |
| Water / ventilation / stocking-density heat defences | partial | partial | partial | `ReserveMeters` feed/water days (`animals-desk.tsx:527-565`); `GrazingPanel` heat/cold (`1763-1820`); no fan control or density bar |
| Sow rows with age/BCS, 114-day gestation, 160-day interval | no | no | no | `NotPublished` for sow calendar (`animals-desk.tsx:1424-1427`); catalog `cycle: 114 d gestation` (`animals.json`) |
| Farrowing and weaning actions | no | partial | no | No `farrow`/`wean` verb in `action-catalog.ts`; `WEAN_NOT_READY` code exists in `language.ts:274` but no curated action |
| Litter cards with 7 kg wean-ready and 140 kg target | no | no | no | `LitterPanel` shows newborn head, bedding, cold-wet, heat, condition only (`animals-desk.tsx:1391-1412`) |
| Standstill banner with radius and countdown | partial | partial | partial | `standstillReadout` days + quarantined (`herd-plan.ts:1303-1317`); sale gate blocks on it (`herd-plan.ts:790-...`); no radius or trace-back lock field |
| Persistent lock on every screen | partial | n/a | partial | `SaleGateBanner` on Home and Sell (`animals-desk.tsx:1998-2002,2118-2122`); no cross-tab banner |
| Withdrawal blocks sale with days | partial | partial | partial | Withdrawal clocks (`herd-plan.ts:409`) and sale gate; raw remedy strings can leak (`sale-gate-banner.tsx:116-127`) |
| Graded pork and piglet sale with distinct prices | partial | partial | partial | `sell-livestock` / `cull` verbs (`action-catalog.ts:512-522,1217`), Sell tab gate + cull quote (`animals-desk.tsx:2116-2129`) |
| Receipt in dialog + journal | partial | partial | partial | Generic receipt (`action-dialog.tsx:1043-1110`); no farrowing/weaning-specific ticket |
| Empty state with facility/water/ration guidance | no | n/a | n/a | Generic "No herds on the farm yet." (`animals-desk.tsx:3261-3263`) |

## Gaps

- **The four-slot recipe is not a recipe.** `RationCard` renders a completeness percentage, a progress bar, a comma list of missing components and a line table (`animals-desk.tsx:609-660`). The four required pickers (grain, soy-meal, roots, mineral) with stock on hand and a red "missing" state per slot do not exist; `rationReadout` supplies names only (`herd-plan.ts:1527-1528`).
- **No Shop shortcut on a missing component.** The card's only button is a generic `Feed herd` (`animals-desk.tsx:579-597`), so "you grew corn but forgot soy" is a line of text, not an actionable gap.
- **Sow calendar and farrowing have no surface.** `LitterPanel` explicitly says "the herd observation carries no sow calendar" (`animals-desk.tsx:1424-1427`), and the Breeding tab contains only a timeline and lifecycle rows (`animals-desk.tsx:2088-2095`). The curated catalog has `breed` (`action-catalog.ts:450-458`) but no `farrow` or `wean` action; a `WEAN_NOT_READY` code exists (`language.ts:274`) with no action to produce it.
- **No 7 kg / 140 kg litter view.** `LitterPanel` has `newbornHead`, `beddingDry`, `coldWetRisk`, `heatDanger` and a condition score (`animals-desk.tsx:1391-1412`), but no piglet lot by weight, wean-ready chip or market target.
- **Biosecurity lacks radius and trace-back.** `standstillReadout` returns only `daysRemaining` and `quarantined` (`herd-plan.ts:1303-1317`); the engine emits a `biosecurity:standstill` alert (`observe-alerts.ts:3231`) with no radius, and there is no trace-back countdown field. The sale gate renders a countdown but no lock explanation beyond "Movement standstill" (`dairy-plan.ts:404-423` shows the same pattern).
- **No persistent cross-screen banner.** The gate appears on Home and Sell (`animals-desk.tsx:1998-2002,2118-2122`), not on Feed, Litter, Health or Breeding, so a player on another tab can miss an active standstill.
- **Ventilation is free text.** `create_housing.ventilation` is described as "e.g. natural, tunnel, fans; leave blank for the default" (`action-fields.ts:623-626`) with no fan setting control or airflow reading; there is no stocking-density bar.
- **DON has no refusal warning.** The glossary defines DON (`glossary.ts:163`) but no feed-safety gate or warning appears on the herd page.
- **Raw tool names in sale remedies and alerts.** `SaleGateBanner` prints `Next step: ${block.remedy}` verbatim when no action resolves (`sale-gate-banner.tsx:116-127`), and alert messages such as "call manage_livestock action:shelter" are printed verbatim (`evidence-lists.tsx:183`, `observe-alerts.ts:3150-3152`).

## Proposed UX

One Barn surface built on the existing herd page - no new desk. Reuse **RationCard**, **LitterPanel**, **SaleGateBanner**, **ReserveMeters**, **action dialog** (preview + receipt), **work orders/crew panel**, **suggestions**, **journal/inbox** and a persistent banner component.

- **Barn tile**: `Swine · 80 head · 8 sows · ration 3/4 · heat watch · standstill 12 d` with a lock icon; one tile.
- **Home tab**: facility card with capacity, a ventilation setting (bounded options, not free text), temperature, water level and a stocking-density bar. `Refill water` and `Check ventilation` are one-click actions with the airflow reading beside them.
- **Feed tab**: four required slots as real pickers - grain, soy-meal, roots, mineral - each with stock on hand and a red "missing" word; an empty slot is focusable and its Shop shortcut opens the purchase form prefilled. The 4/4 chip and `ration.complete` / `completeness` (`herd-plan.ts:1529-1530`) stay beside the choice before commit. Silage substitute accepted for one slot only, with the protein/mineral warning.
- **Breeding tab**: sow rows (age, BCS, last farrow, days open), a farrowing countdown, expected litter and a 160-day interval calendar; 114-day gestation shown as a countdown with the age/BCS reason on ineligible rows.
- **Nursery tab**: piglet lots by weight, a 7 kg `wean-ready` chip and a 140 kg market target; `Wean litter` opens an in-dialog receipt (litter size, kg weaned, grade, price per lb).
- **Health tab**: ASF/PRRS disease cards, a **persistent** standstill banner with radius and days, a trace-back lock countdown, withdrawal list and a DON feed-refusal warning. The banner is shown on every swine tab, not just Home and Sell.
- **Sell tab**: blocks with the lock, radius and days remaining; a disabled `Sell` button states the reason on its face; `View lock` explains what clears it. Pork grade quote and piglet price are estimates until settlement.
- **Receipt**: farrowing, weaning and pork sale end on an in-dialog receipt (litter size, kg weaned, grade, price per lb, money lines) with `Do another`; also post to the journal.
- **Empty state**: "No pigs yet. Swine need a confinement facility, water and a four-part ration."

## Data and server needs

- Publish per-slot ration fields with stock on hand, required/missing state and a Shop target; `rationReadout` has names and a `code` (`herd-plan.ts:1527-1534`) but no per-slot stock.
- Publish sow rows (age, BCS, last farrow, days open), farrowing countdown, 114-day gestation and a 160-day interval; the observation carries none (`animals-desk.tsx:1424-1427`).
- Publish piglet lots by weight with 7 kg wean-ready and 140 kg target, and a wean action with an outcome; `WEAN_NOT_READY` exists as a code only (`language.ts:274`).
- Publish standstill radius, trace-back days and a lock reason; today only `daysRemaining`/`quarantined` exist (`herd-plan.ts:1303-1317`).
- Publish ventilation setting and airflow, stocking density, and a DON refusal state on the herd row.
- Pair all sale-gate remedies with plain labels (`sale-gate-banner.tsx:116-127`) and strip raw tool names from alert message text (`evidence-lists.tsx:183`).
- Redaction: no buyer id without a name; grade quotes are estimates until settlement; quarantine details are compliance facts, not personal data.

## Accessibility

- Keyboard path map → barn → tabs → dialog; breeding and sale dialogs trap focus and return it on close.
- Ration slots use text + icon + colour; the word "missing" is in each slot's accessible name.
- Weights, prices and countdowns use tabular figures with units; charts have text summaries.
- Reduced motion removes the farrowing animation; no flashing for disease alerts (`global.css` reduced-motion block).
- 360 px: the four ration slots and standstill banner stack without horizontal overflow; slot buttons and the fan control are 44 px.
- Axe clean for serious/critical with the biosecurity banner and sale dialog open; "missing" is in the accessible name of an empty slot, not only its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows pigs are housed in a barn, need feed and water, and are sold by weight.
- **Likely misconception:** a ration is one feed bag. Swine need four components - grain, soy protein, roots, mineral - so the feed tab must render four required slots, not a single picker or a percentage.
- **First success:** house pigs, fill all four slots and watch the 4/4 chip complete while the weight curve responds.
- **Teaching order:** facility and water → four-part ration → sow breeding and farrowing → weaning → biosecurity → graded sales.
- **Safe practice:** the guided chain `House → Complete the ration → Wean → Sell` runs before a standstill can occur.

## Usability risks

- **Forgetting soy-meal** - prevention: the missing slot is red with a Shop shortcut and the strip reads 3/4; recovery: `Buy soy-meal` restores the slot and intake. Today missing soy is a comma list (`animals-desk.tsx:638-646`).
- **Ignoring ventilation in heat** - prevention: heat badge plus airflow on Home; recovery: fan adjustment is one click and mortality risk explained.
- **Selling under withdrawal or standstill** - prevention: Sell tab blocks with days, radius and reason; recovery: `View lock` explains what clears it.
- **Reading the standstill as a toast** - prevention: persistent banner on every tab; recovery: the banner links to trace-back.
- **A disabled sale under standstill looks like a bug** - prevention: the button states lock, radius and days on its face; recovery: `View lock`.
- **A missing slot shown as a full slot** - prevention: empty slot reads "missing" in text with stock 0 and a Shop shortcut; recovery: buying restocks the slot and the 4/4 chip completes.

## Emotional experience and pacing

- **Before:** puzzle curiosity - a barn to assemble and a recipe to complete.
- **During:** management pressure - sow calendar, farrowing, heat and the biosecurity shadow.
- **After:** satisfaction at a weaned litter and a graded pork settlement; dread handled honestly when a lock lands.
- **Peak and ending:** farrowing is the peak; the pork sale is the ending. The standstill should feel serious, not punishing.
- **Feeling to remove:** the abstraction of a completeness percentage where a four-slot recipe should be (`animals-desk.tsx:609-637`).

## Juice and feedback moments

Guided Farm default level 2; decision surfaces level 1; outcomes level 2-3.

- **Farrowing** (level 3): piglet cards spill from the sow card with a litter count; reduced motion: instant litter list; sound: none by default.
- **Ration slot filled** (level 2): the slot flips from missing to stocked and the 4/4 chip completes; reduced motion: instant flip; sound: none.
- **Weaning** (level 2): the litter moves to the nursery with a 7 kg chip; reduced motion: instant move; sound: none.
- **Standstill banner** (level 1): appears in place with radius and countdown, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Does the four-slot ration teach the recipe, or do players click every slot without thinking?
- How early should a biosecurity drill appear so the standstill is learned without ending a first run?
- Is a 114-day sow calendar too slow beside the 120-day finish cycle?

## Acceptance criteria

- [ ] A student can house, feed, breed, wean and sell without reading JSON or a tool name.
- [ ] Buying, breeding and selling have previews and confirmations.
- [ ] Farrowing and sale results land in the journal/inbox and are inspectable.
- [ ] The four ration components are required, and a missing one is unmissable.
- [ ] The sow age/BCS gate and 114-day gestation are visible on the sow rows.
- [ ] A standstill/trace-back lock shows radius and countdown and blocks sales.
- [ ] Heat, water and ventilation problems surface before mortality.
- [ ] Withdrawal blocks sales with the days remaining.
- [ ] Pork and piglet sales show distinct grades and prices.
- [ ] Manure is visible and usable and the mass balance is not double-counted.
- [ ] A second farrow-to-finish cycle is possible.
- [ ] Every number is bounded, unit-labelled and defaulted; the pork quote is an estimate until settlement.
- [ ] The ration and sale dialogs show current state next to the choice before commitment.
- [ ] Farrowing, weaning and sale end on an in-dialog receipt and post to the journal/inbox.
- [ ] Standstill and trace-back are persistent text banners with radius and countdown on every swine screen.
- [ ] A test would fail if a missing component stopped being marked missing or a sale unlocked under standstill.

## Core dependencies (out of scope)

- Growth, FCR, heat, disease and reproduction probabilities are engine calibration.
- Pork grading and buyer prices are catalog/engine truth.
- ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events.
- Feed prices and the DON hazard model come from the input and disease systems.
