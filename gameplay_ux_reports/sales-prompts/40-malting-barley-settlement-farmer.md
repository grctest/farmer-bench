# Malting barley settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/40-malting-barley-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine grows real malting quality from nitrogen, moisture and germination, and settlement has a contract-price versus feed-fallback branch, but the dashboard shows no spec bands, no two-price comparison and no claim gate; a barley lot is only a row with a protein number buried in a details expander.

## What the prompt asks for

- Protein, moisture and germination as aimable bands with a marker for the lot, not hidden numbers.
- A visible link from nitrogen rate, timing and harvest moisture to those specs, including a forecast band.
- Malting contract price and feed fallback side by side with the premium or discount made explicit.
- A readable claim gate: claimable, not sampled, out of spec, contract full, window closed.
- Drying to the moisture band with the cost shown before commitment.
- A settlement preview (two columns) and a ticket stating which spec decided the price.
- A rejected claim that leaves the lot sellable at feed and explains the next action.
- Rotation memory shown as a note on the quality report, not a hidden modifier.
- An empty state: "No barley lot yet. Malting contracts open after planting; feed value is always available."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spec bands with a lot marker | no | partial | no | `SaleableLots` (`market-depth.tsx:104`) shows protein via `lotQuality` (`lot-quality.ts:123`); no band, no germination |
| Cause link from N/timing/drying | no | partial | no | `get_malting_n_guidance` (`observability.ts:2141`) is read-only prose; nothing projected |
| Malting vs feed price side by side | no | partial | no | `get_quality_schedule` (`quotes.ts:371`) publishes the malting premium as text; the contract price is not in `TurnContext` |
| Claim gate chip with reason | no | partial | no | `maltingContractClaimStatus` (`specialty-contracts.ts:458`) runs only inside `settle_specialty_contract` (`markets-specialty.ts:1468`) |
| Dry to the moisture band with cost | partial | partial | no | `dry-grain` (`action-catalog.ts:581-588`) maps to `manage_storage`; no band target or cost preview |
| Sample the lot for a formal spec | partial | partial | no | `sample_lot` specialist form; germination is not in the saleable-lot projection |
| Settlement preview / ticket | no | partial | no | Generic preview in `action-dialog.tsx`; `settlement-desk.tsx:53-59` has no malting or feed line |
| Rotation memory note | no | no | no | Field history exists in `crop-desk.tsx:987`, but no barley note reaches a quality report |
| Empty state | no | no | no | No malting surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form or a flat fact; no = nothing in the dashboard.

## Gaps

- No quality report with bands. `maltingBarleyQuality` (`crop-quality.ts:1892-1941`) enforces protein 9-12.5% (`:1866`), moisture <= 13.5%, germination >= 95% and cumulative quality >= 0.75, but the UI never draws a band or names which spec failed.
- Germination is not even projected: `SaleableLotObservation` carries `proteinPct`, `testWeightLbPerBu` and `moisturePct` (`observe.ts:1880-1915`) but no `germinationPct`, although the lot carries it (`crop-completion-harvest.ts:1308`).
- The harvest cause is invisible: `maltingFactor`, `maltingGrade` and `maltingProteinPct` are computed at harvest (`crop-completion-harvest.ts:752-788`) and stamped on the lot, but no card explains "N at 140 lb/ac pushed protein to 13.1%".
- No two-price view. The malting branch computes `contractPrice = price + 150¢` and `feedPrice = price - 40¢` (`market-sale-paths.ts:713-714`, `markets-specialty.ts:1538-1545`), yet only the spot quote is visible.
- The claim gate is post-hoc: a missing spec returns `MALTING_SPEC_REQUIRED` with a `specBand` payload (`markets-specialty.ts:1446-1465`) that the inbox reduces to primitives (`manager.ts:272-286`), so the band is never seen.
- `specsMet` also requires the harvested grade to be `malting`, cumulative quality >= 0.75 and every identity gate (`markets-specialty.ts:1489-1500`); none of these preconditions is shown before the player commits a lot.
- Drying is a generic form: no target-moisture band, no cost estimate, no "this would bring the lot into spec" sentence.
- `suggestions.ts:97-341` has no barley, malting or drying suggestion; `glossary.ts` defines `protein` (`:99`) but not malting, germination or cleanout.
- No settlement ticket: the malting result (`maltingSettlementCents`, `maltingSpecsMet`, `feedPriceCentsPerBu`) is not persisted anywhere the UI can reconcile.

## Proposed UX

- **Barley lot card > Quality tab.** Three horizontal bands with a lot marker: protein (target band 9-12.5%), moisture (max 13.5%), germination (min 95%). Each row shows the value, the band as text (`in band`, `above`, `below`) and a one-line "what moves this" hint. A cause note under a failed row reads like `High nitrogen 140 lb/ac pushed protein to 13.1%`.
- **Malting contract card** on the Market desk: malting price, feed price, premium per bushel, window countdown, the specs, and a badge `your barley qualifies` / `2 specs out`.
- **Claim panel** beside the card: a status chip (`Claimable` / `Not sampled` / `Out of spec - protein` / `Window closed`) with the gate reason and one enabling action (`Request sample`, `Dry barley`, `Sell as feed`).
- **Dry sheet**: target moisture defaults to 13.5%, shows the projected moisture, cost and the sentence `Drying to 13.5% costs about $X and may bring the lot into spec`.
- **Settlement preview**: two columns, Malting and Feed, each with quantity, price per unit, premium or discount and net; the difference is highlighted and summarized in one sentence (`Malting pays $2,300 more than feed for this lot`). Confirm is inline; `Sell at feed` is always present.
- **Ticket**: final basis, the spec results that decided it, and a link back to the quality report.
- Primary flow: barley lot -> Quality -> bands and cause -> malting card -> sample -> dry if needed -> claim panel -> preview -> confirm -> ticket.

## Data and server needs

- Add `germinationPct` (and the spec band constants) to `SaleableLotObservation` (`observe.ts:1880-1915`) so the quality report reads the same persisted value the claim reads.
- A typed `malting` slice (or rows inside `credentials`) with contract id, malting price, feed price, premium, window, spec bands, claim status and gate reason; the values already exist in `markets-specialty.ts:1538-1545`.
- Project the harvest quality stamp (`maltingFactor`, `maltingGrade`, `maltingProteinPct`) with the nitrogen inputs that produced it so the cause note is engine-derived, not a browser guess.
- Persist the malting settlement receipt (`maltingSettlementCents`, `maltingSpecsMet`, `feedPriceCentsPerBu`, `maltingPriceCentsPerBu`) into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) or the inbox instead of dropping nested rows.
- Keep caller-supplied `proteinPct`, `moisturePct`, `germinationPct`, `maltingPriceCentsPerBu` and `feedPriceCentsPerBu` echoed as `ignoredArgs` (`markets-specialty.ts:1438-1442`); the UI shows only engine values.

## Accessibility

- Spec bands use text and pattern (`in band`, `above`, `below`) plus a marker shape, never green/red alone.
- Protein and moisture always carry `%`, germination carries `%`, prices carry `$/bu` or `¢/bu` with a total in dollars, in tabular figures.
- Keyboard path from the barley lot to Quality, the malting card, the dry sheet, the sample and the preview; each dialog traps focus (`useFocusTrap`).
- The two-price comparison has a text summary line so the table is never the only encoding.
- Reduced motion freezes the band marker and the ticket reveal at final values.

## Player mental model and learnability

- **Prerequisites:** the student can grow barley, read a lot row and dry grain.
- **Likely misconception:** a barley lot is malting or feed by luck. The quality report must tie protein to nitrogen, moisture to harvest timing and drying, and germination to seed and storage.
- **First success:** grow barley, read the three bands, dry to the moisture band, sample, and claim a contract with the premium shown against feed.
- **Teaching order:** moisture band -> feed fallback -> protein -> germination -> sampling -> claiming -> storage decay.
- **Safe practice:** the first barley crop sells as feed; the malting card arrives with one spec band; the feed fallback is one click away on every screen.

## Usability risks

- **Claiming without a lab sample** - prevention: the claim chip shows `Not sampled` as a blocked state with the reason; recovery: `Request sample` from the same panel.
- **Ignoring protein above the maximum** - prevention: the quality report marks the spec `above` with the cause note and shows the feed alternative; recovery: `Sell as feed` or `See next season's nitrogen plan`.
- **Delivering wet barley** - prevention: the moisture row warns `15.2% is above the 13.5% contract max` and the preview shows feed fallback; recovery: `Dry barley` with cost before confirming.
- **Trust risk - a malting chip that does not guarantee payment** - prevention: the claim chip names every gate (sample, grade, cumulative quality, identity) and the ticket states the spec result that decided the price.

## Emotional experience and pacing

- **Before:** ambition - grow a premium crop.
- **During:** careful agronomy, with the bands giving feedback while the crop is still growing.
- **After:** pride on a malting settlement; a constructive lesson when the lot settles at feed.
- **Peak and ending:** the claim result is the peak; the two-price settlement comparison is the ending. Remove blame: the cause note explains the spec.

## Juice and feedback moments

- **Spec band marker** (level 1): the marker slides inside the band with a text state; reduced motion: instant marker; sound: none.
- **Cause note** (level 1): the cause line appears under the failed spec; reduced motion: same; sound: none.
- **Claim outcome** (level 3, milestone): the chip resolves to `Claimable` or `Out of spec - protein` with the reason; reduced motion: static chip; sound: none.
- **Settlement comparison** (level 2): the malting and feed columns align and the difference is highlighted; reduced motion: table only; sound: a barley rattle, opt-in.

## Open questions

- Do students connect nitrogen decisions to protein after one season, or do they need the forecast band before planting?
- Is the feed fallback reassuring or does it read as a discouraging default?
- Should the rotation/storage note appear before planting rather than after settlement?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A barley lot shows protein, moisture and germination with the band each is in.
- [ ] Nitrogen, timing and drying decisions visibly change the predicted and actual specs.
- [ ] Malting and feed prices appear together before the player claims or sells.
- [ ] An in-spec lot settles at the malting price and an out-of-spec lot settles at feed, each with a reason.
- [ ] The ticket reconciles to the preview and states the spec that decided the price.
- [ ] A rejected claim leaves the lot sellable at feed and explains the next action.
- [ ] The claim gate cannot be bypassed by a caller-supplied status or price.

## Core dependencies (out of scope)

- Exact protein/moisture/germination bands, malting premium and feed discount are catalog and engine values; the UI displays them.
- The nitrogen-to-protein response surface and germination decay in storage are engine calibration; the UI shows their reported effects.
- Lab sampling turnaround and drying physics are engine rules.
- Maltster contract quotas and buyer-specific specs depend on the contract model; the UX assumes they arrive as published terms.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No quality report with bands. `maltingBarleyQuality` (`crop-quality.ts:1892-1941`) enforces protein 9-12.5% (`:1866`), moisture <= 13.5%, germination >= 95% and cumulative quality >= 0.75, but the UI never draws a band or names which spec failed.
  - Germination is not even projected: `SaleableLotObservation` carries `proteinPct`, `testWeightLbPerBu` and `moisturePct` (`observe.ts:1880-1915`) but no `germinationPct`, although the lot carries it (`crop-completion-harvest.ts:1308`).
  - The harvest cause is invisible: `maltingFactor`, `maltingGrade` and `maltingProteinPct` are computed at harvest (`crop-completion-harvest.ts:752-788`) and stamped on the lot, but no card explains "N at 140 lb/ac pushed protein to 13.1%".
  - No two-price view. The malting branch computes `contractPrice = price + 150¢` and `feedPrice = price - 40¢` (`market-sale-paths.ts:713-714`, `markets-specialty.ts:1538-1545`), yet only the spot quote is visible.
  - The claim gate is post-hoc: a missing spec returns `MALTING_SPEC_REQUIRED` with a `specBand` payload (`markets-specialty.ts:1446-1465`) that the inbox reduces to primitives (`manager.ts:272-286`), so the band is never seen.
  - `specsMet` also requires the harvested grade to be `malting`, cumulative quality >= 0.75 and every identity gate (`markets-specialty.ts:1489-1500`); none of these preconditions is shown before the player commits a lot.
  - Drying is a generic form: no target-moisture band, no cost estimate, no "this would bring the lot into spec" sentence.
  - `suggestions.ts:97-341` has no barley, malting or drying suggestion; `glossary.ts` defines `protein` (`:99`) but not malting, germination or cleanout.
  - No settlement ticket: the malting result (`maltingSettlementCents`, `maltingSpecsMet`, `feedPriceCentsPerBu`) is not persisted anywhere the UI can reconcile.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
