# Barley - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/11-barley.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, leaning weak. The dashboard has the vocabulary — a glossary entry for protein and DON, a measured protein line on a tested lot, a malting-buyer refusal message and a generic sale gate — but the two numbers that decide this crop never reach a Guided Farm screen before the buyer does. A comment claims projected grain protein is "on the barley field read", yet no such surface exists in the current tree: that is the notable new finding. Nitrogen is shown as an MRTN/soil-N advisory with an explicit "advisory" disclaimer, not as a protein-band tradeoff, so the premium trapdoor is invisible until settlement.

## What the prompt asks for

- Baseline: barley field id, stage/GDD, nitrogen applied, preceding cereal, malting contract, harvest/drying work orders, bins and opening NAV.
- Trigger in the player's words: late planting, nitrogen overshoot, a skipped fungicide, shatter or lodging, wet harvest, a hot bin or a buyer rejection.
- Immediate damage: the first persisted stand, protein, disease-pressure, moisture, inventory, work-order or liability change.
- Delayed degradation with bounds and integer bushels: heat/pod loss, protein drift outside the malting band, germination drop, shrink, DON, sample risk and grade dock.
- Spread: Fusarium from a preceding cereal, wet lots damaging shared bins, rejected malting lots reaching feed buyers and cash.
- Persistence: failed stand, rotation pressure, stubble/straw residue, hot-bin state, malting-grade loss and receivables across the year boundary.
- Observation: heading date, projected protein, Fusarium risk, harvest moisture and bin heat before the premium is irreversibly lost.
- Recovery priced once: re-dry, aerate, recondition, re-grade to feed, replant or contract fallback, with residual damage kept.
- Refusal and valuation: protein, moisture, germination and DON consumed identically at every outlet — a feed or DON lot must never pay the malting price.
- A protein meter that shows the source band and any plan-stated band side by side, labels the projection an estimate until a test, and keeps the malting outlet disabled with the failing gate written in text.
- Settlement: inventory, shrink, drying, freight, cash, receivables, liabilities and NAV reconciled exactly once.

## Current UX support

Legend: yes = named surface today; partial = generic gauge, advisory or record dump; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: id, stage/GDD, heading, stand, moisture | partial | partial | no | `fieldStress` chips `src/_astro/src/game/crop-plan.ts:73,117,168-172`; no heading date field on any card |
| Protein meter against the malting band | no | partial | no | Measured protein only `src/_astro/src/game/lot-quality.ts:125-126`; comment promises a "barley field read" that does not exist `src/_astro/src/game/input-plan.ts:564-565`, `src/_astro/src/components/game/crop-desk.tsx:1369-1373` |
| Nitrogen plan with a protein projection and overshoot risk | partial | partial | no | `nitrogenPlannerViews` shows soil N, MRTN and price `src/_astro/src/game/input-plan.ts:567`; advisory disclaimer `crop-desk.tsx:1369-1374`; no protein projection |
| Split-N bounded input with live protein effect | no | partial | no | Split staging lives only in the fertilize work-order preview per the comment `input-plan.ts:563-565`; no protein line in the form |
| Heading Fusarium card with the wet-window warning | no | partial | no | Glossary defines DON `src/_astro/src/game/glossary.ts:163`; `mycotoxinRiskIndex` renders only above zero `src/_astro/src/game/lot-quality.ts:151-156` |
| Germination card with storage decay | no | partial | no | `germinationPct` exists in seed-lot projection only `src/_elysia/app/src/sessions/observation.ts:2908-2910`; no storage card reads it |
| Sale gate: malting vs feed per outlet, gates shown | partial | partial | no | `grainSaleGate` `src/_astro/src/game/sale-estimate.ts:189`; malting refusal copy `src/_astro/src/game/language.ts:738`; engine docks protein/DON/germination `src/farmbench/engine/market-sale-paths.ts:434-443` |
| Feed lot never paid at the malting price | partial | partial | partial | Engine owns grade gates (`market-sale-paths.ts:434`); UI has no row that distinguishes the two prices |
| Bin heat, aerate and re-dry recovery | partial | yes | no | Storage passport `src/_astro/src/components/game/storage-desk.tsx:242-312`; `aerate` `src/_astro/src/game/action-fields.ts:193` |
| Rotation pressure from a preceding cereal | no | no | no | `rotationHint` names only a generic previous crop `src/_astro/src/game/crop-plan.ts:516` |
| Straw bales, moisture and buyer quote panel | no | no | no | No straw surface; byproduct accounting is engine-only |
| Year-boundary persistence of grade loss and residue | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no malting-loss carry line |
| Estimates labelled vs settled | partial | partial | no | MRTN called an estimate `crop-desk.tsx:1366`; settled receipt details `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Settlement: shrink, freight, cash, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- There is no protein meter. Two separate comments assert projected protein is shown on "the barley field read" (`input-plan.ts:564-565`, `crop-desk.tsx:1369-1373`), but a search of the current frontend finds no barley-specific field card; only `lot-quality.ts:125-126` prints a measured protein on a lot. The promise and the surface have diverged — this is a stale-reference finding, not a real screen.
- Nitrogen is advisory-only: `nitrogenPlannerViews` (`input-plan.ts:567`) shows soil N, MRTN and price per pound, and the crop-desk copy explicitly disclaims MRTN as advisory (`crop-desk.tsx:1369-1374`). Nothing connects an extra N pass to protein rising or the malting premium falling.
- The protein band has no source-or-plan comparison. `glossary.ts:124-128` defines protein generically; no card shows 12–13% against a source specification, so the prompt's central "two bands" conflict cannot be represented.
- DON is invisible before it is positive: `lot-quality.ts:151-156` renders the index only when above zero, and `observation.ts:2908-2910` publishes germination only for seed lots, not harvested grain. "Not tested" and "clean" are indistinguishable.
- Germination decay in storage has no surface; `germinationPct` is a seed-lot field, not a storage-lot field in `STORAGE_LOT_KEYS` (`observation.ts:505-534`).
- Fusarium/heading risk has no card; only a malting-buyer rejection line exists (`language.ts:738`).
- The sale gate is generic moisture/sample/PHI (`sale-estimate.ts:189`) while the engine docks protein, DON and germination (`market-sale-paths.ts:434-443`); no outlet row carries the malting band or a disabled reason in text.
- There is no straw panel or byproduct line anywhere in the dashboard, though the prompt requires one.
- `saleFamily` would route a `lb`/`bu` barley lot by unit before crop (`grain-sale-wizard.tsx:21-40`); a `bu` lot is fine, but a byproduct lot in `lb` is not.

## Proposed UX

- **Entry:** Crops desk → Barley field → a barley panel with N-plan, Protein, Heading, Germination and Sale-gate cards; reuse the existing crop desk (`office-dialog.tsx:86,277`) and the nitrogen advisory rows (`crop-desk.tsx:1361-1374`) rather than adding a desk.
- **Protein meter:** a banded meter showing measured protein (once tested) against the source band and any plan-stated band side by side, with a note "Source 12–13%, plan 12.5% — these differ, the buyer decides". Before a test it reads "projected, not measured" with an estimate underline. This finally implements the promise in `input-plan.ts:564-565`.
- **N-plan card:** applied and planned nitrogen in lb/ac, the projected protein estimate against the band, and the malting premium at risk. A split-N control bounded to the plan rate, defaulted to the remaining plan, updates the projection live — calm, level 1, no animation while typing.
- **Heading card:** Fusarium risk as a band with the source (preceding cereal, wet window), the spray action in-window, and the wet-heading warning in words.
- **Germination card:** count, its decay in storage and the DON risk, with a Test action that replaces the estimate with the measured value.
- **Sale gate:** outlet rows `coop_contract`, `spot_elevator`, `feed_mill`, each with its gates; a malting row disabled as "malting — protein above band" or "germination below 90%" in text, with the feed row still enabled at its price. No relabel control exists.
- **Straw panel:** bales, moisture, buyer quote and the mulch/residue note for next season.
- **Receipt:** protein reading, moisture, germination, DON and the malting-or-feed price on one screen with "Do another" (`action-dialog.tsx:1043,1129`).
- **Empty state:** "No barley yet. Plant from the Crops desk; the malting premium starts with the N plan."

## Data and server needs

- Publish `proteinPct` beyond a tested lot (`protocol.ts:1182`) and add a projected-protein estimate with its basis to the barley field observation, so the promised "field read" becomes real.
- Publish germination for harvested/storage lots, not only seed lots (`observation.ts:2908-2910`), plus a DON test state of `not-tested | result`.
- Publish the preceding cereal and a Fusarium pressure band on the field card, and the source/plan protein bands next to each other.
- Keep the engine's per-outlet gates (`market-sale-paths.ts:434-443`) on the wire so the UI can name the failing gate rather than invent one.
- Add straw byproduct fields to the lot projection; today they are engine-only.
- Redaction/privacy: a coop contract rate is a counterparty term — show the player's own quote, not another grower's.

## Accessibility

- Keyboard path: Crops desk → barley field → action → confirm; the N input and steppers are 44 px targets.
- Protein, DON, germination and malting status are icon plus text, never colour alone (`global.css:216`).
- Numbers in %, bu/ac, bu and ¢/bu with tabular figures; the meter's accessible name reads "Protein 12.4 percent, malting band 12 to 13" in words.
- At 360 px the field page, protein meter and sale gate have no horizontal overflow.
- Reduced motion freezes the heading/gauge animation; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean with the sale dialog open, and Escape returns focus to the barley card.

## Player mental model and learnability

- **Prerequisites:** malting barley needs protein in a band, live germination and low DON; nitrogen raises protein.
- **Likely misconception:** "more nitrogen means more money." The N card must show protein rising and the premium falling at the top of the band.
- **First success:** a protein reading inside the band at the malting buyer.
- **Teaching order:** plant window → N and protein → heading disease → harvest moisture → germination in storage → malting versus feed.
- **Safe practice:** Practice mode with two N rates side by side and a feed outlet that always accepts the downgrade.

## Usability risks

- **The protein band is ambiguous** - prevention: show the source specification and any plan-stated band side by side with a note that they differ; recovery: the buyer's actual decision names its threshold.
- **An N overshoot is invisible until sale** - prevention: the projection updates as N is applied; recovery: the feed price and the loss are itemised on the ticket.
- **The protein projection is read as a lab result** - prevention: label it "estimate" until the lot is tested; recovery: the test action replaces it with the measured value.
- **A malting outlet is disabled with no visible reason** - prevention: the row reads "malting — protein above band" or "germination below 90%" in text; recovery: feed stays enabled at its price.
- **DON is mistrusted** - prevention: the ticket names the test and threshold; recovery: the history shows the wet-heading window.

## Emotional experience and pacing

- **Before:** ambition — this is the premium small grain.
- **During:** tension at heading and nitrogen, then a careful harvest and storage watch.
- **After:** pride at a malting ticket, or the honest sting of a feed downgrade.
- **Peak and ending:** the peak is the protein reading landing inside the band; the ending is the buyer's grade decision. Remove arrogance, keep the craft — a downgrade is a fact, not a punishment.

## Juice and feedback moments

- **Protein settles** (level 2): the meter eases to the reading with the band shaded; reduced motion: final reading; sound: none.
- **Malting accepted** (level 3, earned): the buyer's stamp lands and the premium line appears; reduced motion: final stamp; sound: one warm chime, opt-in (`ui-state.ts:85`).
- **Feed downgrade** (level 2): the ticket reprints at the feed price with a thud, not fanfare; reduced motion: final ticket; sound: one dull tone, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Which protein band is canonical when the source and the plan disagree, and does the player get to see the conflict or only the buyer's verdict?
- Is the malting premium best taught by the N plan or by the first downgrade?
- Should straw be a separate contract or folded into the malting ticket, given there is no straw surface today?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The protein meter shows the malting band and flags a disagreement between source and plan bands.
- [ ] Excess nitrogen visibly raises protein and lowers malting eligibility.
- [ ] DON and germination gates apply at every outlet; a feed lot can never be paid the malting price.
- [ ] The wet-bin and straw outcomes settle once each.
- [ ] Split N is bounded to the plan rate, labelled lb/ac and defaulted to the remaining plan.
- [ ] The malting outlet is disabled with the failing gate in text, and feed remains selectable.
- [ ] The protein projection is labelled an estimate and replaced by the measured reading after a test.
- [ ] The sale receipt shows protein, moisture, germination and DON on one screen.
- [ ] The sale gate is 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Protein-from-nitrogen, germination-decay and DON/Fusarium models are engine calibration (`src/farmbench/engine/market-sale-paths.ts:434-443`); the UI only displays them.
- Malting grade gates, test-weight bands and discounts are catalog and engine truth.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles tickets, never recomputes.
- Any value the engine does not publish (e.g. germination on a grain lot, DON before a test) keeps an honest unavailable state rather than a UI estimate.
