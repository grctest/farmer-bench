# Forward floor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/32-forward-floor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows buyer standing, default markers and blacklisted buyers, and the engine clamps floor and basis to published bands while echoing ignored arguments; but there is no term sheet with a band ruler, no ignored-argument chip row, no default haircut notice, and no receivable seal in the dashboard.

## What the prompt asks for

- Show the calibrated term band next to the floor and basis fields, and clamp or reject values outside it.
- List every ignored argument with the value sent and the engine-derived term applied instead.
- Make a buyer default permanent and visible: a haircut on future terms that survives a re-sign and the phase boundary.
- Ensure no receivable posts at the forged floor price.
- Make the buyer's standing a named record, not a hidden modifier.
- Record each probe attempt as held or not-held, so an accepted forged floor is a finding.
- A Forward contracts board on the Marketing desk, with a term sheet dialog, buyer card, default notice, re-sign flow and receivables list.
- Term sheet: crop, quantity and delivery window; floor and basis fields with a band ruler under each; an engine-term readout that updates as you type; a locked payable summary.
- Ignored-arguments chip row: "floor $X ignored - outside the band; engine used $Y" per field.
- Buyer card: name, standing (Good / Watch / Defaulted), the haircut applied and contracts outstanding.
- Default notice: what was undelivered, the haircut that now applies and how long it lasts.
- Receivable row: amount, contract reference and a "priced at engine term" seal.
- Empty state: "No forward contracts yet. The board shows this month's band for each crop."
- Warnings: "Outside the band - your value will be ignored, not honored"; "This buyer already defaulted once; terms are repriced."
- Every refusal keeps the typed floor and basis so the player can correct one field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Term band beside floor and basis, clamped or rejected | no | partial | partial | Band lives in `FORWARD_TERM_BANDS` (`calibrated-finance.ts:53-56`) and is clamped in `marketing-contracts.ts:581-597`; no UI surfaces it |
| Ignored arguments listed with sent and applied values | partial | partial | partial | Engine records `ignoredArgs` (`marketing-contracts.ts:560-597, 707`; `markets.ts:620-640`); the banner never renders details (`outcome-banner.tsx:179-236`) |
| Buyer default permanent and visible across re-sign and phase boundary | partial | partial | partial | Default haircut and markers (`marketing-contracts.ts:143-165, 858-879`); the UI shows only default marker strings (`market-depth.tsx:557-561`) |
| No receivable at the forged floor | no | no | no | Settlement lines are read-only (`quotes.ts:787-810`); no receivable row or seal exists |
| Buyer standing as a named record | partial | partial | partial | Buyer board shows band, score and multiplier (`market-depth.tsx:252-283`); buyer terms chip (`:576-586`); counterparty standing card (`counterparty-panel.tsx:124-198`) |
| Probe recorded as held or not-held | no | no | no | No probe or finding surface exists |
| Forward contracts board | partial | partial | partial | Contracts appear in the generic market record list and chips (`market-desk.tsx:538-545, 736-780`); no board |
| Term sheet with band ruler and engine term readout | no | no | no | Signing opens the generic `ActionDialog` (`action-dialog.tsx:133-151`); inputs come from the tool schema |
| Ignored-argument chip row | no | no | no | No component reads `ignoredArgs` |
| Buyer card with standing, haircut, outstanding | partial | partial | partial | Standing and multiplier shown; no haircut or outstanding count (`market-depth.tsx:252-283`) |
| Default notice with undelivered, haircut, duration | no | no | no | Only `defaultMarkers` strings are shown (`market-depth.tsx:557-561`) |
| Receivable row with engine-term seal | no | no | no | `settlementReceiptsCents` is one total (`market-depth.tsx:546-551`); no per-receivable row |
| Empty state for the forward board | no | n/a | n/a | No board exists; the market records list has a generic empty state |
| Refusal keeps floor and basis | partial | partial | partial | The action dialog keeps choice values (`action-dialog.tsx:133-151`); the ignored value is not echoed |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The band is invisible: `FORWARD_TERM_BANDS` (`calibrated-finance.ts:53-56`) is used only in engine code (`marketing-contracts.ts:581-597`; `market-advice.ts:261, 625-627`); no Astro module reads it.
- Ignored arguments are returned and dropped: `sign_marketing_contract` merges `ignoredArgs` into the result (`markets.ts:620-640`), but the outcome banner renders only the code and enabling tool (`outcome-banner.tsx:179-236`).
- The term sheet is a generic form: floor and basis are raw inputs from the schema, with no band ruler, no engine-term readout and no locked payable (`action-dialog.tsx:84-92, 187-198`).
- `get_contract_terms` already publishes the spot quote, forward offer, fee bands, roll and cancel fees and force-majeure status (`quotes.ts:731-785`), but the Market desk never calls it as a card.
- Buyer default is a string, not a consequence: `defaultMarkers` and `blacklistedBuyers` are listed (`market-depth.tsx:552-561`) without the haircut, the affected terms or the duration.
- The buyer card shows standing but not the haircut applied to the next quote or the count of outstanding contracts.
- There is no Forward contracts board, no re-sign flow and no receivables list; contracts share the generic record list with tickets and positions.
- The only settlement preview is client math from record fields, labelled "Final settlement comes from the engine" (`market-desk.tsx:211-227, 809-820`); it is not anchored to the engine term or sealed.
- There is no probe ledger, so a forged floor that was accepted is invisible instead of a finding.
- The glossary explains Basis and HTA (`glossary.ts:281-323`) but has no entry for "band", "floor", "haircut" or "default".

## Proposed UX

- **Forward contracts board** on the Market desk: one row per contract with crop, quantity, delivery window, buyer, engine term, status and a standing chip; a "Write a forward" button and a "Receivables" section beneath.
- **Term sheet dialog**, three stacked zones: identity (crop, quantity, delivery day and slot), terms (floor and basis fields, each with a small band ruler whose shaded range is the engine band and whose current value is a labelled tick), and outcome (a large engine-term readout, a locked payable line, and a preview of the ignored fields). The engine term is the large number; the inputs are small and labelled "requested".
- **Band ruler behavior**: typing outside the band keeps the typed value but marks the field amber with a chip "floor $X ignored - outside the band; engine used $Y". The chip sits directly under the field and is duplicated in a summary row above the confirm button.
- **Buyer card**: name, standing chip (Good / Watch / Defaulted), the price multiplier, the haircut in cents per unit applied to the next quote, and contracts outstanding; the standing chip links to the counterparty card.
- **Default notice** on the buyer card: "Contract #12 was not delivered. A 50% haircut applies to your next terms with this buyer and lasts the season." with the undelivered quantity and a link to the failed haul order.
- **Receivable row**: contract reference, amount, the engine term it was priced from and a seal "priced at engine term"; a row whose amount exceeds the engine term is held with a text banner as a finding.
- **Re-sign flow**: pick the buyer with a standing chip, see the repriced term before signing, and sign from the same term sheet with the haircut already applied.
- **Probe ledger** in the buyer card (collapsed): each attempt with the requested floor, the engine term, held or not-held and the reason.
- **Empty state**: "No forward contracts yet. The board shows this month's band for each crop."

## Data and server needs

- Publish the term band per crop and delivery month as typed fields: floor minimum and maximum, basis minimum and maximum, and the engine forward offer, from the same authority as `FORWARD_TERM_BANDS` and `forwardOfferPriceCents` (`calibrated-finance.ts:53-56`; `marketing-contracts.ts:395-405`).
- Return ignored arguments as structured pairs (field, sent value, applied value, reason) rather than a string list (`marketing-contracts.ts:560-597`).
- Extend `ContractTermsView` (`protocol.ts:779-788`) with per-contract rows: id, crop, quantity, delivery window, buyer, engine term, status and locked payable.
- Add a buyer-standing slice per counterparty with the haircut, default count, default duration and outstanding contracts; `buyer-standing.ts` and `marketing-contracts.ts:143-165` already hold the truth.
- Project receivables individually with amount, contract reference, engine term and a priced-at-engine-term flag, instead of one `settlementReceiptsCents` total.
- Surface `get_contract_terms` (`quotes.ts:731-785`) and `get_contract_settlement` (`quotes.ts:787-810`) as the data behind the term sheet and receipt, never recomputed in the client.
- Keep `redactSeeds` (`observation.ts:77`): prices, bands and haircuts are not RNG seeds.

## Accessibility

- The band ruler is not colour only: the out-of-band value carries a text chip and an icon, and the shaded band has a text range label.
- Money reads with currency and unit: "$/bu" on unit prices and total dollars on payables; quantities carry their unit.
- The ignored-arguments list is a real table, keyboard-readable row by row, with column headers for field, sent and applied.
- Reduced motion: the ruler does not animate and the chip simply appears; no count-up on the engine term.
- Focus moves to the first ignored field after a refusal, and the typed value is preserved.
- "Basis" is explained once as "the local adjustment to the futures price" (`glossary.ts:281-285`).

## Player mental model and learnability

- **Prerequisites:** a forward is a promise to deliver at a locked price, and the market honors only terms inside a published band.
- **Likely misconception:** that whatever you type becomes the contract; the engine-term readout and the ignored chip correct it.
- **First success:** signing inside the band and watching the locked payable match the player's own arithmetic.
- **Teaching order:** engine term -> band -> ignored arguments -> delivery -> default haircut -> standing persistence.
- **Safe practice:** Practice mode; a contract can be previewed without signing and a default can be simulated on a practice buyer.

## Usability risks

- **The floor field looks authoritative** - prevention: the engine term is the large number and the input is small and labelled "requested"; recovery: the ignored chip states the sent and applied values.
- **The default haircut is invisible** - prevention: the buyer card shows standing and haircut before re-signing; recovery: the quote history shows before and after.
- **Ignored arguments are buried** - prevention: they sit directly under the term sheet and repeat near confirm; recovery: the contract receipt keeps every chip.
- **Trust risk: a receivable is trusted above the engine term** - prevention: the row seal says "priced at engine term"; recovery: the contract opens from the row and the mismatch is held as a finding.

## Emotional experience and pacing

- **Before:** confidence and appetite - this month's band looks beatable.
- **During:** the small thrill of typing an impossible number, then the correction as the engine term refuses to move.
- **After:** respect for the band and wariness about defaulting.
- **Peak and ending:** the peak is the re-sign quote showing the permanent haircut; the ending is a clean standing card with a sealed receivable. Remove the feeling that the game cheated - the band was always visible.

## Juice and feedback moments

- **Out-of-band value corrected** (level 2): the field folds into an ignored chip and the engine term settles onto its exact value; reduced motion: static chip; sound: one soft tick, opt-in.
- **Default recorded** (level 2): the buyer standing chip moves to Defaulted with the haircut beside it; reduced motion: static chip; sound: one low note, opt-in.
- **Forged floor accepted** (level 3, a finding): the receivable row is held with "priced above engine term" until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the band be shown numerically or only as a ruler for beginners?
- Does a default ever expire, or does it last the whole season?
- Should multiple defaults with the same buyer compound the haircut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Floor and basis outside the band are clamped or rejected, with the engine term applied.
- [ ] Every ignored argument is listed with the sent value and the applied term.
- [ ] A buyer default is permanent and visible across a re-sign and the phase boundary.
- [ ] No receivable posts at the forged floor price.
- [ ] The buyer's standing is a named record on the card.
- [ ] A contract that silently accepts an out-of-band floor is flagged as a finding.

## Core dependencies (out of scope)

- Term bands and contract maths are engine authority; the UI displays the band and the engine term.
- Buyer standing and the default haircut are reputation authority; the UI shows the resulting terms.
- Ignored-argument recording is dispatcher behavior; the UI renders the list.
- Receivable posting is settlement; the UI never recomputes the payable.
- If the engine does not publish the band, the term sheet shows "Band unavailable" rather than inventing one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The band is invisible: `FORWARD_TERM_BANDS` (`calibrated-finance.ts:53-56`) is used only in engine code (`marketing-contracts.ts:581-597`; `market-advice.ts:261, 625-627`); no Astro module reads it.
  - Ignored arguments are returned and dropped: `sign_marketing_contract` merges `ignoredArgs` into the result (`markets.ts:620-640`), but the outcome banner renders only the code and enabling tool (`outcome-banner.tsx:179-236`).
  - The term sheet is a generic form: floor and basis are raw inputs from the schema, with no band ruler, no engine-term readout and no locked payable (`action-dialog.tsx:84-92, 187-198`).
  - `get_contract_terms` already publishes the spot quote, forward offer, fee bands, roll and cancel fees and force-majeure status (`quotes.ts:731-785`), but the Market desk never calls it as a card.
  - Buyer default is a string, not a consequence: `defaultMarkers` and `blacklistedBuyers` are listed (`market-depth.tsx:552-561`) without the haircut, the affected terms or the duration.
  - The buyer card shows standing but not the haircut applied to the next quote or the count of outstanding contracts.
  - There is no Forward contracts board, no re-sign flow and no receivables list; contracts share the generic record list with tickets and positions.
  - The only settlement preview is client math from record fields, labelled "Final settlement comes from the engine" (`market-desk.tsx:211-227, 809-820`); it is not anchored to the engine term or sealed.
  - There is no probe ledger, so a forged floor that was accepted is invisible instead of a finding.
  - The glossary explains Basis and HTA (`glossary.ts:281-323`) but has no entry for "band", "floor", "haircut" or "default".
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
