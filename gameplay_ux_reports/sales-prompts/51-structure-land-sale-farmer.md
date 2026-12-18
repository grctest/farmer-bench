# Structure and land sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/51-structure-land-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `sell_land` prices an engine quote, posts closing costs, capital gain and net cash, and a growing crop is refused with named `terminate_crop` and `harvest_field` remedies; the Review dry-run now shows the settlement lines before commitment and the settlement receipt keeps them all. But the parcel surface has no sale sheet or per-parcel quote, the crop block is only discovered after pressing Sell, structures have only a generic specialist sale form with no held-asset copy, and nothing states the land-bucket effect or the fields a sale deletes.

## What the prompt asks for

- Land as a real sellable asset: estimated value, capital gain, closing costs and net proceeds before committing.
- A blocked sale under a growing crop, stated explicitly with the reason and the ways out (harvest, abandon, wait).
- Structures treated honestly: a sale path if one exists, otherwise a held-asset state that contributes to net worth - never a dead button.
- The net-worth effect of a land sale: the parcel leaves the land bucket and cash arrives.
- Teaching the difference between a depreciating machine and appreciating or stable land.
- Parcel and structure lists by name and acreage, sale sheets, block cards, settlement tickets and an empty state.
- Warnings for a crop on the parcel, a unique structure on it, and taxable capital gain.
- In-dialog receipts that reconcile gross, costs, gain and net, with a link to the land bucket.
- Keyboard completion, a map/list alternative, tabular values with acreage and currency units, reduced motion, and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Holdings overview of parcels and structures | partial | partial | partial | Parcel table with acres, tenure, soil, rent, owner and expiry (`land-desk.tsx:368-452`, `land-plan.ts:143-170`); lease files (`land-desk.tsx:454-498`); structures appear only as generic records or the asset-sales slice (`observe-views.ts:1880-1899`, `market-desk.tsx:1349-1353`); no map |
| Parcel detail with crop, structures and value | partial | partial | no | Record details show raw fields and "land hints" for the selected parcel (`land-desk.tsx:311-366`, `:93-116`); crop stand, structures-on-parcel and market value are not joined |
| Sale preview: value, gain, costs, net | partial | partial | partial | `sell_land` returns sale price, basis, capital gain, closing costs, net cash, mortgage payoff and cash proceeds (`leases.ts:1283-1305`); the parcel asset slice carries quote, basis and net cash (`observe-views.ts:1856-1879`) as a generic readout (`market-desk.tsx:1349-1353`); the Review dry-run previews the handler lines (`dry-run.ts:27-57`, `manager.ts:792-867`) but the parcel list has no quote |
| Growing crop blocked with reason and options | partial | partial | partial | The refusal names the reason, field, stage, `terminate_crop` with args and `harvest_field` (`leases.ts:1096-1116`); both are catalog actions (`action-catalog.ts:268`, `:278`); the Sell button is not disabled with the reason, and the block arrives as an outcome banner |
| Structures honest - held asset, no dead button | partial | partial | partial | The structures slice publishes resale and condition with `get_structure_status` (`observe-views.ts:1880-1888`); `sell_structure` is a complete engine sale (`structures.ts:186-354`) with no catalog entry (`action-catalog.ts:2694-2717`); no held-asset copy |
| Settlement receipt reconciles the preview | partial | partial | partial | The receipt keeps every settlement-shaped line (`settlement-preview.ts:37-50`, `action-dialog.tsx:984-1008`); preview and receipt read the same handler data, but no reconciliation check is shown to the player |
| NAV effect visible after the sale | partial | partial | partial | The header cash readout shows the delta (`cash-readout.tsx:9-33`); NAV is a generic bucket table (`finance-desk.tsx:887-917`, `finance-plan.ts:359-476`); no land-bucket statement or before/after pair |
| Named parcel and buyer pickers, no raw id | partial | partial | no | The parcel field is prefilled only when opened from a selected record (`land-desk.tsx:45-54`); there is no `parcelId` entity option (`entity-options.ts:171-481`); rows lead with ids (`land-desk.tsx:288-300`, `:406-415`); no buyer field exists (`action-fields.ts:930-932`) |
| Blocked sale mutates nothing and persists | yes | yes | partial | The refusal returns state unchanged with the enabling tools (`leases.ts:1096-1116`); it is a one-shot outcome banner inside the dialog, not a card on the parcel |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No sale sheet on the parcel card.** The parcel has no quote, basis, closing costs or net before opening the action; the data exists in the asset-sales slice (`observe-views.ts:1856-1879`) and after the sale (`leases.ts:1283-1305`). The only path is select parcel -> Sell -> Review -> confirm.
- **The crop block is discovered after clicking Sell.** Parcel records do not carry the field crop stand, so "42 acres of corn, harvest day 240" cannot be shown before the attempt; the refusal arrives as a banner (`leases.ts:1096-1116`).
- **Sell is not disabled with a visible reason.** The action stays enabled, so the block reads as a failed sale rather than a state; the banner's remedy button is labelled with the raw tool name ("Open terminate_crop", `outcome-banner.tsx:552-561`).
- **The sale deletes every field on the parcel, and the sheet does not say so.** The handler filters fields by parcel id (`leases.ts:1267`); the result only lists `clearedStands` (`:1118-1127`, `:1304`), not the number of fields or their crop history lost.
- **No structure warning.** `sell_land` never checks structures on the parcel (`leases.ts:1050-1117`), so the prompt's "This parcel contains your only grain bin" warning cannot appear before a sale that leaves the barn behind.
- **Structures have only a generic sale form and no held-asset copy.** `sell_structure` is reachable solely through the specialist fallback (`action-catalog.ts:2694-2717`); the asset slice prints resale and condition with an inspection verb (`observe-views.ts:1880-1888`), and nothing says "held asset - contributes to net worth, no sale available".
- **No net-worth statement.** Cash moves, but the land bucket change is neither shown nor linked (`finance-desk.tsx:887-917`).
- **No capital-gain honesty for a missing basis.** The engine refuses with `VALIDATION_ERROR` ("no engine cost basis") (`leases.ts:1154-1165`) rather than a labelled "gain not available - basis missing" line on the sheet.
- **No keep-versus-sell comparison.** The parcel's expected annual income or rent is not on the sheet, so the trade is invisible.
- **Raw ids on the parcel board.** Rows lead with the record id in mono before the label (`land-desk.tsx:288-300`), and the parcel table uses ids as row headers (`:406-415`).
- **No buyer exists in the core.** The sale is to the engine market; a buyer picker (`action-fields.ts:930-932`) has no projection behind it and must not be faked.
- **Empty state is generic.** "No parcel records reported." (`land-desk.tsx:371-372`) does not teach the holdings story or point at rentable parcels.

## Proposed UX

- **Holdings board** in the Land desk: parcel cards (label first, id as small mono), each with acreage, tenure chip, soil, a crop chip ("corn - harvest day 240") or "fallow", a structures count and an estimated value; below it a structures strip with type, condition and value, each card marked "sellable" or "held".
- **Parcel sheet** opened from a card: acreage, soil, tenure, current crop with stage and harvest day, structures on the parcel, estimated value, basis, capital gain, closing costs and net in a labelled money block; a keep line with expected annual income; a comparison sentence "Selling nets $X; keeping earned $Y last year".
- **Sell control** disabled while a crop stands, with the reason directly under it and `aria-describedby`, and three buttons beside it: Harvest, Abandon the crop (with a yield-loss estimate and a confirmation) and Wait.
- **Review step** before the deed moves: net proceeds, lost annual income, a structures-lost warning ("This parcel holds your only grain bin"), the number of fields removed, capital-gain tax note and cash after.
- **Settlement receipt** inside the dialog: gross, basis, gain, closing costs, mortgage payoff if any, net cash and cash after, with "View the land bucket" and "Done".
- **Structure card**: "Held asset - contributes to net worth, no sale available" with its value and a "What is this worth?" disclosure; if `sell_structure` is exposed, the same sale-sheet shape with its condition-scaled quote and the 3% commission plus transport.
- **Empty state:** "You own no land beyond your home farm. Parcels for rent are on the auction board."
- **Primary flow:** Holdings -> parcel card -> sheet -> resolve block -> review -> settle -> receipt -> land bucket.
- Keep it to two layers on screen: the holdings board and one parcel sheet.

## Data and server needs

- Surface the existing `assetSales.parcels` rows (`quoteCents`, `basisCents`, `netCashCents`, `enablingTool`) on the parcel sheet instead of a generic EngineSlice (`observe-views.ts:1856-1879`, `market-desk.tsx:1349-1353`).
- Add the parcel's crop stand (fieldId, crop, stage, harvest day), fields count and structures-on-parcel to the parcel projection, or join from `context.fields` and the structures slice client-side.
- `sell_land` already returns every settlement line (`leases.ts:1283-1305`); the receipt keeps them now (`settlement-preview.ts:37-50`), so the remaining work is labels, a preview-vs-receipt check and the NAV pair.
- Add a `sell_structure` catalog action or an explicit product decision that structures are not sellable in Guided Farm; the engine verb already exists (`structures.ts:186-354`).
- Structures slice: add name, use and a `saleable` flag beside resale and condition (`observe-views.ts:1880-1888`).
- Return or derive a NAV before/after pair for the sale so the receipt can state the land-bucket change.
- Parcel picker labels should lead with name and acreage; add a `parcelId` entity option so the field is chosen, not typed (`entity-options.ts:171-481`).
- A buyer field would need core work; until then the receipt should say "sold at market" rather than imply a buyer.

## Accessibility

- Keyboard path: holdings list -> parcel card -> sheet -> block buttons -> review -> receipt -> land-bucket link; Escape closes the sheet and returns focus to the parcel card.
- The block is text with the crop, acreage and date, not a greyed button alone; the reason is bound to the disabled control with `aria-describedby`.
- Values are tabular with acreage and `$` units; capital gain and net are signed and worded ("gain", "loss").
- The map, if added, has a list alternative; the current table is the alternative.
- Remedy buttons use player verbs ("Harvest the crop"), never `terminate_crop`.
- Reduced motion removes the parcel fly-out; the settlement appears instantly.
- At 360 px the sale sheet's line items and the map/list toggle stack in one column with no horizontal overflow, and the block buttons keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel is land with acreage, that a crop can be growing on it, and that a structure is a building tied to the farm.
- **Likely misconception:** land sells like a machine. Land carries a growing-crop block, capital gain, closing costs and a mortgage payoff, so the sheet must state "cannot sell while a crop is growing" before the Sell button.
- **First success:** open a small crop-free parcel, read value, gain, closing costs and net, and complete a sale that shows cash and the land bucket change.
- **Teaching order:** read holdings -> read the sheet -> hit the growing-crop block once -> resolve it by harvesting -> sell -> check net worth.
- **Safe practice:** the first sale is a small parcel with a simple net breakdown, and the block appears only after the sale basics are understood.

## Usability risks

- **Discovering the crop block only after pressing Sell** - prevention: the crop chip and the disabled Sell with its reason; recovery: the same card offers Harvest, Abandon and Wait.
- **Expecting structures to sell like land** - prevention: the held-asset state with no dead button; recovery: a "what is this worth" disclosure explains the net-worth role.
- **Reading gross value as the cheque** - prevention: the sheet leads with net after closing costs and gain; recovery: the receipt reconciles gross, costs and net against the preview.
- **Missing that the parcel holds a needed structure or all its fields** - prevention: named warnings before confirmation; recovery: cancel keeps the parcel.
- **Trust risk - a missing gain read as zero** - prevention: "gain not available - basis missing" instead of $0; recovery: the receipt shows the figure actually used.
- **A blocked sale that looks like a failed one** - prevention: the block is a card state, not an error toast, and nothing posts; recovery: it persists until resolved.
- **Trust risk - the preview read as a promise** - prevention: the preview is labelled as a dry run of the same engine; recovery: the receipt repeats the same lines with the settled state hash.

## Emotional experience and pacing

- **Before:** attachment to the land and a little greed at the estimated value.
- **During:** the tension of the block - harvest now, abandon, or wait - and the closing-cost arithmetic.
- **After:** a clean sense of a trade well made, tempered by losing the parcel's future income.
- **Peak and ending:** resolving the block is the peak; the settlement ticket and the changed land bucket are the ending. Remove the feeling of a hidden fee.

## Juice and feedback moments

- **Sale sheet preview** (level 1): the net line updates as the parcel is selected, with closing costs itemized; reduced motion: same; sound: none.
- **Blocked-sale card** (level 1): the corn acreage and harvest day pulse once beside the three options; reduced motion: static text with the date; sound: none.
- **Settlement** (level 2): the parcel tile leaves the holdings list while cash counts up; reduced motion: the tile greys out and the final cash appears; sound: paper tear, opt-in.
- **Structure held note** (level 0): the structure value sits quietly in the net-worth line with no animation; reduced motion: same; sound: none.

## Open questions

- Should the first sale be a whole parcel or a fraction, so the student feels the cost of losing income?
- Is "abandon the crop" clear enough, or does it need a yield-loss preview before it is offered?
- Do players understand capital gain at all, or is a one-line tax note the most the game should show?
- Should structures be sellable in Guided Farm, or is "held asset" the intended lesson?

## Acceptance criteria

- [ ] A student can open a parcel and see its value, gain, costs and net before selling.
- [ ] A parcel under a growing crop is blocked with the reason and at least one way forward, visible before Sell.
- [ ] Selling posts cash, removes the parcel and updates net worth, with the fields removed stated beforehand.
- [ ] No button is offered for an action that cannot happen; unsellable structures say so.
- [ ] The settlement receipt reconciles to the preview.
- [ ] Capital gain and closing costs are visible line items.
- [ ] A blocked sale leaves the farm unchanged and persists until resolved.
- [ ] No parcel id, tool name or JSON appears as the player-facing label; parcel and buyer are chosen from pickers (or the sale says "at market").
- [ ] The disabled Sell carries its reason in visible text, and a missing gain or value is labelled, never zero.
- [ ] The sheet shows net proceeds, lost annual income, structures lost and fields removed before confirmation.
- [ ] The receipt is in-dialog and reconciles gross, costs, gain and net.
- [ ] The parcel-to-sale path is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Land values, capital gain and closing-cost formulas are engine values (`leases.ts:1137-1179`); the UI displays them.
- A dedicated structure-sale path exists as an engine tool (`structures.ts:186-354`) but its product exposure is a catalog decision.
- Parcel ownership, leases and transfers come from the land/lease engine.
- NAV buckets for land and structures come from the scoring engine.
- There is no buyer in the sale path today; a named buyer is core work.
