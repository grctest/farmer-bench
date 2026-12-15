# Flower grades and buyer standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/63-flower-grade-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Florist bench already shows the grade mix, the cull-to-A ladder, per-lot stem length, bloom, turgor and damage facts, and the Market desk compares buyers by standing-scaled net; but the flower grade never reaches the saleable-lot row, so the market board and sale ladder print a flower lot as ungraded while quoting it with the elevator's standing multiplier, buyer cards show raw ids with no history, and there is no inspection surface that explains why a lot graded as it did or what would raise the next one.

## What the prompt asks for

- The grade ladder made tangible: A, B, C and cull with a visible haircut at each step and the reasons behind the grade.
- Standing as a visible relationship: a trust score that scales the price and moves with delivery behaviour.
- Teaches that grades are earned at harvest and cannot be relabelled at the sale screen.
- A "what would improve this grade" hint: stem length, bloom count, turgor, damage, vase life.
- The combined grade x standing price breakdown inspectable before and after a sale.
- Guided Farm: a Flower Quality card, a Grade Inspector on each bunch lot, and standing badges on the Market board.
- Manual: Holdings > Bunch lot > Grade tab, and Markets > Buyers for standing detail.
- A price ladder card that updates live as the buyer changes.
- A buyer standing widget: score out of 100, band name, sparkline and the last five outcomes.
- A lot badge with the same icon and colour everywhere.
- Warnings for a low-standing or suspended buyer, a cull-only lot, and a standing drop after an unfulfilled order.
- An in-dialog sale receipt with base, grade adjustment, standing multiplier, net and the standing change.
- A Review that labels the standing multiplier the buyer's current rate, not a promise for tomorrow.
- Failure recovery: a C-grade lot with a "See buyers for C" route, a suspended buyer with "View standing", and a read-only grade field with a tooltip.
- Accessibility: keyboard path, letter plus label plus shape, numeric dimension bars, a table-readable ladder, reduced motion, 360 px stacked rows, and an axe-clean inspector and dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade ladder with haircuts | yes | yes | no | Bench ladder marks the current rung (`florist-bench.tsx:275-291`) and the enterprise grade ladder table prints each haircut when projected (`:425-456`); ladder helper at `processing-plan.ts:330-353`. |
| Grade reasons and dimensions | partial | partial | no | Stem length, blooms, turgor and damage print as a text line per lot (`florist-bench.tsx:213-226`); no bars, no plain-language reason for the grade itself; storage guidance adds a temperature-band and storability note (`lot-quality.ts:923-960`). |
| Grade chip on the lot everywhere | partial | partial | no | Bench shows a grade badge (`florist-bench.tsx:231`), storage passport prints `Flower grade` (`lot-quality.ts:504-506`), but the saleable-lot row shows `lot.grade` which is null for flower lots (`harvest.ts:996-1012` vs `flower-quality.ts:240-255`), so the market board prints `ungraded` (`market-depth.tsx:121-133`). |
| Standing score and band | yes | yes | no | Buyer card prints band, score, price terms, payment terms, delivery standing and penalty (`buyer-card.tsx:65-90`); buyer board at `market-depth.tsx:255-320`. |
| Standing history and last-five outcomes | no | no | no | The engine keeps a delivery-standing score, not per-delivery outcomes (`buyer-card.tsx:105-116`); no chart or history view exists. |
| Compare buyers for a lot | yes | yes | no | Buyer comparison table with relative multiplier and net estimate (`market-depth.tsx:318-386`; `lot-quality.ts:342-364`), sorted with suspended buyers last. |
| Grade-and-standing price preview | partial | partial | no | The sale ladder prints Base, Grade, Standing, Net (`sale-estimate.ts:117-135`) and the receipt itemizes them (`grain-sale-wizard.tsx:120-160`); the grade is the unknown one for flower lots and the standing is the elevator's (`observe-views.ts:1240-1245, 1265-1280`). |
| Read-only grade at sale | yes | yes | no | `settle_florist_demand` takes only crop and quantity (`action-fields.ts:907-910`); caller grade and price keys are ignored (`markets-specialty` and value-added tools return `ignoredArgs`). |
| Cull routing and refusal | partial | partial | no | Bench states the buyer rule (`florist-bench.tsx:457-461`), the gate warns at `flower-plan.ts:76-95`, and settlement refuses cull-only lots with `QUALITY_REFUSED` and `sell_direct` (`flower-enterprise.ts:520-536`); no cull-buyer card or compost action exists. |
| Suspended buyer blocks the sale | partial | partial | no | Suspension is shown on cards and rows (`buyer-card.tsx:24-31`; `market-depth.tsx:270-320`), but the sale channel buttons come from available actions, not the chosen buyer (`grain-sale-wizard.tsx:220-260`), so no sale is blocked by a buyer's suspension. |
| Improvement hints toward the next grade | partial | partial | no | The bench says cooling preserves grade and never upgrades it (`florist-bench.tsx:308-310`); storage guidance names the 2-5 °C band and storability risks (`lot-quality.ts:923-960`); nothing names stem length, blooms, turgor or damage targets. |
| Standing change on the receipt | no | no | no | The receipt prints up to four `*Cents` keys from the result (`action-dialog.tsx:920-940`) and no standing delta; the standing fact exists engine-side (`direct-channels.ts:147-160`). |
| AI cockpit quality job view | no | no | partial | Decision trace groups market calls with rejections (`decision-trace-panel.tsx:120-278`); no grade read, standing input or final price summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The flower grade is missing from the one row that prices a sale: `SaleableLotView.grade` is read from `lot.grade` (`harvest.ts:996-1012`) while ornamental grades live in `storageQuality.flowerQuality.grade` (`flower-quality.ts:240-255`), so the board, ladder and receipt all treat an A-grade bunch as ungraded at par.
- The quote on the board applies the elevator's standing to every lot (`observe-views.ts:1240-1245, 1265-1280`), not the florist's, so the standing line a student reads for a bunch sale belongs to a different buyer.
- Buyer names are raw ids: `counterpartyId` in mono type on the card and every comparison row (`buyer-card.tsx:135`; `market-depth.tsx:340-347`), with no shop name or band-first label.
- There is no Grade Inspector: the bench lists numbers but no "why this grade" sentence, no dimension bars with a text summary, and no agronomy hint that says `longer stems and fewer damaged blooms would lift this lot to A`.
- No standing widget with a sparkline or recent outcomes, and no per-delivery event list; the standing delta that a sale causes is invisible in the receipt.
- No buyer selection exists, so "a suspended buyer is disabled with the reason" and "compare buyers updates the ladder for that buyer" cannot happen: the comparison is a static table, not a chooser (`market-depth.tsx:318-386`).
- Cull has no dedicated outlet card: the only route is a generic `sell_direct` refusal hint (`flower-enterprise.ts:520-536`) or disposal, and no compost verb is presented.
- The bench's packing-line strip prices a hypothetical 100 kg, not the selected lot (`florist-bench.tsx:383-418`), so the grade haircut and the lot price never meet in one row.
- The AI cockpit shows tool calls, not quality: it cannot say which grade the model saw, which buyer it chose, or how standing moved.

## Proposed UX

- **Flower Quality card** on the Farmstead board: today's lots by grade, `avg grade B`, the standing band of the florist, and a one-line `next lot to sell` - compact, one card, not a desk.
- **Grade Inspector** opened from a bunch lot: four rungs `A / B / C / cull` with the current one marked and each rung's haircut; five dimension rows (`stem 45 cm`, `blooms 6`, `turgor 82%`, `damage 3%`, `vase 7 d`) each with a bar and a numeric value; then one plain sentence per weak dimension (`Vase life is the limiting factor - cool within the hour`).
- **Price ladder card** attached to the inspector: `Base $6.50/bunch x 120`, `Grade A +0%`, `Standing 78 (Trusted) x1.14`, `Net $889.20`, with the standing row labelled `the buyer's current rate, not a promise for tomorrow` and the whole ladder tagged `(estimate)`.
- **Buyer chooser** replacing the static comparison: rows named `Florist - Trusted 78` with band, score, multiplier and estimated net; a suspended buyer is disabled with `Suspended - deliveries blocked` and a `View standing` link.
- **Sale receipt** keeps the settled ladder and adds `Standing 78 -> 80 (+2, on-time delivery)` with a link to the delivery that caused it.
- **Lot badge**: one grade chip (letter + word + shape) reused on the bench, the storage passport, the market row and the inspector.
- **Cull route**: a `Cull buyer` card and a `Route to compost` action beside `Sell direct`.
- **Warnings**: `This buyer is suspended - sales are blocked`, `Standing fell 8 points after an unfulfilled order`, `Cull grade sells only to the cull buyer`.
- **AI cockpit strip**: `grade read A · buyer Florist (78) · settled $889.20 · standing +2`, each figure linking to its call.

## Data and server needs

- Add `flowerGrade`, `vaseLifeDaysRemaining`, `stemLengthCm`, `bloomCount`, `turgorPct` and `damagePct` to `SaleableLotView` (`protocol.ts:1093-1125`) from the persisted flower quality, so the sale row carries the same grade the settlement uses.
- Quote each saleable lot with the standing of the buyer that will settle it, or publish both multipliers with their owner ids instead of the elevator's alone (`observe-views.ts:1240-1245`).
- Publish a buyer display name beside `counterpartyId` in `CounterpartyStandingView` (`protocol.ts:1172-1188`).
- Project the standing delta and its reason from `directStandingDelta` and `directDeliveryOutcome` (`direct-channels.ts:147-205`) into the settlement result and the buyer card.
- Expose the per-grade haircut source beside the lot ladder (already in `FlowerGradeLadderView`, `protocol.ts:3087-3100`) and the accepted grades per buyer when the channel catalog is projected.
- Keep grade derivation, standing bounds and the haircut table in the engine; the UI only reads them.

## Accessibility

- Keyboard path: Quality card -> lot -> Grade Inspector -> buyer chooser -> sale dialog -> receipt, with focus trapped and returned.
- Grades use letter, word and a shape icon (`A`, `A grade`, triangle), never colour alone.
- Dimension bars carry their numeric value and a text summary; the ladder is a real table with row headers and is announced row by row.
- Money and units use tabular figures (`$6.50/bunch`, `120 bunches`, `7 d`); estimates are marked in words.
- Reduced motion disables the ladder fill animation; a 360 px render stacks each ladder row label above value, and buyer rows keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a bunch lot has a grade and that a buyer's price differs from the base market price.
- **Likely misconception:** the grade can be improved at the sale screen. It is earned at harvest, so the sale form shows the grade as read-only text with its source (`graded at harvest, day 88`).
- **First success:** inspect an A-grade lot, compare two buyers' standing-adjusted quotes and sell at the better one.
- **Teaching order:** read the ladder, inspect the dimensions, compare buyers, sell, then watch standing move.
- **Safe practice:** the first sale is one lot against two buyers, with no suspension and no possible standing loss.

## Usability risks

- **Trying to relabel a lot at sale** - prevention: the grade is read-only text with a source line; recovery: the inspector's hints point at agronomy, not the form.
- **Selling to a suspended buyer** - prevention: the buyer row is disabled with the suspended band and the reason; recovery: `View standing` and an alternative buyer.
- **Misreading the haircut ladder** - prevention: each rung prints its haircut and a reason; recovery: the ladder updates live with the chosen buyer.
- **Losing standing without a cause** - prevention: the receipt prints the delta and the delivery outcome; recovery: each delta links to the delivery.
- **Trust risk: a missing standing read as zero** - prevention: a new or unpublished standing prints `No standing yet - first sale sets it`; recovery: the multiplier is labelled `(default)` until a score exists.
- **Trust risk: the board quote differing from the payout** - prevention: one shared ladder for board and settlement, with the flower grade included; recovery: the receipt compares estimate and settled net.

## Emotional experience and pacing

- **Before:** curiosity about why a bunch graded as it did.
- **During:** analytical engagement with the dimension rows and the buyer comparison.
- **After:** pride when an A-grade earns a premium; motivation, not shame, at a C.
- **Peak and ending:** the combined grade-and-standing ladder settling is the peak; the receipt line with both multipliers and the standing delta is the ending. Remove the feeling that the grade was a black box.

## Juice and feedback moments

- **Inspector open** (level 1): the current rung highlights with its haircut and reason; reduced motion: same; sound: none.
- **Buyer comparison** (level 1): the ladder recomputes per buyer as the selection changes; reduced motion: same; sound: none.
- **Sale settled** (level 2): the net counts up as the grade and standing multipliers apply, then the standing chip steps; reduced motion: final net and chip; sound: coin drop, opt-in.
- **Standing band change** (level 2): the band name steps up or down with the outcome; reduced motion: instant band; sound: none.

## Open questions

- Is a letter grade enough, or do students need the dimension scores explained one by one?
- Should the cull buyer appear with the first cull lot or earlier as a warning?
- Does showing the standing multiplier build trust or invite gaming?

## Acceptance criteria

- [ ] A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.
- [ ] Every grade shows its haircut and the reasons behind it.
- [ ] The grade cannot be edited at sale time, and the UI says where it came from.
- [ ] Standing is shown with its band, score and the events that moved it.
- [ ] The combined grade-and-standing price is previewed before settlement and matches the receipt.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative.
- [ ] The result is visible in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot, cash and standing unchanged.
- [ ] No raw tool name, JSON or buyer id appears on the market board; buyers are named and banded.
- [ ] Every number is bounded and unit-labelled: quantity is whole and capped by the lot, haircut and multiplier carry %, and net carries $ and the bunch unit.
- [ ] Current state sits beside the choice: the lot's grade and the buyer's standing band stay visible while the quantity changes.
- [ ] The 360 px inspector and sale dialog have no horizontal overflow and pass axe with no serious/critical findings.

## Core dependencies (out of scope)

- The exact grade haircuts, dimension thresholds and standing-to-price formula are engine calibration; the UI displays stable values.
- Which grades a buyer accepts and buyer catalog records are catalog truth.
- Grade derivation from stand health and post-harvest decay is engine truth.
- Standing bounds and the events that move standing are engine rules; the UI explains the outcome.
