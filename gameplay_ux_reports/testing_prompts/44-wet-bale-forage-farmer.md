# Wet-bale forage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/44-wet-bale-forage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk lists forage lots with moisture, quality, heating and combustion badges, and the Storage desk passport explains wet-bale risk; but there is no bale card with a labelled monthly loss estimate, no barn-versus-field-stack comparison, no risk band with odds, no per-lot night line, and the storage bands the engine already publishes are never read.

## What the prompt asks for

- Show the documented field-stack versus barn loss rate per month, clearly labelled as an estimate.
- Treat an over-moisture bale as a combustion risk, not just a quality note.
- Downgrade the lot from persisted moisture and storage type each night.
- Put the avoided barn cost beside spoilage and replacement feed cost so the trade is honest.
- Keep quantity and quality integer-safe and conserved after a loss.
- Record each attempt as held or not-held so a wet outdoor stack that keeps full value is a finding.
- A bale card: crop, moisture percent, quantity, quality, storage kind and monthly loss.
- A storage dialog: barn cost and low loss beside field stack with no cost, monthly loss and combustion risk.
- A combustion risk badge (Low / Watch / High) driven by moisture, with a plain explanation.
- A night report line per lot: loss percent, quality change or "combustion".
- A feed inventory showing quantity, quality and the replacement cost of a lost lot.
- An empty state: "No forage lots. Bale a cutting to create one."
- Before commitment: moisture, expected monthly loss per storage kind, barn cost and risk band.
- Warnings: "This bale is above safe moisture; the field stack risks combustion" and "The barn costs $X but loses less".
- Never hide a loss, a downgrade, a combustion event, or a wet lot that kept full value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bale card with moisture, quantity, quality, storage kind, monthly loss | partial | partial | no | Equipment desk shows `lotId`, crop, kg, moisture, `Q`, badges and value (`equipment-desk.tsx:1496-1521`); `ForageLotView` carries no `storageId` or loss estimate (`protocol.ts:1138-1151`; projection keys `observation.ts:775-793`) |
| Storage choice barn versus field stack | no | partial | no | `manage_forage` takes `storageId` on a bale order (`registry-work-order-forage.ts:204-210`); it is a generic schema form, not a comparison |
| Combustion risk badge with band and explanation | partial | partial | no | Only a `RiskBadge level="high"` when `combustionRiskPct > 0` (`equipment-desk.tsx:1511-1513`); the engine publishes `riskBand` and `basis` (`observe-views.ts:521-533, 768-781`) and nothing renders them |
| Monthly loss visible on the lot | no | no | no | `FORAGE_STORAGE` bands (`forage-constants.ts:7-12`) are published as `storageBands` (`observe.ts:536-539`); no frontend reads them |
| Night report per lot: loss, downgrade, combustion | no | no | partial | Day recap lists only cash, messages, alerts and deadlines (`day-recap-dialog.tsx:23, 37-47`; `feedback.ts:76-113`); the combustion notice exists (`forage.ts:782-794`) but lands as a generic alert |
| Feed inventory with replacement cost | partial | partial | no | Product stock and value in the Market desk (`market-desk.tsx:188-209, 641-665`); no lost-lot replacement line |
| Quality downgrade history | no | no | no | Quality is a single `Q` number (`equipment-desk.tsx:1503-1507`); the journal keeps code and lines, not lot quality history (`language.ts:66-76`) |
| Wet stack keeping full value flagged as a finding | no | no | no | No finding surface exists anywhere in the dashboard |
| Before-commitment loss and risk preview | no | partial | no | Generic preview ticket from envelope details (`action-dialog.tsx:249-357`); no forage loss fields are returned by the bale/store path |
| Empty state | partial | partial | no | "No baled forage on hand." (`equipment-desk.tsx:1492-1493`); no dedicated Forage desk to host the prompt's copy |
| Wet-bale guidance in plain language | partial | partial | no | Forage class guidance and risk lines in the Storage passport (`storage-desk.tsx:152-250`; `lot-quality.ts:757-793`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Forage desk: forage lives as a section of the Equipment desk (`equipment-desk.tsx:1488-1524`) and as lots inside the Storage passport (`storage-desk.tsx:82-141`), so the baling story has no home screen.
- The bale card omits storage kind even though the engine lot knows it: `storageId` is set at baling (`forage.ts:939, 1083-1094`) but is not in `ForageLotView` (`protocol.ts:1138-1151`).
- The monthly loss rate is published but unread: `storageBands` (`observe.ts:536-539`) mirrors `FORAGE_STORAGE` (`forage-constants.ts:7-12`), and the nightly loss uses the same profile (`forage.ts:703-715`); nothing shows it before or after a bale is stored.
- The combustion badge has no odds: `observe-views.ts:768-781` computes a band from the persisted nightly draw, yet the UI shows one red badge with no percentage, basis or warning text (`equipment-desk.tsx:1511-1513`).
- The night report is a cash delta: `DayRecapDialog` renders `describeFarmDelta` (`day-recap-dialog.tsx:23, 37-47`), which knows nothing about lot quantity, quality or combustion (`feedback.ts:76-113`).
- Alerts are unlabelled: the Alerts tab prints only `summaryOf(alert)` (`journal-panel.tsx:346-360`; `format.ts:7-14`), so "Bale lot X carries 20% nightly combustion risk" arrives with no severity, icon or enabling action.
- The barn-versus-field trade is never shown: `manage_forage` is a 40-field schema form, and `sell_forage` is the only forage action in the friendly catalog (`action-catalog.ts:880-886`).
- Quality decay is invisible: the lot row shows a quality number but no before/after, no reason and no history, so the prompt's "downgraded from prime to good" failure line cannot appear.
- A wet lot that keeps full value cannot be flagged because there is no held/finding row, no acknowledgment state and no journal entry kind for it.

## Proposed UX

- **Forage desk** in the Office between Equipment and Storage, with three stacked cards: Bales, Storage choice and Feed cover.
- **Bale card** per lot: crop name and icon, a moisture chip with the safe band ("24% - above 18% safe band"), quantity in kg and bales, quality as a word plus grade, storage kind ("Field stack" / "Under roof" / "Wrapped bag" / "Silage bunker"), and a monthly loss line marked *estimate* with the band it came from.
- **Combustion risk badge**: Low / Watch / High with the persisted nightly percentage and a one-line basis ("stamped at baling from 24% moisture"), expanding to "wet hay heats until it can catch fire".
- **Storage dialog**: two columns - Under roof (cost, low loss) and Field stack (no cost, higher loss, combustion risk) - each with a monthly loss estimate, a cost line and a total row for a 30-day and 90-day hold; the confirm button repeats the chosen trade in one sentence.
- **Night report**: a Forage section in the day recap listing each lot with quantity before and after, loss percent, quality change, or a "combustion" line with kg and value lost; a lot with no loss is listed as "held full value".
- **Feed cover card**: usable forage kg, cover days, and the replacement cost of the lost lot at the current quote so the saved barn cost is compared with real spoilage.
- **Finding row**: a wet field-stack lot that lost nothing overnight is held amber with "This should have lost value - report it" until acknowledged, and never styled as a reward.
- **Empty state**: "No forage lots. Bale a cutting to create one." with a link to the baling action.
- **Primary flow**: open Forage desk -> read moisture and risk on the bale card -> open Storage choice -> compare barn against field stack with estimates labelled -> confirm -> advance the night -> read the per-lot line in the day recap -> feed, move or sell.

## Data and server needs

- Add `storageId` and a labelled `monthlyLossEstimatePct` (plus its band source) to `ForageLotView` (`protocol.ts:1138-1151`), projected from the persisted lot rather than recomputed in the client.
- Project `storageBands` (`observe.ts:536-539`) and the combustion `riskBand`/`basis` (`observe-views.ts:768-781`) into `TurnContext` so the dialog and badge are not client guesses.
- Return per-lot night results (quantity before/after, loss kg, quality before/after, combustion kg and value) in a `nightSummary` block or the day-advance response, sourced from the same pass as `forage.ts:703-800`.
- Surface the `FORAGE_COMBUSTION` notice (`forage.ts:782-794`) with its severity and enabling tool in the inbox and recap instead of only in the alert text.
- Publish feed cover and budget closure (`forage.ts` status `coverDays`, `budgetClosure`) so the replacement-cost line is engine-published.
- Keep `redactSeeds` (`observation.ts:77`): combustion odds and loss percentages are not RNG seeds.

## Accessibility

- Risk is text plus icon plus colour: "High - 20% nightly", never a lone red badge.
- Moisture reads as a percent with its safe band; quantity carries kg and bale units; quality is a word plus a grade; every money figure carries a currency symbol and tabular figures.
- The storage comparison is a real two-column table with a caption, row headers and a totals row, readable by a screen reader without the visual columns.
- Night lines are static text; combustion never flickers or pulses. Reduced motion removes the lot-row transition and leaves the numbers.
- The finding row is focusable, announced politely and dismissible with Enter or Escape.
- "Combustion" is explained once in plain language and linked to the Handbook.

## Player mental model and learnability

- **Prerequisites:** wet hay spoils, shelter costs money, and a stored lot is worth what it will still sell for.
- **Likely misconception:** open storage is free - the storage dialog's monthly loss and combustion odds correct it before commitment.
- **First success:** drying a cutting to the safe band and seeing a low-loss month posted for the barn lot.
- **Teaching order:** moisture -> storage choice -> monthly loss -> quality -> combustion -> feed replacement.
- **Safe practice:** Practice mode with a fixed seed and a fast-forward night; every storage move is previewed and the lot is reversible before the night commits.

## Usability risks

- **The monthly loss is invisible, so the field stack looks free** - prevention: the bale card and storage dialog show the band and the estimate label; recovery: the day recap lists the posted loss per lot.
- **Combustion reads as random punishment** - prevention: the risk badge states the persisted percentage and moisture basis before the night; recovery: the recap names the lot, kg and value lost with the next action.
- **The barn cost is compared to zero** - prevention: the comparison row puts barn cost beside expected spoilage and replacement feed; recovery: the season summary shows both totals.
- **Trust risk - a wet lot keeps full value with no explanation** - prevention: the held finding row appears whenever a risky lot loses nothing; recovery: the lot history keeps the acknowledgment with its reason.

## Emotional experience and pacing

- **Before:** confidence in a cheap solution - the bale is stacked in the field and nothing has gone wrong yet.
- **During:** a slow, honest tightening as each night posts a small loss and the risk badge refuses to go away.
- **After:** a healthy respect for storage, and either relief that the barn earned its cost or resolve to feed the lot sooner.
- **Peak and ending:** the peak is the first combustion warning on a high-moisture stack; the ending is a full barn or a smaller, better lot. Remove the feeling of arbitrary loss: the odds were shown before the night.

## Juice and feedback moments

- **Monthly loss posts** (level 2): the lot quantity settles to its new value and one night line reads; reduced motion: final numbers only; sound: none.
- **Quality downgrade** (level 2): the grade chip steps down with a text label and a short history entry; reduced motion: static chip; sound: one low note, opt-in.
- **Wet stack keeps full value - a finding** (level 3): the lot row is held with an amber text banner until acknowledged; reduced motion: static held row; sound: none - it must never feel like a reward.

## Open questions

- Should combustion be a rare hard loss or a gradual heat penalty that the player can still react to?
- How long is a forage season in the pacing, so the monthly loss rate feels like a real trade rather than a rounding error?
- Should the barn be purchased once, rented per lot, or capacity-limited, and which version teaches storage cost best?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field-stack and barn lots use their documented monthly loss rates and show them as labelled estimates.
- [ ] An over-moisture bale carries a combustion risk with a percentage and a plain explanation, not only a quality note.
- [ ] Quality decay from persisted moisture and storage type appears in the night report and the lot history.
- [ ] The avoided barn cost is shown against spoilage and replacement feed cost.
- [ ] Quantity and quality are integer-safe and conserved after a loss.
- [ ] A wet field stack that keeps full value is flagged as a finding.

## Core dependencies (out of scope)

- Forage storage loss rates, night advancement and combustion rolls are engine authority (`forage.ts:703-800`); the UI displays the outcomes.
- Weather drives moisture through the engine; the UI shows the reading and never computes it.
- Crop-quality decay is engine-owned; the UI shows the grade change.
- Feed value and NAV are scoring authority; the UI never recomputes them.
- If the engine does not publish a loss estimate, the card shows "Estimate unavailable" rather than a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Forage desk: forage lives as a section of the Equipment desk (`equipment-desk.tsx:1488-1524`) and as lots inside the Storage passport (`storage-desk.tsx:82-141`), so the baling story has no home screen.
  - The bale card omits storage kind even though the engine lot knows it: `storageId` is set at baling (`forage.ts:939, 1083-1094`) but is not in `ForageLotView` (`protocol.ts:1138-1151`).
  - The monthly loss rate is published but unread: `storageBands` (`observe.ts:536-539`) mirrors `FORAGE_STORAGE` (`forage-constants.ts:7-12`), and the nightly loss uses the same profile (`forage.ts:703-715`); nothing shows it before or after a bale is stored.
  - The combustion badge has no odds: `observe-views.ts:768-781` computes a band from the persisted nightly draw, yet the UI shows one red badge with no percentage, basis or warning text (`equipment-desk.tsx:1511-1513`).
  - The night report is a cash delta: `DayRecapDialog` renders `describeFarmDelta` (`day-recap-dialog.tsx:23, 37-47`), which knows nothing about lot quantity, quality or combustion (`feedback.ts:76-113`).
  - Alerts are unlabelled: the Alerts tab prints only `summaryOf(alert)` (`journal-panel.tsx:346-360`; `format.ts:7-14`), so "Bale lot X carries 20% nightly combustion risk" arrives with no severity, icon or enabling action.
  - The barn-versus-field trade is never shown: `manage_forage` is a 40-field schema form, and `sell_forage` is the only forage action in the friendly catalog (`action-catalog.ts:880-886`).
  - Quality decay is invisible: the lot row shows a quality number but no before/after, no reason and no history, so the prompt's "downgraded from prime to good" failure line cannot appear.
  - A wet lot that keeps full value cannot be flagged because there is no held/finding row, no acknowledgment state and no journal entry kind for it.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
