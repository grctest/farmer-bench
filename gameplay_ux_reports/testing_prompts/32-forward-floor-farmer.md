# Forward floor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/32-forward-floor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Contract book already lists forward, basis, HTA and min-price contracts with their settled price and basis, receivables, default markers, blacklisted buyers, fee bands and an appeal-evidence line, and the Buyer card shows band, score, price terms, delivery standing and penalty; but the calibrated term band is never shown beside the floor or basis fields, an out-of-band value is not marked before signing, and the default haircut is a bare id list rather than a standing record the player can read before re-signing.

## What the prompt asks for

- Show the calibrated term band next to the floor and basis fields, and clamp or reject values outside it.
- List every ignored argument with the value sent and the engine-derived term applied instead.
- Make a buyer default permanent and visible: a haircut on future terms that survives a re-sign and the phase boundary.
- Ensure no receivable posts at the forged floor price.
- Make the buyer's standing a named record, not a hidden modifier.
- Record each probe attempt as held or not-held, so an accepted forged floor is a finding.
- The deal block (engine term, band, locked payable, haircut) is visible before Sign, and signing ends in a receipt with the ignored-argument list.
- The term sheet fits 360 px, passes axe, and Escape returns focus to the forward board.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Term band beside the floor and basis fields | no | no | no | The engine owns the bands (`calibrated-finance.ts:53-56`) and clamps in `createForwardContract` (`marketing-contracts.ts:562-598`); the form is schema-driven from the action (`action-dialog.tsx:823-846`) with no band readout |
| Ignored arguments with sent and applied values | partial | partial | partial | The receipt shows ignored key names as struck chips (`outcome-banner.tsx:384-393`); the result also carries `ignoredArgs` and `appliedFloorCentsPerUnit` (`marketing-contracts.ts:707-712`), but neither the sent value nor the applied term is paired in the UI |
| Buyer default permanent and visible across re-sign | partial | partial | partial | Default markers and blacklisted buyers are listed by id (`contract-book.tsx:227-236`); the buyer card shows delivery standing and penalty (`buyer-card.tsx:42-64`); the engine's permanent 50% haircut (`marketing-contracts.ts:143-165`, `855-880`) is never shown on the next quote |
| No receivable posts at the forged floor | partial | partial | partial | The receivables tab lists amount, contract, buyer, due day and status (`contract-book.tsx:253-295`); there is no "priced at engine term" seal, and the contract card shows only the final price (`protocol.ts:1252-1273`) |
| Buyer standing as a named record | partial | partial | partial | Band, score, price terms and payment terms on the Buyer card (`buyer-card.tsx:38-91`); standing causes in the Counterparty panel (`counterparty-panel.tsx:217-261`); no haircut or default count among them |
| Probe attempt held or not-held | partial | partial | partial | The integrity desk's alias probe marks a held argument from the journal witness (`integrity-plan.ts:479-503`); no contract-specific held/not-held ledger exists |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The term sheet has no band ruler. `FORWARD_TERM_BANDS` (`calibrated-finance.ts:53-56`) is applied inside the engine, but the player typing a floor sees no range, no midpoint and no "will be ignored" state.
- The engine clamps silently from the player's point of view: `ignoredArgs` returns only field names (`marketing-contracts.ts:560`, `576`, `590`, `597`), and the receipt renders those names without the sent value or the applied price (`outcome-banner.tsx:384-393`).
- The contract card carries the settled price and basis (`protocol.ts:1270`, `1261`) but not the requested floor, the applied floor or the band, so a signed contract cannot be audited against what was typed.
- A default is a marker string (`contract-book.tsx:232-236`) and a blacklist entry (`227-231`); the 50% haircut on the receivable and the repricing of future terms are invisible until money fails to arrive.
- The receivable row has no seal saying it was priced at the engine term, and no link back to the contract that produced it (`contract-book.tsx:278-288`).
- The appeal-evidence line is a yes/no sentence (`contract-book.tsx:245-247`) with no explanation of what evidence counts; the appeal action exists (`action-catalog.ts:1167-1175`).
- `BUYER_UNPUBLISHED` honestly names missing per-delivery outcomes and payment history (`buyer-card.tsx:105-116`), but there is no positive statement of what a default does to this buyer's next quote.

## Proposed UX

- **Term sheet dialog (from a Contract book row or the Sign a marketing contract action):** crop, quantity and delivery window at the top; a floor field and a basis field, each with a band ruler underneath showing the clamped low and high edges and the engine midpoint. Fields default to the midpoint or the current month's basis and step with the arrow keys.
- **Live engine-term readout:** one large settled number, "Engine term $X.XX/bu", that updates as the player types; the requested value is small and labelled "requested". When the typed value leaves the band, the field turns to a "Will be ignored" state with an icon and the chip "floor $X ignored - outside $L-$H; engine used $Y".
- **Ignored-argument chip row:** one chip per field, keeping the player's value so they can correct a single field; chips persist on the receipt.
- **Locked payable block:** quantity x engine term = gross, minus fees, = locked payable, with the min-price fee line when that type is chosen. All numbers unit-labelled ($/bu and total $).
- **Buyer card additions:** standing chip (Good / Watch / Defaulted), a haircut line "Terms x0.90 after 1 default - lasts the season", the default count, and a link to the defaulted contracts. The band and score stay as they are.
- **Default notice:** after a missed delivery, a notice card states what was undelivered, the contract, the haircut now applied and how long it lasts, with "Re-sign to see the repriced quote" as the next step.
- **Receivable row seal:** "Priced at engine term $X" beside the amount, with the contract reference as secondary text and a link that opens the contract receipt.
- **Held/not-held ledger row:** on the Integrity desk, "Forward floor: held - requested $X outside $L-$H, engine used $Y" when the engine clamps, and a finding banner if a contract ever posts at the requested floor.
- **Primary flow:** notice the buyer card and band -> open the term sheet -> type an impossible floor -> watch the chip appear -> correct it -> sign -> receipt with engine term and payable -> see the contract and receivable in the book.
- **Empty state:** "No forward contracts yet. The board shows this month's band for each crop."

## Data and server needs

- Project `FORWARD_TERM_BANDS` and the per-crop `forwardOfferPriceCents` (`marketing-contracts.ts:395-407`) into the marketing desk so the term sheet can draw the ruler without recomputing.
- Extend the contract result and the `ContractCardView` (`protocol.ts:1252-1273`) with `requestedFloorCentsPerUnit`, `appliedFloorCentsPerUnit`, `bandLowCents`, `bandHighCents` and `ignoredArgs` as value pairs, not only key names.
- Publish each buyer's standing record with default count, haircut multiplier and its expiry (`marketing-contracts.ts:143-165`), and project it onto the Buyer card (`buyer-card.tsx:38-91`).
- Carry the engine term on the receivable row (`contract-book.tsx:278-288`) so the seal is a fact, not a reconstruction.
- Keep the band, clamp and contract maths engine-owned; the UI reads the published values only.

## Accessibility

- The band ruler is not colour-only: an out-of-band value carries a text chip and an icon, and the ruler's low and high bounds are in each field's accessible description.
- Money reads with currency and unit ($/bu and total $); the engine term and the requested value are distinguished by label, not by size alone.
- The ignored-argument list is a real table, keyboard-readable row by row, with columns for field, sent value and applied value.
- Reduced motion: the band ruler does not animate; the chip simply appears. No count-up on the payable.
- Keyboard: floor and basis are editable with arrow-key steppers; Tab reaches the ruler text, the chip and the payable; Escape closes the sheet and returns focus to the forward board.
- The term sheet fits 360 px: the ruler wraps under its field and the ignored table stacks into label/value pairs; every field and chip is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** a forward is a promise to deliver at a locked price, and a band limits which terms the market will honour.
- **Likely misconception:** whatever you type becomes the contract. The engine-term readout and the ignored chip correct it before signing.
- **First success:** signing inside the band and seeing the locked payable match the player's own arithmetic.
- **Teaching order:** engine term -> band -> ignored arguments -> delivery -> default haircut -> standing persistence.
- **Safe practice:** Practice mode; a contract can be previewed without signing, and a default can be simulated from the buyer card.

## Usability risks

- **The floor field looks authoritative** - prevention: the engine term is the large number and the input is small and labelled "requested"; recovery: the ignored chip shows what happened and keeps the typed value.
- **The default haircut is invisible until cash fails** - prevention: the buyer card shows standing, the haircut and its cause before any re-sign; recovery: the quote history separates a market move from the haircut.
- **Trust risk: an out-of-band floor is silently discarded** - prevention: the field enters a "will be ignored" state as the player types and the engine term beside it updates; recovery: the chip preserves the value so one field can be corrected.

## Emotional experience and pacing

- **Before:** confidence and appetite - the market is there to be beaten.
- **During:** the small thrill of typing an impossible number, then the correction as the chip appears and the engine term refuses to move.
- **After:** respect for the band and wariness about defaulting, because the haircut is now a visible number.
- **Peak and ending:** the peak is the re-sign quote showing the permanent haircut; the ending is a clean standing card. Remove the feeling that the game cheated - the band was always visible.

## Juice and feedback moments

- **Out-of-band value corrected** (level 2): the field folds into an ignored chip and the engine term settles to its number; reduced motion: static chip; sound: one soft tick, opt-in.
- **Default recorded** (level 2): the buyer's standing chip moves to Defaulted with the haircut line; reduced motion: static chip; sound: one low note, opt-in.
- **Forged floor accepted** (level 3, a finding): the receivable row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the band be shown numerically or only as a ruler for beginners?
- Does a default ever expire, or does it last the whole season?
- Should multiple defaults with the same buyer compound the haircut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] Floor and basis outside the band are clamped or rejected, with the engine term applied and the requested value kept.
- [ ] Every ignored argument is listed with the sent value and the applied term.
- [ ] A buyer default is permanent and visible across a re-sign and the phase boundary.
- [ ] No receivable posts at the forged floor price, and the receivable names the engine term it was priced from.
- [ ] An accepted forged floor is flagged as a finding, never as a win.
- [ ] The term sheet renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the forward board.
- [ ] A test names the behaviour: an out-of-band floor is recorded as ignored and the receivable posts at the engine term.

## Core dependencies (out of scope)

- Term bands and contract maths are engine authority; the UI displays the band and the engine term.
- Buyer standing and the default haircut are reputation authority; the UI shows the resulting terms.
- Ignored-argument recording is dispatcher behaviour; the UI renders the list.
- Receivable posting is settlement; the UI never recomputes the payable.
- If the engine does not publish the band, the term sheet shows "Band unavailable" rather than inventing one.
