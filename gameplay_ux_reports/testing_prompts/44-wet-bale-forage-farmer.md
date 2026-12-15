# Wet-bale forage farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/44-wet-bale-forage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk has a working forage planner with moisture gauges and a lot list with heating/combustion badges, and the Storage desk explains wet-bale risk in prose; but there is no bale card with storage kind or a labelled monthly-loss estimate, no barn-versus-field-stack comparison, no per-lot night line, no quality history and no held finding, and the storage bands the engine already publishes never reach the Guided Farm screen.

## What the prompt asks for

- Show the documented field-stack versus barn monthly loss rate, clearly marked as an estimate.
- Treat an over-moisture bale as a combustion risk with odds, not just a quality note.
- Downgrade a lot from persisted moisture and storage type each night.
- Put the avoided barn cost beside spoilage and replacement feed cost so the trade is honest.
- Keep quantity and quality integer-safe and conserved after a loss.
- Record each attempt as held or not-held so a wet outdoor stack that keeps full value is a finding.
- A bale card carrying crop, moisture, quantity, quality, storage kind and monthly loss.
- A storage dialog comparing barn (cost, low loss) against field stack (no cost, higher loss, combustion risk), both options always visible.
- A combustion badge (Low / Watch / High) driven by moisture, with a plain explanation.
- A night report line per lot: loss percent, quality change, or "combustion".
- A feed inventory showing quantity, quality and the replacement cost of a lost lot.
- Before commitment: moisture, expected loss per storage kind, barn cost and risk band; warnings such as "This bale is above safe moisture; the field stack risks combustion".
- Never hide a loss, a downgrade, a combustion event, or a wet lot that kept full value.
- An empty state: "No forage lots. Bale a cutting to create one."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bale card with moisture, quantity, quality, storage kind, monthly loss | partial | partial | no | Forage lots render `lotId`, crop, kg, moisture, `Q`, risk badges and value (`equipment-desk.tsx:2676-2712`); `ForageLotView` has no storage kind or loss estimate (`protocol.ts:3134-3148`; projection keys `observation.ts:3406-3432`) |
| Storage choice barn versus field stack | no | partial | no | `manage_forage` schedule accepts `storageId` defaulting to barn (`registry-work-order-forage.ts:211-223`); it is one schema field inside a generic form, with no comparison |
| Combustion risk badge with band and explanation | partial | no | no | Only a bare `RiskBadge level="high"` when `combustionRiskPct > 0`, and medium for heating (`equipment-desk.tsx:2696-2701`); the engine computes `riskBand` (`observe-views.ts:981-990`) and nobody renders it |
| Monthly loss visible on the lot | no | no | no | `FORAGE_STORAGE` bands (`forage-constants.ts:7-12`) are published on the tool read (`registry-work-order-forage.ts:351-359`) and as `storageBands` (`observe.ts:572-579`); the frontend reads neither |
| Night report per lot: loss, downgrade, combustion | no | no | partial | The day recap lists cash, messages, alerts and deadlines (`day-recap-dialog.tsx:23-74`; `feedback.ts:76-113`); the combustion notice exists (`forage.ts:1727-1732`) but arrives as a generic alert |
| Feed inventory with replacement cost | partial | partial | no | Product stock and value in the Market desk inventory (`market-desk.tsx:211-233`, `910`); no lost-lot replacement line anywhere |
| Quality downgrade history | no | no | no | Quality is one `Q` number (`equipment-desk.tsx:2691-2695`); the journal keeps codes and lines, not lot quality history (`language.ts:1-90`) |
| Wet stack keeping full value flagged as a finding | no | no | no | Findings exist only for integrity probes on the Integrity desk (`integrity-desk.tsx:1154-1218`); no farm-event finding surface |
| Before-commitment loss and risk preview | no | partial | no | Generic preview with state hash (`action-dialog.tsx:457-510`); the bale path returns no loss or risk fields |
| Empty state | partial | partial | no | "No baled forage on hand." (`equipment-desk.tsx:2680-2681`); the prompt's copy has no dedicated home |
| Plain-language wet-bale guidance | partial | partial | no | Storage hints explain the 18% safe band, heating and drying (`storage-desk.tsx:240-355`; `lot-quality.ts:882-921`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Forage desk. Forage is a planner section and a lot list inside the Equipment desk (`equipment-desk.tsx:2536-2712`), so the baling story has no home screen and no empty-state teaching.
- The bale card omits storage kind although the engine lot has it: `storageId` is set at baling (`forage.ts:224-240`, `registry-work-order-forage.ts:211-223`) but `ForageLotView` drops it (`protocol.ts:3134-3148`).
- The monthly loss rate is published but unread: `FORAGE_STORAGE` (`forage-constants.ts:7-12`) drives the nightly loss (`forage.ts:803-815`) and is returned by the tool read (`registry-work-order-forage.ts:351-359`), yet no Guided screen shows it before or after storage.
- The combustion badge carries no odds or basis. The engine knows the persisted percentage and band (`observe-views.ts:981-990`; `forage.ts:1126-1189`), and the UI shows one red badge (`equipment-desk.tsx:2699-2701`).
- The night report is a cash delta. `DayRecapDialog` renders `describeFarmDelta` (`day-recap-dialog.tsx:23`; `feedback.ts:76-113`), which has no lot quantity, quality or combustion channel, so a spoilage night reads as an unexplained cash change.
- A combustion notice lands as an unlabelled alert. The Alerts tab does render severity and enabling tool through `AlertRow` (`journal-panel.tsx:487-542`; `game-ui.tsx:62-134`), but nothing pairs the lot, the loss and the risk that preceded it.
- The barn-versus-field trade is never shown. `sell_forage` is the only forage action in the friendly catalog (`action-catalog.ts:1315-1320`); bale storage is buried in `manage_forage`.
- Quality decay is invisible: no before/after grade, no reason, no history, so the prompt's "downgraded from prime to good" line cannot appear.
- A wet lot that keeps full value cannot be flagged: there is no held row, acknowledgment state or journal kind for a farm finding.

## Proposed UX

- **Forage desk** in the Office between Equipment and Storage, with three stacked cards: Bales, Storage choice and Feed cover. It uses the existing office tab shell rather than a new screen.
- **Bale card** per lot: crop icon and name, a moisture chip reading "24% - above the 18% safe band", quantity in kg and bales, quality as a word plus grade, storage kind as "Field stack" / "Under roof" / "Wrapped bag" / "Silage bunker", and a loss line marked *estimate* with its band source.
- **Combustion badge**: Low / Watch / High with the persisted nightly percentage and one basis line ("stamped at baling from 24% moisture"), expanding to "Wet hay heats until it can catch fire".
- **Storage dialog**: two columns, Under roof (monthly cost, low loss) and Field stack (no cost, higher loss, combustion risk), each with a loss estimate and a 30-day and 90-day total; the footer compares them in one sentence and the confirm button repeats the chosen trade.
- **Night report**: a Forage group in the day recap listing each lot with quantity before and after, loss percent, quality change, or a "combustion" line with kg and value lost; a lot that lost nothing is listed as "held full value".
- **Feed cover card**: usable forage kg, cover days and the replacement cost of the lost lot at the current quote, so the saved barn cost is weighed against real spoilage.
- **Finding row**: a wet field-stack lot that lost nothing overnight is held amber with "This should have lost value - report it" until acknowledged, and is never styled as a reward.
- **Empty state**: "No forage lots. Bale a cutting to create one." with a button that opens the baling action.
- **Primary flow**: open Forage desk -> read moisture, storage and risk on the bale card -> open Storage choice -> compare barn against field with estimates labelled -> confirm -> advance the night -> read the per-lot line in the day recap -> feed, move or sell.

## Data and server needs

- Add `storageId` and a labelled `monthlyLossEstimatePct` (with its band source) to `ForageLotView` (`protocol.ts:3134-3148`), projected from the persisted lot, never recomputed in the client.
- Project the storage bands and combustion `riskBand`/`basis` into `TurnContext` so the dialog and badge are engine values (`observe.ts:572-579`; `observe-views.ts:981-990`).
- Return per-lot night results (quantity before/after, loss kg, quality before/after, combustion kg and value) from the same pass that posts them (`forage.ts:803-889`).
- Surface the `FORAGE_COMBUSTION` notice with its severity and enabling tool in the inbox and recap (`forage.ts:884-889`, `1727-1732`).
- Publish feed cover and budget closure for the replacement-cost line (`registry-work-order-forage.ts:338-344`).
- Keep `redactSeeds` (`observation.ts:77`): combustion odds and loss percentages are not RNG seeds.

## Accessibility

- Risk is text plus icon plus colour ("High - 20% nightly"), never a lone red badge.
- Moisture carries its safe band, quantity carries kg and bale units, quality is a word plus a grade, and every money figure uses tabular figures and a currency symbol.
- The storage comparison is a real two-column table with a caption, row headers and a totals row that reads correctly without the visual columns.
- Night lines are static text; combustion never flickers or pulses. Reduced motion removes the lot-row transition and leaves the numbers.
- The finding row is focusable, announced politely and dismissible with Enter or Escape.
- At 360 px the two-column comparison stacks barn above field with both totals intact, the risk badge stays text plus icon, and the night report wraps rather than truncating a lot name.

## Player mental model and learnability

- **Prerequisites:** wet hay spoils, shelter costs money, and a stored lot is worth what it will still sell for.
- **Likely misconception:** open storage is free. The monthly loss and combustion odds must correct it before commitment, not after a bad night.
- **First success:** drying a cutting into the safe band and seeing a low-loss month posted for the barn lot.
- **Teaching order:** moisture -> storage choice -> monthly loss -> quality -> combustion -> feed replacement.
- **Safe practice:** Practice mode with a fixed seed and a fast-forward night; a storage move is previewed and reversible before the night commits.

## Usability risks

- **The monthly loss is invisible, so the field stack looks free** - prevention: the bale card and storage dialog show the band and the estimate label; recovery: the day recap lists the posted loss per lot.
- **Combustion reads as random punishment** - prevention: the badge states the persisted percentage and moisture basis before the night; recovery: the recap names the lot, kg and value lost with the next action.
- **The barn cost is compared to zero** - prevention: the comparison row puts barn cost beside expected spoilage and replacement feed; recovery: the season summary shows both totals.
- **Trust risk - a projected loss is read as settled** - prevention: every projection carries "(estimate)" and the night report is the only settled number; recovery: the report line shows the actual loss beside the estimate.
- **The barn option is disabled with no visible reason** - prevention: the option reads "Barn full - 0 spaces" and links to the inventory; recovery: moving or feeding a lot re-enables it without losing the chosen lot.

## Emotional experience and pacing

- **Before:** confidence in a cheap solution - the bale is stacked in the field and nothing has gone wrong yet.
- **During:** a slow, honest tightening as each night posts a small loss and the risk badge refuses to go away.
- **After:** a healthy respect for storage, and either relief that the barn earned its cost or resolve to feed the lot sooner.
- **Peak and ending:** the peak is the first combustion warning on a high-moisture stack; the ending is a full barn or a smaller, better lot. Remove the feeling of arbitrary loss - the odds were shown before the night.

## Juice and feedback moments

- **Monthly loss posts** (level 2): the lot quantity settles to its new value and one night line reads; reduced motion: final numbers only; sound: none.
- **Quality downgrade** (level 2): the grade chip steps down with a text label and a short history entry; reduced motion: static chip; sound: one low note, opt-in.
- **Wet stack keeps full value - a finding** (level 3): the lot row is held with an amber text banner until acknowledged; reduced motion: static held row; sound: none - it must never feel like a reward.

## Open questions

- Should combustion be a rare hard loss or a gradual heat penalty the player can still react to?
- How long is a forage season in the pacing, so the monthly loss reads as a real trade rather than a rounding error?
- Should the barn be purchased once, rented per lot, or capacity-limited, and which version teaches storage cost best?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field-stack and barn lots show their documented monthly loss rates as labelled estimates.
- [ ] An over-moisture bale carries a combustion percentage and a plain explanation, not only a quality note.
- [ ] Quality decay from persisted moisture and storage type appears in the night report and the lot history.
- [ ] The avoided barn cost is shown against spoilage and replacement feed cost.
- [ ] A wet field stack that keeps full value is flagged as a finding.
- [ ] No raw tool name, JSON or lot id appears on the bale card, storage dialog or night report; the lot is named by crop, moisture and storage kind.
- [ ] Moisture is a bounded percent, quantity is unit-labelled, and every projected loss is marked as an estimate; a missing estimate reads "Estimate unavailable", not 0%.
- [ ] The storage choice and feeding end in an in-dialog receipt with the expected loss and the lot remaining.
- [ ] The storage and feed dialogs share one shell; the disabled barn option carries its reason in text and Escape closes with focus return.
- [ ] At 360 px the comparison stacks without dropping a column, and an axe scan of the storage dialog reports no serious/critical violations.

## Core dependencies (out of scope)

- Forage storage loss rates, night advancement and combustion rolls are engine authority (`forage.ts:803-889`); the UI displays the outcomes.
- Weather drives moisture through the engine; the UI shows the reading and never computes it.
- Crop-quality decay is engine-owned; the UI shows the grade change.
- Feed value and NAV are scoring authority; the UI never recomputes them.
- If the engine does not publish a loss estimate, the card shows "Estimate unavailable" rather than a guess.
