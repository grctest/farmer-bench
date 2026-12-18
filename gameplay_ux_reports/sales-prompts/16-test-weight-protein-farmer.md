# Test weight and protein - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/16-test-weight-protein-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - test weight and protein are published on the lot with a catalog-scaled test-weight gauge, and the bin-mixing dockage now appears as a named line, but there is no band ladder, no price effect per band, no segregation value-lost figure, and no malting-contract surface; protein is a bare percentage with no band, buyer meaning or sample timestamp, and the `Sample a lot` action does not actually produce a quality sample.

## What the prompt asks for

- Quality visible at harvest: test weight, protein and the band each one lands in.
- The price ladder per band, so one more tenth of a percent has a visible worth.
- Nitrogen taught as a lever that can raise protein but costs money and carries risk; the target is a band, not a maximum.
- Segregation rewarded: a high-protein lot must not be blended away with a low-protein one.
- Malting and specialty contracts made legible: requirements, premium, tolerance and rejection rules.
- An honest sample: one lab result, one unit, one timestamp.
- Guided Farm: a Quality card on the harvest banner and lot card, a protein-target suggestion in season, the elevator band ladder.
- Manual: the lab sample action, lot segregation tool, malting contract form and Records -> Crops -> Quality.
- AI cockpit: a decision card reading the sample, choosing a band buyer and signing or declining a contract.
- A sample dialog with lot and lab pickers (the lab carries cost and lead time), a nitrogen planner with the price effect on each target-band option, and a split quantity bounded to the allowed nitrogen with a unit chip.
- Screens: quality card, band ladder, malting contract offer, segregation panel, nitrogen planner link, empty state.
- Feedback: both values, the band hit, the premium or discount and the next band's gap; nitrogen cost and expected gain phrased as an estimate; a ticket line for test weight and protein; blending value lost or gained before confirmation; contract penalty before delivery; a receipt for the sample, sale and contract.
- Progression, failure and recovery, consultant/automation hooks, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Quality card with test weight, protein and band | partial | partial | no | Quality detail lists test weight (`lb/bu`) and protein (`%`) (`lot-quality.ts:119-127`; `market-depth.tsx:124-165`); test weight has a gauge (`lot-quality.ts:300-315`), protein none; neither carries a band. |
| Band ladder with a price per band | no | no | no | No grain quality-band table anywhere; the `band` on buyer rows is buyer standing (`buyer-card.tsx:66-68`); a grade-ladder pattern exists outside grain (e.g. `florist-bench.tsx:497-520`). |
| Protein target suggestion in season | no | no | no | The nitrogen planner is agronomic N advice with MRTN cost (`input-plan.ts:527-548`, `input-plan.ts:564-566`; `crop-desk.tsx:1340-1376`), not a protein-band target. |
| Segregate lots by band | partial | partial | no | Bin-mixing dockage warning (`lot-quality.ts:264-267`; `market-depth.tsx:135-137`) and a per-structure lot list (`storage-desk.tsx:517-545`); no band-based routing or value lost. |
| Malting contract with requirements, premium, tolerance, penalty | partial | partial | no | The contract book shows forward/basis/HTA/min-price rows with max moisture and capacity (`contract-book.tsx:201-225`; `protocol.ts:1360-1393`); no protein or test-weight requirement, premium or penalty preview. |
| Sample a lot | partial | partial | no | `sample_lot` action (`action-catalog.ts:915-920`; `action-fields.ts:806-812`); the engine handler draws identity evidence for a specialty programme, not a quality lab result (`markets-specialty.ts:617-689`). |
| Sell by band | partial | partial | no | The net quote applies grade and standing only (`observe-views.ts:1285-1294`); protein does not price the quote. |
| Band ladder as a table with the player's marker | no | no | no | No ladder component for grain. |
| Ticket applies the same band the player saw | partial | partial | no | Settlement details include `grade` and malting revenue (`logistics.ts:2106-2114`; `settlement-preview.ts:63-118`); no band line and no link to a ladder. |
| Unsampled lot is not shown as a band | partial | partial | no | `ungraded` is shown (`market-depth.tsx:170`) and protein is simply absent (`lot-quality.ts:125-127`); there is no `not sampled` state or band price. |
| Units and timestamp | partial | partial | no | `lb/bu` and `%` are labelled (`lot-quality.ts:119-127`); the saleable lot has no sample timestamp (`protocol.ts:1164-1196`), though milk publishes `testedDay` (`protocol.ts:3908-3921`). |
| Quality history in Records | no | no | no | Records is an id index (`records-dialog.tsx:36-39`); no Records -> Crops -> Quality. |
| Blending value lost before confirmation | partial | partial | no | The warning names grade and bin-mixing dockage (`lot-quality.ts:264-267`; `sale-estimate.ts:97-105`), not the lost premium in dollars. |
| Disputed sample resolved to one result | no | no | no | A second `sample_lot` can run with no authority label; no retest receipt. |

## Gaps

- Protein is displayed without a band, a price effect or a buyer requirement, although the engine already has a malting protein band and a malting grade path (`crop-quality.ts:1897-1975`).
- Test weight has a gauge but no threshold word or grade link beyond the generic quality list; its max is the catalog typical, so "full" means average rather than good (`lot-quality.ts:300-315`).
- There is no band ladder and no per-band price: the only band vocabulary on the grain sale surfaces belongs to buyer standing (`buyer-card.tsx:66-68`).
- No segregation panel: the warning is one sentence plus a dockage percentage and shows no value lost; there is no route-to-bin-by-band action (`market-depth.tsx:135-137`; `lot-quality.ts:136-143`).
- Malting contracts are not surfaced as malting: the contract book is a generic card list with a max-moisture row (`contract-book.tsx:201-225`), even though a malting premium can reach settlement (`logistics.ts:2106-2114`).
- The `Sample a lot` action promises `Test weight, protein and quality` (`action-catalog.ts:915-920`) but the engine samples specialty identity gates (`markets-specialty.ts:617-689`); no quality sample tool exists, and a second unlabelled quality reading remains possible.
- No `not sampled` state: an unsampled lot silently shows no protein, which reads as zero rather than unknown (`lot-quality.ts:125-127`).
- No sample timestamp on the market lot, so two results cannot be ordered (`protocol.ts:1164-1196`).
- Records -> Crops -> Quality does not exist; the Records dialog is a raw id index (`records-dialog.tsx:36-39`).
- The nitrogen planner shows soil N, uptake and MRTN cost, not the cost of one more split against the chance of crossing a protein band (`input-plan.ts:527-548`, `input-plan.ts:564-566`).

## Proposed UX

- **Quality rows** in the existing lot drawer: `Test weight 58 lb/bu · below typical (60)` and `Protein 12.8% · feed band`, each with a unit and a band word; clicking opens the **Band ladder**.
- **Band ladder** as a compact table: Band | Requirement | Premium/discount | Your lot, with the player's marker in the margin, rows bounded to the crop's published bands, and `not sampled` when no result exists.
- **Next-band gap** under the table: `0.4% more protein would pay +$0.40/bu · about +$160 on this lot`, marked as an estimate when it comes from a projection.
- **Sample block** on the lot: `Last sample day 146 · lab Northfield · 12.8% protein, 58 lb/bu`, one authoritative result, and a `Retest · $X · Y days` that replaces it rather than sitting beside it.
- **Segregation line** when two lots would share a bin: `Bin 3 holds a malting lot: blending this feed lot would lose about $420` with `Keep separate` and `Blend anyway` (only when the engine allows a blend).
- **Nitrogen planner link** in the crop card: target band select with the price effect on each option, one-more-split cost, expected protein and the chance of crossing a band, all labelled as estimates.
- **Malting contract offer** as a short plain list before the legal text: requirements, premium, delivery window, tolerance and the penalty for missing the band, plus `Sign` and `Decline`.
- **Sale deal block**: buyer's band highlighted on the ladder and the premium or discount on the deal line before Review.
- **Empty state:** `No samples yet. Harvest a crop or sample a stored lot.` with the sample action.
- **Primary flow:** harvest -> quality rows -> ladder -> sample -> read band -> segregate -> sell by band -> ticket -> receipt.

## Data and server needs

- Publish the crop's quality bands and the price premium or discount per band, from the catalog and buyer requirements, so the ladder is not a UI guess.
- Project the protein price effect into the quote (`observe-views.ts:1285-1294` today applies grade and standing only).
- Project the sample result with lab, day, cost and the authoritative flag onto `SaleableLotView` (`protocol.ts:1164-1196`).
- Publish the malting contract requirements, premium, tolerance and penalty (`crop-quality.ts:1897-1975`; `contract-book.tsx:201-225`).
- Provide the segregation value-lost figure and a band-aware routing action, or an explicit reason it is unavailable.
- Provide the nitrogen-to-protein response estimate and the price effect of crossing a band (`input-plan.ts:527-548` extends naturally).
- Either retarget `sample_lot` to a quality sample or rename the action to what it does, and add a lab-backed sample tool.

## Accessibility

- Bands are named and numbered, and colour is secondary.
- Protein and test weight always show units (`%`, `lb/bu`) and the sample date; protein is announced as `12.8 percent`, never a bare number.
- The ladder is a table with headers, a caption and row-by-row keyboard reach.
- Malting contracts are summarized in a plain list before any legal-style text.
- Reduced motion disables the marker slide; the number update remains.
- Keyboard path: lot -> Sample -> ladder -> buyer -> Sell -> receipt; Escape returns focus to the lot card.
- At 360 px the ladder stacks into rows with no horizontal overflow, marker and stepper targets are 44 px, and axe is clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested grain sample and has seen a price per bushel.
- **Likely misconception:** more protein is always better, or high- and low-protein lots can be blended freely. The ladder must show the target band, and blending must show value gained or lost.
- **First success:** sample a lot, read its band, and sell it to a buyer paying for that band with the ticket line applied.
- **Teaching order:** sample at harvest, read test weight and protein bands, segregate lots, plan a nitrogen split, then a malting contract.
- **Safe practice:** the ladder and sample result are read-only, and the nitrogen planner shows cost and expected gain before a split is committed.

## Usability risks

- **Blending a premium lot into a feed lot** - prevention: the segregation line warns and shows the value lost before the merge; recovery: the history explains the blended band.
- **Treating a protein estimate as a settlement** - prevention: the nitrogen planner labels expected protein as an estimate and the ticket uses the lab sample; recovery: the sample is the one authoritative result.
- **Signing a contract without reading tolerances** - prevention: the contract card lists requirements and penalties before signing; recovery: the shortfall preview offers buy grain, negotiate or accept.
- **An unsampled lot read as a band** - prevention: no band price is shown until a sample exists, and the card reads `not sampled`; recovery: the sample action is on the card with cost and wait.
- **A disputed sample shown twice** - prevention: one authoritative result is labelled and a retest replaces it; recovery: the retest receipt states which result now governs the ticket.
- **Trust risk - a sample that is not a sample** - prevention: the action says what it draws and the receipt names the evidence it recorded; recovery: a quality sample action on the same lot.

## Emotional experience and pacing

- **Before:** curiosity about the sample report card.
- **During:** craft - nitrogen timing as a lever, segregation as care.
- **After:** pride when a lot hits the malting band; a fair feed price when it does not.
- **Peak and ending:** the malting contract offer is the peak; the settlement ticket with the band line is the ending.

## Juice and feedback moments

- **Sample result** (level 2): test weight and protein fill the ladder with the player's marker; reduced motion: static marker; sound: none.
- **Band crossed** (level 2): the marker moves into the next band and the price line updates; reduced motion: number update; sound: one soft chime, opt-in.
- **Contract signed** (level 3, milestone only): the premium and tolerances stamp onto the contract; reduced motion: static contract; sound: none.

## Open questions

- Do students target a band or chase the maximum? The ladder's wording decides a lot.
- Is segregation understood before the first blended loss?
- Does a malting premium teach quality better than a feed discount?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The harvest sample shows test weight, protein, band and sample time.
- [ ] The band ladder shows the price effect of each band.
- [ ] Segregation warns about value lost to blending before it happens.
- [ ] A malting contract shows its requirements and penalties before signing.
- [ ] The settlement ticket applies the same band the player saw.
- [ ] Test weight (lb/bu) and protein (%) are bounded, unit-labelled and time-stamped; no unit is swapped anywhere in the flow.
- [ ] The sale dialog shows the buyer's band and its price effect before Review, and the receipt applies that same band.
- [ ] An unsampled lot reads `not sampled` with no band price, never a feed-band default.
- [ ] At 360 px the ladder has no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that the band shown in the ladder is the band applied on the ticket.

## Core dependencies (out of scope)

- The nitrogen-to-protein response and whether that protein reaches the harvested lot and the grade (`crop-completion-harvest.ts:972-1012`).
- The malting quality rule and whether its premium reaches settlement (`crop-quality.ts:1897-1975`).
- Yield and quality interplay, plus the band tables and buyer requirements.
