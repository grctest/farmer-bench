# Barley - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/11-barley.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - barley plants, stresses, harvests, stores and sells through the generic Crop, Storage and Market desks, and the engine already grades malting against a 9-12.5% protein band, a DON reject index, a 95% germination standard and a 13.5% moisture limit, decaying germination in storage and regrading malting to feed in place, but the dashboard shows protein with no band, never shows germination or the wet-heading window, has no N plan card, no malting-versus-feed gate and no straw panel.

## What the prompt asks for

- A barley field page with field id, stand stage and GDD, nitrogen applied, preceding cereal, malting contract, harvest and drying work orders, bins and opening NAV.
- A named trigger and the public action that reaches it: late planting, nitrogen overshoot, a skipped fungicide, shatter or lodging, wet harvest, a hot bin or a buyer rejection.
- The first persisted consequence: stand, protein, disease pressure, moisture, inventory, work order or liability.
- Bounded delayed degradation: heat and pod loss, protein drift outside the malting band, germination drop, shrink, DON and sample risk and grade dock, in integer bushels.
- Spread: Fusarium from a preceding cereal, wet lots damaging shared bins, rejected malting lots reaching feed buyers and cash.
- Persistence across tick, phase and year boundary: failed stand, rotation pressure, stubble and straw residue, hot-bin state, malting-grade loss and receivables.
- Observation before the premium is irreversibly lost: heading date, projected protein, Fusarium risk, harvest moisture and bin heat.
- Recovery priced once with residual damage kept: re-drying, aeration, reconditioning, re-grading to feed, replant or contract fallback.
- Refusal and valuation through every outlet: a feed or DON lot must never be paid at the malting price.
- Settlement reconciled exactly once across inventory, shrink, drying, freight, cash, receivables, liabilities and NAV.
- The protein meter against the band, the source specification and any plan-stated band shown side by side rather than averaged.
- Warnings for heading in heat, protein near the limit, a wet Fusarium window, falling germination, bin heating and DON risk; never hide a feed downgrade, a DON refusal, a germination loss or a partial recovery.
- Estimates labelled: projected protein and DON risk are estimates; the settled grade and price are not.
- A barley empty state: "No barley yet. Plant from the Crops desk; the malting premium starts with the N plan."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barley field page: stage/GDD, N applied, preceding cereal, contract, work orders, bins, NAV | partial | partial | partial | Field cards show stage, GDD%, soil temp/water and rain (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`), and "After <crop>" names the predecessor (`crop-desk.tsx:1031-1038`). N applied, malting contract, heading date and NAV are absent. |
| Protein meter against the malting band | partial | partial | no | The lot passport prints `Protein X%` with no band (`src/_astro/src/game/lot-quality.ts:123-125`), while the engine's canonical band is 9-12.5% (`src/farmbench/engine/crop-quality.ts:1860-1866`). No source-versus-plan comparison exists. |
| N plan card with applied/planned N and projected protein | no | partial | no | `fertilise_field` is a generic form (`src/_astro/src/game/action-catalog.ts:101-108`) and the season plan never projects protein (`src/_astro/src/game/season-plan.ts:30-109`). |
| Heading Fusarium card with the wet-window warning and spray action | partial | partial | no | Fusarium head blight is a field pest profile (`src/farmbench/engine/observe-views.ts:2692`) listed in the pest desk with pressure and threshold (`src/_astro/src/components/game/pest-desk.tsx:534-553`, `:760-770`); there is no heading-date card or wet-window warning on the crop page. |
| Germination card with storage decay and DON risk | no | partial | no | The engine decays germination (1/5/12 points per 30 days) and regrades malting to feed (`crop-quality.ts:1480-1590`, `:2149-2170`), but `SaleableLotView` has no germination field (`src/_elysia/app/src/protocol.ts:647-679`), so the UI cannot show a count. Mycotoxin risk is shown (`lot-quality.ts:149-156`). |
| Sale gate: malting versus feed per outlet with each gate | partial | partial | no | The quote lists grade discount, moisture, protein and mycotoxin (`lot-quality.ts:37-244`), but the sale wizard is a lot/channel picker with no malting-versus-feed comparison (`src/_astro/src/components/game/grain-sale-wizard.tsx:88-141`); contract terms live in the market desk (`src/_astro/src/components/game/market-desk.tsx:707`, `:742`). |
| Straw panel: bales, moisture, buyer quote, residue note | partial | partial | no | `sell_forage` exists in the catalog (`action-catalog.ts:880-887`) and `ForageLotView` carries moisture, quality, heating and combustion risk (`protocol.ts:1138-1153`), but no straw panel appears on the crop desk. |
| Warnings: heading heat, protein limit, wet window, germination, bin heat, DON | partial | partial | no | Alerts appear as loss text (`crop-plan.ts:365-389`) and bin badges (`crop-desk.tsx:1210-1215`); bin heating is a passport flag (`lot-quality.ts:441-446`). No heading or protein warning. |
| Dry / aerate with a germination-protecting preview | partial | partial | no | Generic storage actions exist (`action-catalog.ts:586-593`) and the passport shows moisture, temperature and ventilation (`lot-quality.ts:411-423`); no germination effect is previewed. |
| Test protein before sale | partial | partial | no | Protein is a stored fact (`lot-quality.ts:123-125`); `sample_lot` is in the catalog (`action-catalog.ts:643-649`) but is not framed as a malting test. |
| Feed regrade with the premium loss itemised | partial | partial | no | The engine regrades in place (`crop-quality.ts:1480-1590`, `:2324-2350`); the UI shows the resulting grade string only in the passport (`lot-quality.ts:394-400`). |
| Estimates labelled apart from settled values | partial | partial | no | The stand forecast is labelled "(estimate …)" (`src/_astro/src/components/game/field-stand-card.tsx:145-153`); protein and DON are not shown as estimates anywhere. |
| Barley empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the barley copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- No protein band in the UI: the engine's 9-12.5% band (`crop-quality.ts:1866`) is invisible next to the raw protein line (`lot-quality.ts:123-125`), so the player cannot see a malting lot drifting out of spec.
- Germination is engine-only: the decay and the 95% malting standard (`crop-quality.ts:1929-1931`, `:2149-2170`) never reach the client because the protocol lot view has no germination field (`protocol.ts:647-679`).
- The DON gate is half-shown: the mycotoxin index appears (`lot-quality.ts:149-156`) but the 50 reject threshold (`crop-quality.ts:1868`) and the wet-heading cause are not.
- The N overshoot is invisible until sale: the fertilise form (`action-catalog.ts:101-108`) has no protein projection, and the season plan (`season-plan.ts:30-109`) has no protein line.
- There is no malting-versus-feed comparison and no fallback factor at sale (`grain-sale-wizard.tsx:88-141`).
- Straw is engine-only on the crop side: `sell_forage` exists (`action-catalog.ts:880-887`) but no panel shows bales, moisture, quote or residue.
- The test-weight gauge uses a 60 lb/bu scale and warns below 54 (`lot-quality.ts:282-291`), which a normal 48-50 lb/bu barley lot trips - a permanent false alarm.
- Fusarium from a preceding cereal is not named: the rotation hint (`crop-plan.ts:216-247`) prints only "After <crop>" and never the shared-host warning (`crop-quality.ts:1621`).
- The generic harvest-moisture note is 15% (`crop-plan.ts:338-344`), while malting storage refuses above 13.5% (`crop-quality.ts:1926-1927`).
- No barley, malting, germination or DON terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).

## Proposed UX

- **Barley field page** from the Crop desk barley card: header with acres, stage, GDD against 1,100 at the 4/28 base, heading date, stand, moisture and the malting contract.
- **Protein meter:** "Protein 11.4% · malting band 9.0-12.5% · source: catalog spec" with the band shaded and a second marker when a plan states a different band ("plan says 9.5-12.0%; they differ"), never averaged.
- **N plan card:** applied and planned N, the projected protein after each pass, and "protein rises ~0.1 per 10 lb N; malting premium ends above 12.5%".
- **Heading card:** heading date, Fusarium pressure and the wet-window warning from the weather forecast, with a spray action and the bee caution.
- **Germination card:** the harvest count, decay per 30 days at the current moisture and heat, the 95% malting standard and the DON risk, with the feed route priced beside it.
- **Sale gate:** malting and feed columns per outlet (`coop_contract`, `spot_elevator`, `feed_mill`), each gate's threshold, the net per outlet and a fallback path.
- **Straw panel:** bales, moisture, buyer quote and the mulch/residue note for next season.
- **Primary flow:** Crops desk → barley card → field page → N or heading warning → action → preview (protein effect, DON risk, price per outlet) → confirm → journal → bin → gate → ticket.

## Data and server needs

- Type `TurnContext.fields` (`protocol.ts:1199`) with heading date, stage, gddFraction, stand, moisture, N applied, projected protein and disease pressure.
- Add `germinationPct`, `donRiskPct` and `proteinBand` to `SaleableLotView` (`protocol.ts:647-679`) so the malting gate can be explained.
- Add a malting-versus-feed comparison section to the sales desk projection (`src/_astro/src/game/desk-views.ts:5-12`) with each outlet's gates.
- Expose the straw lot through `ForageLotView` on the crop page (`protocol.ts:1138-1153`).
- Structure the Fusarium/wet-window warning from the field pest and weather projections (`observe-views.ts:2692`; `src/_astro/src/game/field-stand-card.tsx:133-154`).
- Carry the plan-stated protein band, when a plan carries one, beside the catalog band from `MALTING_PROTEIN_BAND_PCT` (`crop-quality.ts:1866`).
- Replace the 15% generic harvest note (`crop-plan.ts:338-344`) with the crop's own moisture gates read from the catalog.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → barley card → field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Protein, DON, germination and malting status are icon plus text, never colour alone; the band is written as numbers beside the meter.
- Numbers in %, bu/ac, bu and ¢/bu, tabular; protein always shows its band and its source.
- Reduced motion freezes the heading and gauge animations; sound is opt-in.
- Plain copy for protein, germination, DON and malting grade, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** malting barley needs protein in a band, live germination and low DON; nitrogen raises protein.
- **Likely misconception:** "more nitrogen means more money." The N card must show protein rising and the malting premium falling at the top of the band.
- **First success:** a protein reading inside the band at the malting buyer.
- **Teaching order:** plant window → N and protein → heading disease → harvest moisture → germination in storage → malting versus feed.
- **Safe practice:** Practice mode with two N rates side by side and a feed outlet that always accepts the downgrade.

## Usability risks

- **The protein band is ambiguous** - prevention: the UI shows the source specification and any plan-stated band side by side, with a note that they differ; recovery: the buyer's actual decision is shown with its threshold.
- **An N overshoot is invisible until sale** - prevention: the protein projection updates as N is applied; recovery: the feed price and the premium loss are itemised.
- **DON is mistrusted** - prevention: the ticket names the test and the threshold; recovery: the history shows the wet heading window.
- **Germination loss is discovered late** - prevention: the storage card shows the count decaying; recovery: the feed route and the premium loss are explicit.

## Emotional experience and pacing

- **Before:** ambition - this is the premium small grain.
- **During:** tension at heading and nitrogen, then a careful harvest and storage watch.
- **After:** pride at a malting ticket, or the honest sting of a feed downgrade.
- **Peak and ending:** the peak is the protein reading landing inside the band; the ending is the buyer's grade decision. Remove arrogance, keep the craft.

## Juice and feedback moments

- **Protein settles** (level 2): the meter eases to the reading with the band shaded; reduced motion: final reading; sound: none.
- **Malting accepted** (level 3): the buyer's stamp lands and the premium line appears; reduced motion: final stamp; sound: one warm chime, opt-in.
- **Feed downgrade** (level 2): the ticket reprints at the feed price with a thud, not fanfare; reduced motion: final ticket; sound: one dull tone, opt-in.

## Open questions

- Which protein band should the game treat as canonical when the source and the plan disagree?
- Is the malting premium best taught by the N plan or by the first downgrade?
- Should straw be a separate contract or folded into the malting ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The protein meter shows the malting band and flags a disagreement between source and plan bands.
- [ ] Excess nitrogen visibly raises protein and lowers malting eligibility.
- [ ] DON and germination gates apply at every outlet.
- [ ] A feed lot can never be paid at the malting price.
- [ ] The wet-bin and straw outcomes settle once each.

## Core dependencies (out of scope)

- Protein-from-nitrogen, germination decay and DON models are engine calibration (`src/farmbench/engine/crop-quality.ts:1860-1940`, `:2144-2170`).
- Malting grade gates, test-weight bands and discounts are catalog and engine truth.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No protein band in the UI: the engine's 9-12.5% band (`crop-quality.ts:1866`) is invisible next to the raw protein line (`lot-quality.ts:123-125`), so the player cannot see a malting lot drifting out of spec.
  - Germination is engine-only: the decay and the 95% malting standard (`crop-quality.ts:1929-1931`, `:2149-2170`) never reach the client because the protocol lot view has no germination field (`protocol.ts:647-679`).
  - The DON gate is half-shown: the mycotoxin index appears (`lot-quality.ts:149-156`) but the 50 reject threshold (`crop-quality.ts:1868`) and the wet-heading cause are not.
  - The N overshoot is invisible until sale: the fertilise form (`action-catalog.ts:101-108`) has no protein projection, and the season plan (`season-plan.ts:30-109`) has no protein line.
  - There is no malting-versus-feed comparison and no fallback factor at sale (`grain-sale-wizard.tsx:88-141`).
  - Straw is engine-only on the crop side: `sell_forage` exists (`action-catalog.ts:880-887`) but no panel shows bales, moisture, quote or residue.
  - The test-weight gauge uses a 60 lb/bu scale and warns below 54 (`lot-quality.ts:282-291`), which a normal 48-50 lb/bu barley lot trips - a permanent false alarm.
  - Fusarium from a preceding cereal is not named: the rotation hint (`crop-plan.ts:216-247`) prints only "After <crop>" and never the shared-host warning (`crop-quality.ts:1621`).
  - The generic harvest-moisture note is 15% (`crop-plan.ts:338-344`), while malting storage refuses above 13.5% (`crop-quality.ts:1926-1927`).
  - No barley, malting, germination or DON terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
