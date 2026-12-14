# Stored quality aging - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/17-stored-quality-aging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - bin passports show moisture, grade, temperature, ventilation and days held with risk flags, but there is no quality trend, no 7/30-day projection, no sell-or-hold projector that prices quality loss, and nightly quality changes never reach the journal.

## What the prompt asks for

- Stored quality as a living value: grade, moisture, temperature and days held on every bin card.
- Degradation over time as a clear trend, not a surprise at sale.
- The trade between waiting for price and losing quality, with dry and sell as protective options.
- Drying as a recovery tool with a cost and limits.
- A sell-now versus hold projector that includes quality loss.
- Nightly change visible and attributable: what declined, by how much, and why.
- A Storage card on the HUD, bin cards in Holdings, a nightly journal line and a "quality slipping" suggestion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with grade, moisture, temperature, days held | partial | partial | partial | Storage desk lot passport (rendered in `components/game/storage-desk.tsx:82-141` from `storageLotPassport`, `game/lot-quality.ts:346-452`), structure cards (`storage-desk.tsx:312-362`), risk table (`:376-447`); `StorageLotView` fields (`_elysia/app/src/protocol.ts:840-860`). |
| Estimated value per bin | no | no | no | No value field on `StorageLotView`; inventory aggregates `valueCents` by product only (`holdings-card.tsx:119-138`). |
| Quality trend over time | no | no | no | One snapshot per turn; no history series or sparkline. |
| Projection 7 and 30 days ahead | no | no | no | `storageLossPctPer30Days` exists in the engine (`crop-quality.ts:177-198`) but is not projected or shown. |
| Sell-or-hold projector with quality loss | no | no | no | `StoreOrSellCard` reads futures carry only (`market-desk.tsx:337-432`); no quality or storage cost. |
| Nightly journal line with a cause | no | no | no | `FarmDelta` tracks cash, inbox, alerts, deadlines, day and phase (`game/feedback.ts:8-18`); day recap lists only those (`day-recap-dialog.tsx:25-47`). |
| Quality alert | no | no | no | No alert-setting UI; bin risk flags are passive (`storage-desk.tsx:189-204`). |
| Dry/aerate actions | partial | partial | no | `manage_storage action=dry_batch/aerate` (`tools/registry/storage.ts:2340-2400`); quick actions filtered by `STORAGE_TOOL` (`storage-desk.tsx:294-303`). |
| Hot/wet bin red flag with a clock | partial | no | no | Text flags and structure badges (`storage-desk.tsx:189-204,349-358`); no clock or emergency actions. |
| Regraded value in the sale preview | partial | partial | no | The net quote already carries the grade discount (`observe-views.ts:876-883,918-924`); the ticket details carry the settled grade (`logistics.ts:2100-2106`), but no "harvest grade -> stored grade" difference is shown. |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- Storage is a passport, not a dashboard: `storageLotPassport` returns a flat row list and flags (`lot-quality.ts:346-452`) with no trend, projection or value estimate.
- `storability`, `holdingTempC`, `holdingRhPct` and `storageLossPct` are projected only for root lots (`observe-views-slices.ts:180-190`), so a grain bin card cannot show the same quality story as a potato clamp.
- No history: the observation is a snapshot, and `StorageDesk` keeps none between turns, so a decline can only be inferred by the player writing numbers down.
- The nightly aging is invisible. `describeFarmDelta` (`feedback.ts:76-114`) has no quality fields, and the day recap (`day-recap-dialog.tsx:25-47`) therefore cannot say "Bin 2: moisture +0.2%, grade held, value -$40".
- There is no "quality slipping" suggestion: `buildSuggestions` watches holding-window and heating flags only (`suggestions.ts:195-220`), not a downward trend.
- The sell-or-hold card is about futures carry, not the bin: it never includes quality loss or storage cost, so the student's patience decision is taught by the wrong panel (`market-desk.tsx:337-432`).
- Drying is an action with an estimate, not a recovery card: there is no target-moisture chart, no expected grade recovery and no break-even line against holding.
- A heating bin raises a text flag, not an emergency card with `aerate`, `dry` and `sell now` side by side and their costs (`storage-desk.tsx:191-204`).
- The settlement ticket shows the grade applied only as a details row; the difference from the harvest grade is not called out.

## Proposed UX

- **Storage card** on the HUD (compact): bins with a one-line health summary, the worst bin first, and a `Quality slipping` suggestion when a trend is down. Clicking opens the Storage desk.
- **Bin card** in Holdings and the Storage desk: crop, bushels, grade chip, moisture, temperature, days held / window, a risk pill and an estimated value. Each number has a unit and a timestamp.
- **Bin detail**: a quality-over-time chart with grade steps marked, a projection band for 7 and 30 days (labelled `estimate`), and the actions `Sell`, `Dry`, `Aerate`, `Move`, `Alert`. The chart has a text summary and a data table.
- **Sell-or-hold projector**: `Sell today: $X` versus `Hold 30 days: $Y expected (price drift +$A, quality loss -$B, storage -$C)`, every component labelled, with a `why` line naming what drives the loss (days held, moisture, temperature).
- **Nightly line** in the journal and day recap: "Bin 2: moisture +0.2%, grade held, value -$40" with an expander to the cause.
- **Heating emergency card**: aerate, dry and sell-now side by side with cost and ETA; it replaces the passive flag when temperature is over the band.
- **Drying card**: target moisture, fuel estimate, expected grade recovery, dryer queue and a break-even line.
- **Settlement comparison**: on sale, the ticket shows `Grade at harvest -> grade settled` and the value difference, attributed.
- **Empty state**: "No stored grain. Harvest fills a bin, or buy storage."

Primary flow: Storage card -> bin card (values, risk) -> bin detail (trend, projection) -> sell-or-hold -> dry or sell preview -> confirm -> updated bin card or settlement ticket with the grade delta.

## Data and server needs

- Project `storability`, `holdingTempC`, `holdingRhPct` and `storageLossPct` for every stored lot, not only root lots (`observe-views-slices.ts:180-190`).
- Add a bounded quality history per lot (day, grade, moisture, temperature, loss, value estimate) - either persisted nightly snapshots or a rolling series in the storage slice - so the chart and the nightly line have real data.
- Add a projection field (`projectedGrade7d/30d`, `projectedLossPct`, `projectedValueCents`) computed server-side from the aging model, labelled as an estimate.
- Add `estimatedValueCents` per storage lot so bins can be ranked and compared.
- Extend `FarmDelta` (`feedback.ts:8-18`) with per-lot quality changes so the journal and day recap can attribute them; do not invent a delta the engine did not post.
- Expose a sell-or-hold projection with price drift, quality loss and storage cost as separate fields; the futures carry card already covers drift (`market-teach.ts`).
- Project drying recovery (grade and cost) from `engine/drying.ts` and the grade table.
- Keep the aging model, loss curve and prices server-side.

## Accessibility

- The trend chart has a text summary and a data table; grade steps are announced with words ("Grade 2 to Grade 3").
- Moisture and temperature always show units and a time stamp; values are tabular figures.
- Keyboard path: bin list -> bin detail -> action -> confirm, with focus returned to the bin.
- Risk pills are word plus icon, never colour alone.
- Reduced motion disables chart animation and the bin card pulse; the numbers remain.
- The value estimate is labelled an estimate everywhere, with the basis in a sentence.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and knows storage has a cost.
- **Likely misconception:** stored grain keeps its harvest grade and value. The bin card must show grade, moisture, temperature and days held together with a trend, and the projector must include quality loss so "wait" is not free.
- **First success:** open a bin, read the nightly change with its cause, and run the sell-or-hold projector once.
- **Teaching order:** bin card -> nightly journal line -> trend projection -> drying and aeration -> quality alert. The alert comes only after the student has seen a decline.
- **Safe practice:** the projector is an estimate with assumptions shown, bin actions preview cost and resulting grade before commitment, and a `Practice, unranked` run lets a bin spoil to see the full path.

## Usability risks

- **Selling on the harvest grade** - prevention: the sale preview uses the regraded value and labels it; recovery: the ticket shows the grade applied and the difference from the original.
- **Ignoring a heating bin** - prevention: a hot or wet bin raises the emergency card with a clock, not a passive flag; recovery: aerate, dry or sell now side by side with costs.
- **Trusting the hold projection as a promise** - prevention: price drift and quality loss are labelled estimates with their assumptions; recovery: the nightly journal shows what actually happened and the projector re-runs on real values.
- **Trust risk - the nightly value estimate drifting from the ticket** - prevention: one valuation source for bin estimate and sale preview, both marked `estimate` until settlement; recovery: the ticket reconciliation explains any difference by its lines.

## Emotional experience and pacing

- **Before:** the quiet pressure of a full bin - grain is money and the clock is running.
- **During:** watching a trend and deciding whether patience is still paying, with the numbers doing the worrying.
- **After:** resolve - sell, dry or keep, with a reason recorded.
- **Peak and ending:** the grade-step moment on the chart is the peak; the sale ticket at the regraded value is the ending. Remove regret-baiting - a loss is attributed, never scolded.

## Juice and feedback moments

- **Nightly quality line** (level 1): the journal posts moisture, grade and value change with a cause; reduced motion: same; sound: none.
- **Grade step** (level 2): the chart marks the step and the bin chip changes once; reduced motion: text update; sound: none.
- **Drying batch** (level 2): the bin card shows recovery progress and cost; reduced motion: static text; sound: dryer hum, opt-in.
- **First bin sealed safe** (level 3 milestone): the risk pill clears and the trend line settles green with a single stamp; reduced motion: final values; sound: none.

## Open questions

- Do students sell before quality drops, or only after a price rally fails?
- Is the sell-or-hold projector persuasive enough, or does price drift dominate it?
- Should aeration automation be trusted by default with a confirmation, or always stay manual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows grade, moisture, temperature, days held and an estimated value.
- [ ] The nightly quality change appears in the journal with a reason and a value effect.
- [ ] The sell-or-hold projector includes quality loss, not just price drift.
- [ ] Drying shows cost and expected grade recovery before commitment.
- [ ] The settlement uses the regraded value, and the ticket shows it.
- [ ] The same seed produces the same nightly quality path and the same settlement.

## Core dependencies (out of scope)

- The nightly stored-quality aging model and whether it mutates the lot grade that settlement reads.
- Drying recovery of grade and its cost.
- Bin capacity, aeration and temperature models.
- The elevator pricing path that must consume the regraded value.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Storage is a passport, not a dashboard: `storageLotPassport` returns a flat row list and flags (`lot-quality.ts:346-452`) with no trend, projection or value estimate.
  - `storability`, `holdingTempC`, `holdingRhPct` and `storageLossPct` are projected only for root lots (`observe-views-slices.ts:180-190`), so a grain bin card cannot show the same quality story as a potato clamp.
  - No history: the observation is a snapshot, and `StorageDesk` keeps none between turns, so a decline can only be inferred by the player writing numbers down.
  - The nightly aging is invisible. `describeFarmDelta` (`feedback.ts:76-114`) has no quality fields, and the day recap (`day-recap-dialog.tsx:25-47`) therefore cannot say "Bin 2: moisture +0.2%, grade held, value -$40".
  - There is no "quality slipping" suggestion: `buildSuggestions` watches holding-window and heating flags only (`suggestions.ts:195-220`), not a downward trend.
  - The sell-or-hold card is about futures carry, not the bin: it never includes quality loss or storage cost, so the student's patience decision is taught by the wrong panel (`market-desk.tsx:337-432`).
  - Drying is an action with an estimate, not a recovery card: there is no target-moisture chart, no expected grade recovery and no break-even line against holding.
  - A heating bin raises a text flag, not an emergency card with `aerate`, `dry` and `sell now` side by side and their costs (`storage-desk.tsx:191-204`).
  - The settlement ticket shows the grade applied only as a details row; the difference from the harvest grade is not called out.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
