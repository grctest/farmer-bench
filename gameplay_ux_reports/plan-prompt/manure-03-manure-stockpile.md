# Manure stockpile - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/manure-03-manure-stockpile.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the stockpile has a real card with a gauge, the smallest overflow fine, a comparison against pit and lagoon and an honest `runoff not modelled` note, plus a worked empty state and the shared spread wizard; but the weather-exposure chip is missing, the upgrade comparison omits cost per kg, capacity for unbuilt kinds and exposure, and the copy simultaneously warns about runoff and says it is not modelled. Since the previous report, the shared action dialog now ends in a receipt with `Do another` (`action-dialog.tsx:492-505,1043-1133`) and the `manage_manure` status read exposes the 24-haul seasonal cap (`registry/manure-storage.ts:249-252`), but the hub still shows neither. This run adds: the empty state sends the player to a form where they must type a facility id (`manure-desk.tsx:433-436`), the days-to-full estimate can be a `365` sentinel (`manure-storage.ts:718-721` printed at `manure-desk.tsx:273`), and the exposure warning is a fill test at 90%, so a half-full pile before a storm is silent (`manure-desk.tsx:442-444,459-465`).

## What the prompt asks for

- Make the stockpile the friendly starter storage: cheapest per kg, smallest overflow fine, most weather-exposed.
- Show the trade-off honestly: low cost and low capacity versus exposure and field-spread rules.
- Teach hauling and land return with setbacks and the winter ban.
- Keep mass honest: what the herd adds, what the pile holds, what the field receives.
- Make compliance light but real - the stockpile counts toward the MMP and the storage cap.
- Give the player a reason to upgrade to a pit or lagoon later.
- Guided Farm: a Stockpile card in the Manure hub with a gauge and a weather exposure note, a spread suggestion, an inbox card before a storm or a full pile.
- Manual: More tools > Manure; Records > Barn and Compliance.
- AI cockpit: the model's haul and spread calls with the mass balance.
- Controls: a bounded spread rate defaulted to the cap or last used, a haul amount defaulted to the smaller of the pile or the spreader, pickers with context, an upgrade comparison as labelled rows.
- Screens: a stockpile card with capacity, percent, fine, condition and a weather chip; an upgrade comparison; a spread dialog; a compliance card; an empty state.
- Feedback: mass, cost and credit before; kg hauled and kg N credited after; warnings for 80%, storm runoff, winter, setback and MMP; an upgrade nudge; a receipt; a deal visible before commitment.
- Accessibility: numeric percent plus word, text-plus-icon weather, labelled setback list, kg/tonnes, reduced motion, keyboard path, 360 px, axe-clean exposure chip.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stockpile card: gauge, %, capacity, fine, condition | partial | yes | partial | The shared `FacilityCard` (`manure-desk.tsx:238-324`), gauge `263-267`, level `268-272`, fine `274`, condition `275-278`; kind label and fine from `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`; `protocol.ts:2904-2917`) |
| Smallest overflow fine shown | partial | yes | no | `$80.00 fine if it spills` on the card (`manure-desk.tsx:274`); the comparison lists all three fines (`326-387`) |
| Weather exposure chip | no | no | no | No forecast is read in the desk; `weather` is on the turn context (`protocol.ts:4723-4727`) but unused by the stockpile card |
| Upgrade comparison: cost per kg, capacity, fine, exposure | partial | partial | no | The table shows owned capacity and overflow fine per kind (`manure-desk.tsx:345-371`), then states `Cost per kg of capacity is not published` (`374-376`) |
| Spread dialog with setbacks and winter | partial | partial | no | `manure-spread-wizard.tsx:286-356`; distances typed (`291-314`), not on the field record (`315-320`), winter text only (`344-349`) |
| Mass honesty pile/field/compost | partial | partial | no | Mass strip and application rows (`manure-desk.tsx:672-717`); `Unaccounted mass is not published` (`690-693`) |
| MMP/storage-cap awareness | partial | partial | no | Compliance panel (`manure-desk.tsx:722-858`); facility cap 12 and haul cap 24 are engine-only (`manure-storage.ts:111-113`) and not shown in the hub |
| Haul action with distance and cost | no | partial | - | The card opens `manage_manure` with `action: haul` and facility id only (`manure-desk.tsx:282-298`); `kg` is required and `distanceKm` optional (`registry/manure-storage.ts:43,156-162`), typed in the generic form |
| Sell excess manure | no | partial | - | `manage_manure` supports `sell` (`registry/manure-storage.ts:160-162,261-301`), and `sell_bulk_lot` can appear in Quick actions (`manure-desk.tsx:1204-1213,1493-1514`), but no facility-card button opens it with the pile selected |
| Weather warning before a storm | no | no | - | No suggestion, hint or inbox card; the only exposure line is fill-based (`manure-desk.tsx:442-444,459-465`) |
| Upgrade nudge after overflow or a no-spread winter | no | no | - | No nudge exists; the comparison is passive (`manure-desk.tsx:326-387`) |
| Empty state that recommends a stockpile | yes | - | - | `No storage registered. A stockpile is the cheapest start if you can spread often.` (`manure-desk.tsx:410-440`) |
| AI cockpit: haul/spread with mass | - | - | no | Manure calls are grouped by domain with no quantities (`decision-trace.ts:5-102`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Exposure is asserted and denied in the same panel.** The storage panel says a near-full stockpile `is exposed to runoff` (`manure-desk.tsx:459-465`) while the comparison says `Stockpile runoff risk: not modelled by the engine` (`381-384`). Both may be true, but the copy reads as a contradiction and the chip the prompt asks for does not exist.
- **No weather integration.** The context carries the weather (`protocol.ts:4723-4727`), yet the stockpile card never reads a forecast; `exposed` is a fill test at 90% (`manure-desk.tsx:442-444`).
- **The comparison is not a decision.** It lacks cost per kg (`manure-desk.tsx:374-376`), footprint, capacity for unbuilt kinds, and exposure; the engine knows `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` (`manure-storage.ts:317-324`) but it is not projected.
- **Hauling is a blind form.** `kg` must be typed and nothing is bounded by the pile, the truck loads or a destination distance (`manure-desk.tsx:282-298`; `registry/manure-storage.ts:43,156-162`). `distanceKm` is optional, not required as the previous report said, and defaults to 0.
- **The 24-haul seasonal cap is invisible in the hub** (`manure-storage.ts:113,779`); the `manage_manure` status payload reports `haulsThisYear` and `haulLimitPerYear` (`registry/manure-storage.ts:249-252`) but the desk never calls or shows it.
- **The 12-facility cap is invisible** (`manure-storage.ts:111,364`); registration fails late with `RECORD_CAP_EXCEEDED`.
- **(new) Registration asks for a raw facility id.** The empty state says `The form asks for the facility id and capacity` (`manure-desk.tsx:433-436`), so the first storage action starts with typing an identifier instead of picking a site.
- **(new) The days-to-full estimate can be a sentinel.** `daysToFull` returns `365` when no inflow is known (`manure-storage.ts:718-721`) and the card prints it as an estimate (`manure-desk.tsx:273`), so `Full in 365 days` can mean `unknown`.
- **No upgrade nudge and no exposure note before a storm** - the prompt's two teaching moments are absent (`manure-desk.tsx:326-387,442-465`).
- **(fixed) A haul or spread now ends in the shared receipt** with the tool receipt and `Do another` (`action-dialog.tsx:492-505,1043-1133`); the spread wizard still closes before it (`manure-spread-wizard.tsx:147-148`).
- **Raw ids and a unit-blind header.** Facility ids in mono (`manure-desk.tsx:261`); the stored-volume badge sums unmatched units (`1161-1170,1222-1226`).

## Proposed UX

- **Stockpile card**: gauge, `8,000 / 10,000 kg · 80% - nearly full`, `$80.00 fine if it spills` (the smallest), condition, and an exposure chip `Rain forecast in 2 days - cover or haul` with a text reason and no alarm colour alone.
- **Exposure explained once**: `An open pile catches rain; the engine does not compute runoff loss, so the risk is weather-driven, not a number.` The same sentence in the chip's detail and the inbox note keeps the two voices consistent.
- **Upgrade comparison** as labelled rows: `Solid stockpile - $0.40 per kg built - $80 fine - open`, `Slurry pit - $1.20 per kg - $120 fine - covered`, `Lagoon - $0.80 per kg - $180 fine - covered`; the current kind highlighted, and each row opens a registration form prefilled with that kind.
- **Haul sheet**: amount bounded by the pile and the truck capacity, default the smaller; a destination picker (field via spread, export via haul/sell) with distance in km and freight estimate; `Sell` shows the manure price and net proceeds before confirming.
- **Spread dialog**: published gate rows, a field picker that preselects a passing field, and a rate bounded by the field cap.
- **Upgrade nudge** after the second overflow or a winter with no spreading: `Your $80 pile spilled twice. A lagoon costs $0.80/kg and is covered.` with `Compare` and `Not now`.
- **In-dialog receipt** for haul/spread: kg moved, kg N credited, cost or net proceeds, pile level after, `Do another`, `Done`.
- **AI cockpit** card: the haul or spread with kg, destination, cost and the mass line.
- **Compliance strip**: `AU meter`, `MMP filed`, `fee`, `next deadline`, one action - shared with the pit and lagoon, so the stockpile is not a separate world.

## Data and server needs

- Project the registration cost per kg per kind (`manure-storage.ts:317-324`) into `ManureDeskView.storageKinds` (`protocol.ts:2966-2970`) so the comparison can be priced.
- Publish the facility cap and the seasonal haul cap in the view (`manure-storage.ts:111-113`) so the card can show `3 of 12 stores` and `6 of 24 hauls this year`; the status tool already computes the haul pair (`registry/manure-storage.ts:249-252`).
- Expose the weather forecast already in `TurnContext.weather` (`protocol.ts:4727`) to the desk and define what `exposure` means before runoff is modelled; never compute a loss the engine does not.
- Project per-field setback inputs for the spread gates (`observe.ts:376-401`; `registry/manure.ts:559-576`).
- Return haul records with kg, distance, freight, revenue and net in a typed view; the tool already returns them (`registry/manure-storage.ts:283-295`).
- Keep capacity, fines, inflow and prices engine-side; the UI displays them.

## Accessibility

- The exposure chip must be text plus icon, with the forecast words in its accessible name, not only an emoji.
- The gauge's accessible name should match its visible sentence; `MetricGauge` names only `${label} fill` today (`game-ui.tsx:190-191`) while the visible line adds percent and word (`manure-desk.tsx:268-272`).
- kg and tonnes labelled, conversions on hover, tabular figures for mass and money.
- Keyboard path: the card's `Haul` and `Spread` buttons are Tab-reachable (`manure-desk.tsx:282-320`), the sheet focuses the first picker, Escape closes with a discard guard, and focus returns to the card; today the wizard is an inline section (`game-flows.tsx:261-263`).
- Reduced motion stops the pile animation; the percent and word still update. These surfaces have no animation today, so text already carries the state.
- At 360 px the card and sheet stack with no horizontal overflow and 44 px targets on the gauge actions; the desk uses `flex-wrap` grids (`manure-desk.tsx:258,279,447`), though overflow cannot be confirmed statically.
- Hub tabs need roving tabindex and arrow keys (`manure-desk.tsx:1287-1305`), as the Settlement desk has (`settlement-desk.tsx:246-264,383-388`).

## Player mental model and learnability

- **Prerequisites:** the student has livestock and can read a fill gauge with a percent value.
- **Likely misconception:** the cheapest storage is the safest. The card must pair the smallest fine with the exposure chip so `cheap` and `exposed` are read together.
- **First success:** register the pile, haul one load to a field, and see the pile shrink and the field nutrients rise.
- **Teaching order:** the pile card, hauling, spreading gates, the MMP, then the upgrade comparison.
- **Safe practice:** a refused spread changes neither the pile nor the field, and the comparison can be browsed without committing.

## Usability risks

- **Underestimating storm runoff** - prevention: the chip reads `rain forecast - runoff risk` and the inbox warns before the storm; recovery: the runoff note lists kg lost and the fine.
- **Choosing the stockpile forever without seeing the trade-off** - prevention: the comparison prices all three kinds and marks exposure; recovery: the nudge appears after a second overflow or a snowed-in winter.
- **Spreading inside a setback or the winter ban** - prevention: gates show before confirm; recovery: `Compost or build a pit` when the pile must hold.
- **Reading a stale fill number** - prevention: the gauge is the settled stored kg refreshed on the Night tick; recovery: the history shows what moved.
- **An overflow fine shown without its trigger** - prevention: the fine sits beside capacity and current fill; recovery: the runoff note explains what spilled and what posted.
- **Storm runoff read as zero when it is not modelled** - prevention: the chip says runoff is weather-driven and not a computed loss; recovery: the runoff note lists actual kg lost after the storm.
- **A disabled Spread with an invisible reason** - prevention: the blocked field keeps its row and names the failing gate; recovery: `Choose another field` keeps the chosen rate.

## Emotional experience and pacing

- **Before:** the small-farm feeling of starting cheap and simple.
- **During:** weather watching and hauling - the pile is an honest, exposed asset.
- **After:** satisfaction at mass moved and fields fed; a spill is a clear cost, not a scolding.
- **Peak and ending:** the first successful spread is the peak; deciding to upgrade storage is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pile gauge drops and the field nutrient card updates; reduced motion: both values update at once; sound: loader scoop, opt-in.
- **Weather exposure warning** (level 1): the chip changes word and icon with the forecast, never alarm colour alone; reduced motion: same; sound: none.
- **Overflow** (level 2): the gauge pins at full with the runoff line and fine; reduced motion: static text; sound: none.
- **Upgrade nudge** (level 1): the comparison row for the recommended kind gets a quiet highlight; reduced motion: same; sound: none.

## Open questions

- Does the exposure chip teach runoff risk before the first storm, or only explain it after?
- Should the upgrade nudge fire on the first winter with a full pile rather than the second overflow?
- Can a student read the per-kg cost comparison between the three storages without a commodity-price context?

## Acceptance criteria

- [ ] A student can register a stockpile, haul, spread and file without reading JSON or a tool name.
- [ ] The pile shows capacity, fill and overflow fine before a spill.
- [ ] The stockpile-versus-pit-versus-lagoon comparison is understandable and priced.
- [ ] Setbacks and the winter gate are shown before spreading.
- [ ] Mass leaving the pile arrives at the field or the compost.
- [ ] A refused spread changes nothing.
- [ ] Weather exposure is visible and explained in one consistent voice.
- [ ] No raw tool name, field id or storage id appears on the card or the spread dialog; entities are pickers.
- [ ] The spread rate is bounded by the field cap, unit-labelled and defaulted, and the overflow fine is shown with its trigger.
- [ ] The deal - nutrient credit, cost, gate results - is visible before confirming, and a haul ends in an in-dialog receipt.
- [ ] A keyboard-only player can haul and spread, and the 360 px card has no horizontal overflow with an axe-clean exposure chip.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine and inflow are engine constants.
- Setback, winter-spread and nutrient rules are engine; the UI displays them.
- MMP fee and penalty rules are server-side compliance.
- Storm runoff is a weather-driven engine effect; the UI can warn but not compute it.
