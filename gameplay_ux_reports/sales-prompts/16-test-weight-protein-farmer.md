# Test weight and protein - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/16-test-weight-protein-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - test weight, protein and moisture are projected per lot and test weight has a gauge, but there is no band ladder with a price per band, no segregation value-loss preview, no malting contract card, and the crop-quality outlook the engine already computes for a lot is dropped from the wire.

## What the prompt asks for

- Quality visible at harvest: test weight, protein and the band each lands in.
- The price ladder per band, so one more tenth of a percent has a value.
- Nitrogen taught as a lever that raises protein but costs money and carries risk; the target is a band, not a maximum.
- Segregation rewarded: a high-protein lot is not blended away with a low-protein one.
- Malting and specialty contracts legible: requirements, premium, tolerance and rejection rules.
- An honest sample: one lab result, one unit, one time stamp.
- A Quality card, a band ladder, a segregation panel, a nitrogen planner link and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Test weight, protein and moisture on a lot | partial | partial | partial | Quality detail lines (`game/lot-quality.ts:92-125`); table moisture column (`market-depth.tsx:149`); tool previews in Manual. |
| Bands for each value | no | no | no | Values are unbanded; test weight gauge max 60 is a display scale, not a band (`lot-quality.ts:282-291`). |
| Price ladder per band | no | no | no | No component reads `GRADE_DISCOUNTS` or the malting premium; `get_quality_schedule` returns them with no screen (`tools/registry/quotes.ts:371-430`). |
| Sample with time stamp | partial | partial | no | `sample_lot` is an identity sample (`markets-specialty.ts:625-706`); no quality sample record with a date is shown. |
| Segregation warning | partial | no | no | `mixingWarning` text and bin-mixing dockage line (`lot-quality.ts:134-141,246-249`); no value lost before a merge. |
| Malting contract card | partial | partial | no | Contract records appear in the Market desk record list (`market-desk.tsx:736-780`); settlement applies malting (`logistics.ts:1825-1855`) but no offer card shows requirements, premium or penalty. |
| Nitrogen planner with a target band | no | no | no | Crop inputs show nutrient gauges and seed lots (`crop-desk.tsx:262`); no protein target, marginal cost or band-crossing chance. |
| Quality history | no | no | no | `RecordsDialog`/`RecordPage` list ids and fields only (`record-page.tsx:19-93`). |
| Settlement band line | partial | partial | no | `maltingApplied`/`maltingRevenueCents` appear in settle details (`logistics.ts:2107-2111`); the ticket has no protein or test-weight line (`settlement-preview.ts:54-70`). |
| Unit clarity (`%` vs `lb/bu`) | yes | yes | partial | Protein is `%`, test weight `lb/bu` (`lot-quality.ts:117-125`); glossary defines both (`glossary.ts:91-104`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- No band ladder: the engine publishes the grade/discount schedule and malting premium (`grade-discounts.ts`, `quotes.ts:371-430`) but no UI shows a band, a requirement or a price per band.
- The lot's `cropQualityOutlook` (potato rot share, sugar-beet storability, germination decay) is computed in `buildSalesObservationSlices` (`observe-views.ts:904-913,948`) and then dropped by the `SALEABLE_LOT_KEYS` whitelist (`_elysia/app/src/sessions/observation.ts:184-216`), so a real quality signal never reaches the player.
- `proteinPct` is a bare line with no gauge, band or sample date (`lot-quality.ts:123-125`); test weight gets a gauge with a made-up 60 lb/bu max (`:282-291`).
- Segregation is admonishment, not arithmetic: `mixingWarning` says combining lots lowers the grade (`:246-249`) but never shows the premium lost if the merge happens.
- The nitrogen planner is absent: nutrient gauges exist (`crop-desk.tsx:340`) but no target band, expected protein, marginal cost or chance of crossing a band.
- Malting contracts are records among many; requirements, tolerances and penalties are not surfaced before signing, and the premium is only visible after settlement (`logistics.ts:1825-1855`).
- No quality sample with a time stamp: `sample_lot` is about identity evidence, and lab values appear only as lot fields.
- The settlement ticket has no test-weight or protein line; the `explainTicketLine` text for protein (`settlement-preview.ts:345-348`) can only fire if the engine sends such a detail, which the ticket does not show as a band.

## Proposed UX

- **Quality card** on the lot row and harvest result: two labelled rows, `Test weight 58 lb/bu` and `Protein 12.8%`, each with a band chip (`feed`, `food`, `malting`), a small band ladder with the player's marker, and the sample date. Units are always visible; the marker is text-labelled, not colour-only.
- **Band ladder** (Market desk tab or inside the card): rows `Band | Requirement | Premium/Discount $/bu`, the player's lot highlighted, and a footer `what the next band needs` ("0.4% more protein would pay +$0.40/bu"). Fed by the canonical schedule, not a client table.
- **Segregation panel** in the Storage desk: bins and lots with their band, a `keep separate` warning when two lots would blend, and the value lost if blended - computed from the same dockage the settlement applies. The merge button is disabled until the warning is acknowledged.
- **Nitrogen planner link** from the crop card: target band, current expected protein (labelled estimate), cost of one more split, and the marginal value if it crosses a band, with the risk in words.
- **Malting contract card** in the Market desk: requirements (protein range, test weight, moisture, damage), premium, delivery window, tolerance and the penalty for missing the band, all as a plain list before the legal text; `Sign` and `Decline` with a shortfall preview.
- **Settlement ticket**: a band line (`Protein 12.8% - feed band -$0.12/bu = -$48`) and a malting premium line when earned, with `estimate` versus `settled` markers.
- **Quality history** in Records: samples by year with the band and the realized price, so a student can see whether the target moved the check.
- **Empty state**: "No samples yet. Harvest a crop or sample a stored lot."

Primary flow: harvest -> Quality card (values, bands, marker) -> ladder -> segregate into bins -> nitrogen decision during the season -> malting offer -> sign or decline with the shortfall preview -> settlement with the band line.

## Data and server needs

- Add `cropQualityOutlook` to `SALEABLE_LOT_KEYS` (`observation.ts:184-216`) and the `SaleableLotView` type (`protocol.ts:644-676`); the engine already computes it (`observe-views.ts:904-913,948`).
- Project a quality sample record with `sampleDay`, lab, test weight, protein, moisture and band; one authoritative result per lot.
- Project the band ladder per crop from canonical tables, or a read-only route wrapping `get_quality_schedule` (`quotes.ts:371-430`).
- Add protein/test-weight band fields to the sale preview and settle details, and a band line to the ticket labels (`settlement-preview.ts:54-70`).
- Add a segregation preview: lots in a bin, blended band, value before/after, using the existing bin-mixing dockage path (`logistics.ts:1728-1739`).
- Project the nitrogen-to-protein response as an estimate with a band-crossing chance, clearly labelled provisional.
- Add malting contract terms to a desk slice (`ContractTermsView` in `protocol.ts` already carries fee bands and defaults).

## Accessibility

- Bands are named and numbered; colour is secondary and the marker has a text label.
- Protein and test weight always show units (`%`, `lb/bu`) and the sample date; the two are never swapped.
- The ladder is a table with headers, not a graphic only; the marker row is announced.
- Malting contracts are summarized in a plain list before the legal-style text.
- Reduced motion disables the marker slide; the number update carries the meaning.
- Numbers use tabular figures; the ticket line is readable at 200% zoom.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested grain sample and has seen a price per bushel.
- **Likely misconception:** more protein is always better, or high- and low-protein lots can be blended freely. The ladder must show the target band (a malting band is a range, not a maximum), and blending must show the value gained or lost before it happens.
- **First success:** sample a lot, read its band, and sell it to a buyer paying for that band with the band line applied on the ticket.
- **Teaching order:** sample at harvest -> read test weight and protein bands -> segregate lots -> plan a nitrogen split -> a malting contract. The contract appears only after the student has seen one band price.
- **Safe practice:** the ladder and the sample result are read-only, the nitrogen planner shows cost and expected gain before a split is committed, and a `Practice, unranked` run lets the student sign and miss a malting contract without a ranked loss.

## Usability risks

- **Blending a premium lot into a feed lot** - prevention: the segregation panel warns and shows the value lost before the merge, and the merge needs an acknowledgment; recovery: the history explains the blended band.
- **Treating a protein estimate as a settlement** - prevention: the nitrogen planner labels expected protein as an estimate and the ticket uses the lab sample; recovery: the sample is the one authoritative result, shown with its date.
- **Signing a contract without reading tolerances** - prevention: the contract card lists requirements and penalties before signing; recovery: the shortfall preview offers buy grain, negotiate or accept the penalty.
- **Trust risk - wrong unit or stale sample** - prevention: `%` and `lb/bu` are always labelled, and every sample carries a date with a `stale` marker after the crop year; recovery: a `Retest` action replaces the value and stamps a new date.

## Emotional experience and pacing

- **Before:** curiosity about the sample report card.
- **During:** craft - nitrogen timing as a lever, segregation as care.
- **After:** pride when a lot hits the malting band; a fair feed price when it does not.
- **Peak and ending:** the malting contract offer is the peak; the settlement ticket with the band line is the ending. Remove the feeling that the band is a lottery.

## Juice and feedback moments

- **Sample result** (level 2): test weight and protein fill the ladder and the player's marker settles on its band; reduced motion: static marker; sound: none.
- **Band crossed** (level 2): the marker moves into the next band and the price line updates with a brief emphasis; reduced motion: number update; sound: one soft chime, opt-in.
- **Contract signed** (level 3 milestone): the premium and tolerances stamp onto the contract; reduced motion: static contract; sound: none.
- **AI cockpit quality decision** (level 0-1): the model reading the sample and choosing a band buyer appears as static chips with the `AI` autonomy label; no chime; sound: none.

## Open questions

- Do students target a band or chase the maximum? The ladder's wording decides a lot.
- Is segregation understood before the first blended loss?
- Does a malting premium teach quality better than a feed discount?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The harvest sample shows test weight, protein, band and sample time.
- [ ] The band ladder shows the price effect of each band.
- [ ] Segregation warns about value lost to blending before it happens.
- [ ] A malting contract shows its requirements and penalties before signing.
- [ ] The settlement ticket applies the same band the player saw.
- [ ] The same seed produces the same samples, bands and settlements.

## Core dependencies (out of scope)

- The nitrogen-to-protein response and whether that protein reaches the harvested lot and the grade.
- The malting quality rule and whether its premium reaches settlement.
- Yield and quality interplay, plus the band tables and buyer requirements.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No band ladder: the engine publishes the grade/discount schedule and malting premium (`grade-discounts.ts`, `quotes.ts:371-430`) but no UI shows a band, a requirement or a price per band.
  - The lot's `cropQualityOutlook` (potato rot share, sugar-beet storability, germination decay) is computed in `buildSalesObservationSlices` (`observe-views.ts:904-913,948`) and then dropped by the `SALEABLE_LOT_KEYS` whitelist (`_elysia/app/src/sessions/observation.ts:184-216`), so a real quality signal never reaches the player.
  - `proteinPct` is a bare line with no gauge, band or sample date (`lot-quality.ts:123-125`); test weight gets a gauge with a made-up 60 lb/bu max (`:282-291`).
  - Segregation is admonishment, not arithmetic: `mixingWarning` says combining lots lowers the grade (`:246-249`) but never shows the premium lost if the merge happens.
  - The nitrogen planner is absent: nutrient gauges exist (`crop-desk.tsx:340`) but no target band, expected protein, marginal cost or chance of crossing a band.
  - Malting contracts are records among many; requirements, tolerances and penalties are not surfaced before signing, and the premium is only visible after settlement (`logistics.ts:1825-1855`).
  - No quality sample with a time stamp: `sample_lot` is about identity evidence, and lab values appear only as lot fields.
  - The settlement ticket has no test-weight or protein line; the `explainTicketLine` text for protein (`settlement-preview.ts:345-348`) can only fire if the engine sends such a detail, which the ticket does not show as a band.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
