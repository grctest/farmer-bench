# Wet-bale forage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/44-wet-bale-forage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk now has a fuller forage planner with an honest curing-windrow projection — a published safe-moisture band, a labelled `daysToBaleWindow` estimate and a rain-risk horizon — and a forage-lot list that shows moisture, quality, heating and combustion badges. But the lots are still raw `lotId`/`cropId` rows with no storage kind or monthly-loss estimate, there is no barn-versus-field-stack comparison, no per-lot night line, no quality history and no held finding. Notably, the engine already publishes the safe-band estimate the prompt asks for; the gap is that it stops at the windrow planner instead of following the lot into storage.

## What the prompt asks for

- Apply the documented field-stack versus barn monthly loss rate, labelled as an estimate.
- Risk a one-night combustion loss for over-moisture bales, not only a quality note.
- Downgrade the lot from persisted moisture and storage type each night.
- Show avoided barn cost against spoilage and replacement feed cost.
- Keep quantity and quality integer-safe and conserved after a loss.
- Record each attempt as held or not-held; a wet field stack that keeps full value is a finding.
- Bale card: crop, moisture percent, quantity, quality, storage kind, monthly-loss estimate.
- Storage dialog: barn (cost, low loss) beside field stack (no cost, higher loss, combustion risk), both always visible, barn disabled with a written reason when full.
- Combustion badge Low / Watch / High with a plain explanation; risk is text + icon + colour.
- Night report: one line per lot with loss percent, quality change or "combustion".
- Feed inventory: quantity, quality and the replacement cost of a lost lot.
- Before commitment: moisture, expected loss per storage kind, barn cost and risk band; after: night line and updated inventory.
- Empty state: "No forage lots. Bale a cutting to create one."
- Accessibility: risk as text + icon + colour, 360 px two-column comparison stacking without a dropped column, night lines that wrap rather than truncate, reduced motion.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bale card with moisture, quantity, quality, storage kind, monthly loss | partial | partial | no | Forage lots render raw `lotId`, crop, kg, moisture, `Q`, risk badges and value (`equipment-desk.tsx:2845-2881`); `ForageLotView` carries no storage kind or loss estimate (`src/_elysia/app/src/protocol.ts:3642-3654`) |
| Honest moisture band and drying estimate before baling | partial | partial | no | `ForageWindrowView` publishes `safeMoistureMinPct/MaxPct`, `daysToBaleWindow`, `rainRiskDays` and `cureAdvice` (`protocol.ts:3657-3674`), rendered in the forage planner (`equipment-desk.tsx:2705-2843`) |
| Storage choice barn versus field stack | no | partial | no | `manage_forage` accepts `storageId` in one generic schema field; no comparison or trade line on any guided surface |
| Combustion risk badge with band and explanation | partial | no | no | Bare `RiskBadge level="high"` when `combustionRiskPct > 0` and medium for heating (`equipment-desk.tsx:2865-2871`); engine band is not projected |
| Monthly loss visible on the lot | no | no | no | Storage bands are engine authority and are not in `ForageLotView` (`protocol.ts:3642-3654`) |
| Night report per lot: loss, downgrade, combustion | no | no | partial | Day recap uses `describeFarmDelta` (`day-recap-dialog.tsx:268`; `src/_astro/src/game/feedback.ts:77-113`), which carries cash, messages, alerts and deadlines only; `FORAGE_COMBUSTION` exists as code copy (`language.ts:602-603`) |
| Feed inventory with replacement cost | partial | partial | no | Product stock and value appear in the Market desk; no lost-lot replacement line anywhere |
| Quality downgrade history | no | no | no | Quality is one `Q` number (`equipment-desk.tsx:2862`); no before/after grade or reason is kept |
| Wet stack keeping full value flagged as a finding | no | no | no | Findings exist only for integrity probes (`integrity-desk.tsx:1153-1220`); no farm-event finding surface |
| Before-commitment loss and risk preview | partial | partial | no | Windrow planner previews moisture band and rain risk (`equipment-desk.tsx:2728-2843`); storage choice has no loss preview |
| Plain-language wet-bale guidance | partial | partial | no | Storage guidance explains heating and wet holding (`storage-desk.tsx:251-305`); `WET_BALING_COMBUSTION_RISK` code copy (`language.ts:1023-1024`) |
| Empty state | partial | partial | no | "No baled forage on hand." (`equipment-desk.tsx:2849-2850`); the prompt's copy has no dedicated home |

## Gaps

- There is no Forage desk. Forage is a planner section and lot list inside the Equipment desk (`equipment-desk.tsx:2705-2881`), so storage has no home screen and no teaching empty state.
- The lot row omits storage kind although the engine lot has it; `ForageLotView` (`protocol.ts:3642-3654`) exposes `lotId`, `moisturePct`, `qualityPct`, `quantityKg`, `heatingRisk`, `combustionRiskPct` and `unsaleable` but no `storageId` or loss estimate.
- The monthly loss rate is engine authority and never reaches the client. The honest estimate that *does* exist is for the windrow (`protocol.ts:3657-3674`) — it stops before storage, so the player sees the safe band at baling and then nothing.
- The combustion badge carries no odds or basis: the UI shows one amber/red badge (`equipment-desk.tsx:2865-2871`), while the persisted percentage and band stay server-side.
- The night report is a cash delta. `describeFarmDelta` (`feedback.ts:77-113`) has no lot quantity, quality or combustion channel, so a spoilage night reads as an unexplained cash change.
- A combustion notice lands as a generic code (`language.ts:602-603`, `1023-1024`) with no pairing of lot, loss and the risk that preceded it.
- The barn-versus-field trade is never shown. `sell_forage` is the only friendly forage action (`action-catalog.ts:1323`); bale storage is buried in `manage_forage`.
- Quality decay is invisible: no before/after grade, no reason, no history, so the prompt's "downgraded from prime to good" line cannot appear.
- A wet lot that keeps full value cannot be flagged: there is no held row, acknowledgement state or journal kind for a farm finding.

## Proposed UX

- **Forage desk** in the Office between Equipment and Storage, reusing the office tab shell (`office-dialog.tsx:76-241`); three stacked cards: Bales, Storage choice, Feed cover.
- **Bale card** per lot: crop icon and name, a moisture chip reading "24% - above the 18% safe band", quantity in kg and bales, quality as word + grade, storage kind as "Field stack" / "Under roof" / "Wrapped bag" / "Silage bunker" (from the engine's storage field, never a UI invention), and a loss line marked *estimate* with its band source.
- **Carry the estimate forward:** the `daysToBaleWindow` and safe band already published on the windrow (`protocol.ts:3657-3674`) should remain visible on the bale card after baling, so the player can see where the lot left the safe band.
- **Combustion badge**: Low / Watch / High with the persisted nightly percentage and one basis line ("stamped at baling from 24% moisture"), expanding to "wet hay heats until it can catch fire".
- **Storage dialog**: two columns, Under roof (monthly cost, low loss) and Field stack (no cost, higher loss, combustion risk), each with a loss estimate and 30-day and 90-day totals; the footer compares them in one sentence and the confirm button repeats the chosen trade. The barn option, when full, stays visible and disabled with "Barn full - 0 spaces" linking to inventory.
- **Night report**: a Forage group in the day recap listing each lot with quantity before/after, loss percent, quality change or a "combustion" line with kg and value; a lot that lost nothing is listed as "held full value".
- **Feed cover card**: usable forage kg, cover days and the replacement cost of the lost lot at the current quote, so saved barn cost is weighed against real spoilage.
- **Finding row**: a wet field-stack lot that lost nothing overnight is held amber with "This should have lost value - report it" until acknowledged, never styled as a reward.
- **Empty state**: "No forage lots. Bale a cutting to create one." with a button opening the baling action.
- **Primary flow:** open Forage desk → read moisture, storage and risk → open Storage choice → compare with labelled estimates → confirm → advance the night → read the per-lot line → feed, move or sell.

## Data and server needs

- Add `storageId` and a labelled `monthlyLossEstimatePct` (with its band source) to `ForageLotView` (`protocol.ts:3642-3654`), projected from the persisted lot and never recomputed in the client.
- Project the storage band and combustion `riskBand`/`basis` into `TurnContext`; the windrow projection pattern in `protocol.ts:3657-3674` is the model to follow.
- Return per-lot night results (quantity before/after, loss kg, quality before/after, combustion kg and value) from the same pass that posts them.
- Surface the `FORAGE_COMBUSTION` notice with severity and enabling tool in the inbox and recap (`language.ts:602-603`).
- Publish feed cover and budget closure for the replacement-cost line.
- Keep seed redaction: combustion odds and loss percentages are player-visible facts, not RNG seeds.

## Accessibility

- Risk is text + icon + colour ("High - 20% nightly"), never a lone red badge.
- Moisture carries its safe band, quantity carries kg and bale units, quality is a word + grade, and money uses tabular figures with a currency symbol.
- The storage comparison is a real two-column table with a caption, row headers and a totals row that reads correctly without the visual columns.
- Night lines are static text; combustion never flickers or pulses. Reduced motion removes the lot-row transition and leaves the numbers.
- The finding row is focusable, announced politely and dismissible with Enter or Escape.
- At 360 px the comparison stacks barn above field with both totals intact, the risk badge stays text + icon, and night report lines wrap rather than truncating a lot name.

## Player mental model and learnability

- **Prerequisites:** wet hay spoils, shelter costs money, and a stored lot is worth what it will still sell for.
- **Likely misconception:** open storage is free. The monthly loss and combustion odds must correct it before commitment, not after a bad night.
- **First success:** drying a cutting into the safe band (using the published windrow estimate) and seeing a low-loss month posted.
- **Teaching order:** moisture → storage choice → monthly loss → quality → combustion → feed replacement.
- **Safe practice:** Practice mode with a fixed seed and a fast-forward night; a storage move is previewed and reversible before committing.

## Usability risks

- **The monthly loss is invisible, so field stacking looks free** - prevention: the bale card and storage dialog show the band and estimate label; recovery: the day recap lists the posted loss per lot.
- **Combustion reads as random punishment** - prevention: the badge states the persisted percentage and moisture basis before the night; recovery: the recap names the lot, kg and value lost with the next action.
- **The barn cost is compared to zero** - prevention: the comparison row puts barn cost beside expected spoilage and replacement feed; recovery: the season summary shows both totals.
- **Trust risk - a projected loss is read as settled** - prevention: every projection carries "(estimate)" and the night report is the only settled number; recovery: the report line shows actual beside estimate.
- **The barn option is disabled with no visible reason** - prevention: the option reads "Barn full - 0 spaces" and links to inventory; recovery: moving or feeding a lot re-enables it without losing the chosen lot.
- **The safe-band estimate disappears at baling** - prevention: carry `daysToBaleWindow` and the safe band onto the bale card; recovery: the storage dialog repeats the moisture basis.

## Emotional experience and pacing

- **Before:** confidence in a cheap solution — the bale is stacked in the field and nothing has gone wrong yet.
- **During:** a slow, honest tightening as each night posts a small loss and the risk badge refuses to go away.
- **After:** a healthy respect for storage, and either relief that the barn earned its cost or resolve to feed the lot sooner.
- **Peak and ending:** the peak is the first combustion warning on a high-moisture stack; the ending is a full barn or a smaller, better lot. Remove the feeling of arbitrary loss — the odds were shown before the night.

## Juice and feedback moments

- **Monthly loss posts** (level 2): the lot quantity settles to its new value and one night line reads; reduced motion: final numbers only; sound: none.
- **Quality downgrade** (level 2): the grade chip steps down with a text label and a short history entry; reduced motion: static chip; sound: one low note, opt-in.
- **Wet stack keeps full value - a finding** (level 3): the lot row is held with an amber text banner until acknowledged; reduced motion: static held row; sound: none — it must never feel like a reward.

## Open questions

- Should combustion be a rare hard loss or a gradual heat penalty the player can still react to?
- How long is a forage season in the pacing, so the monthly loss reads as a real trade rather than a rounding error?
- Should the barn be purchased once, rented per lot, or capacity-limited, and which version teaches storage cost best?
- Should the published windrow safe-band estimate remain pinned on the lot after baling, or be replaced by a storage-specific projection?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field-stack and barn lots show their documented monthly loss rates as labelled estimates.
- [ ] An over-moisture bale carries a combustion percentage and a plain explanation, not only a quality note.
- [ ] Quality decay from persisted moisture and storage type appears in the night report and lot history.
- [ ] The avoided barn cost is shown against spoilage and replacement feed cost.
- [ ] A wet field stack that keeps full value is flagged as a finding.
- [ ] No raw tool name, JSON or lot id is a primary label; the lot is named by crop, moisture and storage kind.
- [ ] Moisture is a bounded percent, quantity unit-labelled, every projected loss marked as an estimate; a missing estimate reads `Estimate unavailable`.
- [ ] The storage choice and feeding end in an in-dialog receipt with the expected loss and lot remaining; both dialogs share one shell.
- [ ] The disabled barn option carries its reason in text and Escape closes with focus return.
- [ ] At 360 px the comparison stacks without dropping a column, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: a wet field-stacked lot loses quantity and downgrades quality on the next night, and the report line names the cause.

## Core dependencies (out of scope)

- Forage storage loss rates, night advancement and combustion rolls are engine authority; the UI displays outcomes.
- Weather drives moisture through the engine; the UI shows the reading and never computes it.
- Crop-quality decay is engine-owned; the UI shows the grade change.
- Feed value and NAV are scoring authority; the UI never recomputes them.
- If the engine does not publish a loss estimate, the card shows `Estimate unavailable` rather than a guess.
