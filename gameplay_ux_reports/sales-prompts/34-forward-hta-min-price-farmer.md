# Forward, HTA and minimum-price contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/34-forward-hta-min-price-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Contract book now shows signed forward/HTA/basis/min-price rows with variant, delivered and remaining quantity, shortfall, receivable, settlement and moisture cap, plus a signed-book variant comparison and the published fee-band menu; but there is no forward offer board, no four-variant compare with rise/fall outcomes, no pre-signing fee or shortfall confirmation, and the variant cannot be chosen from the generated form at all, so the player signs the default forward.

## What the prompt asks for

- The four contract variants understandable side by side: locked, HTA (basis/spot), basis spread and minimum price (floor).
- Fees shown before signing and again on the settlement receipt.
- A fair, visible moisture gate: a wet delivery is repriced or rejected at the gate with a fix path.
- A real shortfall: undelivered bushels create a buyback payable the player must plan for.
- The trade-off taught with numbers: certainty versus upside versus the cost of protection.
- Guided Farm: Market > Forward offers, a Contract compare card, the Contracts portfolio, the settlement preview and receipt.
- Manual: the signing form with a variant picker, the contract ledger and the delivery gate panel.
- AI cockpit: the model's variant choice, fee lines, delivery outcomes and shortfall postings.
- Specific controls: pickers for the lot and window, quantity bounded to available grain with a unit chip, variants as labelled cards (not a typed code), and a bounded compare slider with a unit and a starting value.
- An offer board with four variant cards and a one-line formula each; a compare drawer showing payout per variant and fee; a contract card; a delivery gate panel; a settlement receipt; an empty state.
- An in-dialog receipt for signing and settling ("Sign another", "Deliver another lot"), with the contract stamp landing on the receipt.
- Accessibility: variant cards as a keyboard radio group, an arrow-key compare slider, Escape with a discard guard, 360 px single-column cards and a per-variant compare list, and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four variants visible with a formula before signing | partial | partial | partial | The signed book groups variants with count, remaining and price range, and says no live quote per variant is published (`contract-book.tsx:40-120`); there is no variant picker - `type` is not named in the `sign_marketing_contract` description, so the generated schema drops it (`registry.ts:392-413`), and `entity-options.ts` defines no option list for it (`entity-options.ts:175-211`). |
| Fees disclosed at signing and on the receipt | partial | partial | partial | The fee-band menu is published in the book footer and the market desk (`contract-book.tsx:284-291`, `market-depth.tsx:692-706`, `marketing-contracts.ts:57-90`); the signing confirm repeats no fee and the settlement receipt shows no fee lines (`market-depth.tsx:856-924`). |
| Compare rise/fall outcomes | no | no | no | No compare drawer or slider exists; the only forward help is the signed variant range (`contract-book.tsx:40-120`) and store-or-sell carry (`market-teach.ts:248-313`). |
| Moisture gate reprices or rejects with a fix | partial | partial | partial | The card shows `maxMoisturePct` (`contract-book.tsx:209-216`) and the engine skips wet lots lot by lot (`marketing-contracts:1204-1225`) and applies shrink/drying at settlement (`:1234-1274`); the contract card offers no drying cost or fix action. |
| Shortfall posts a real buyback, visible | partial | partial | partial | The card shows shortfall quantity in red (`contract-book.tsx:189-196`); the engine prices the buyback at spot plus a standing-scaled adder and posts or accrues it (`marketing-contracts.ts:1335-1366`); no payable estimate appears before settlement and the receipt does not itemize it. |
| Final settled price matches the variant formula | partial | partial | partial | `settlementCents` appears on the card (`contract-book.tsx:203-208`), and `get_contract_settlement` returns pricing variant, price, shrink, drying, shortfall, receivable and status (`quotes.ts:778-812`); the card shows no formula or attribution line. |
| Player cannot set a contract price | partial | partial | partial | A caller price is rejected with "prices are engine-set" (`markets.ts:504-522`), a min-price floor is clamped to a band around the offer (`marketing-contracts.ts:580-591`) and a basis is clamped to the engine cap (`:592-598`) with `ignoredArgs` reported (`markets.ts:636-657`); no copy explains the clamps in the form. |
| Journal/inbox links to the contract and receipt | partial | partial | partial | Results render in the receipt and banner (`action-dialog.tsx:1080-1109`); no contract receipt is linked from the book. |
| No raw tool name, variant code or JSON on the offer card | partial | partial | no | Variant badges print the stored code (`contract-book.tsx:95`, `:148`), contract headings are raw ids (`:147`) and crop ids (`:163`), and the outcome banner prints raw keys and codes (`outcome-banner.tsx:596-615`). |
| Quantity bounded, unit-labelled, defaulted; unpublished fee blocks signing | partial | partial | no | Quantity comes from the tool schema; there is no compare slider to bound; fees are a fixed menu, and the min-price premium is computed only at invoke (`marketing-contracts.ts:623-630`). |
| Signing confirm shows fee, formula, shortfall and rise/fall | no | no | no | The generic confirm shows only a field summary and the dry-run details (`action-dialog.tsx:506-529`). |
| In-dialog receipt for sign and settle; test names formula | partial | partial | no | The generic receipt exists and ends with "Do another" (`action-dialog.tsx:1043-1133`); the e2e spec asserts engine behaviour and marks the UI expectations as expected failures (`ux_playwright/specs/sales-prompts/34-forward-hta-min-price-farmer.e2e.ts`). |
| Axe, 360 px, variant radio group | no | no | no | There is no variant selector to be a radio group; no axe or 360 px coverage exists for the book or dialog. |

## Gaps

- No forward offer board exists, and no forward offers are projected at all: the marketing slice carries plan status, advice signal and forecasts only (`protocol.ts:1333-1338`, `observation.ts:612-630`). The sign tool prices from spot, so "offers" are a core market concept, not just a missing panel.
- There is no variant picker: `type` is not named in the tool description, so the generated form cannot offer it (`registry.ts:392-413`); the player signs the default forward and never sees HTA/basis/min-price in the form.
- No compare drawer or slider, so the certainty/upside/protection trade-off is not visible before signing.
- Fees are elsewhere on the desk and never repeated in the signing confirm; the minimum-price premium is charged at signing (`marketing-contracts.ts:623-630`) without a pre-signing number.
- The HTA lock action (`price_hta`) is not in the action catalog (no match in `action-catalog.ts`); it is reachable only through the Manual tool index, and the one-shot lock rule (`marketing-contracts.ts:750-762`) is not explained in the UI.
- The moisture gate has no fix path on the contract card: the engine silently `continue`s wet lots (`marketing-contracts.ts:1204-1225`), so the delivered quantity simply falls short, and no drying cost or repriced option is shown beside the contract.
- The shortfall is a quantity with no buyback amount until settlement; the adder and payable posting exist in the engine (`marketing-contracts.ts:1335-1366`).
- The settlement receipt for contracts is a single net figure; fee, shrink, drying and shortfall lines are not itemized even though `get_contract_settlement` returns them (`quotes.ts:794-810`).
- The Contract book is embedded in the Market card only; there is no Contracts portfolio screen or route (`market-desk.tsx:1309`).
- Basis contracts accept a bounded caller basis (`marketing-contracts.ts:592-598`) while the UI offers no explanation of when basis is the player's choice versus the market's.
- New: `get_contract_terms` promises "prospective roll/cancel fees" in its description (`quotes.ts:730-731`) but returns only the band menu and an enabling tool (`quotes.ts:744-752`), so the promise is not backed by data.
- New: the book's variant comparison uses the stored variant code as its badge (`contract-book.tsx:95`) and the per-contract heading is the raw contract id (`:147`), so the "human variant name" the prompt wants never appears.

## Proposed UX

- **Forward offers card** (Market desk): a buyer and crop header, then four variant cards - Locked, HTA, Basis, Minimum price - each with a one-line formula in words, the fee, and a "best when" sentence. The cards are a radio group, arrow-key selectable.
- **Compare drawer**: a market-move slider from -20% to +20% with a stated starting value, showing each variant's payout and fee as a small table that updates together; a text summary sentence mirrors the table.
- **Signing confirm**: variant, formula, quantity, delivery window, fee, shortfall penalty and the rise/fall outcome beside the Sign button, before a contract exists.
- **Contract card**: variant badge with a human name, crop and buyer, quantity delivered/remaining, delivery window, pricing type, fee paid, a shortfall chip with the payable estimate, and one "Contract terms" disclosure.
- **Delivery gate panel** when a lot is chosen: the moisture reading against the threshold, "Dry first - costs X and takes N days", "Deliver at the repriced rate - Y/bu", or "Cancel".
- **Settlement receipt** stage: price basis, variant, fee, shortfall line if any, net, and "Sign another" or "Deliver another lot".
- Primary flow: browse variants → compare → sign → deliver or dry → settle → read the receipt.

## Data and server needs

- Forward offers per buyer and crop as typed rows (variant, formula inputs, fee, window), which do not exist in the projection today (`protocol.ts:1333-1338`).
- A live per-variant quote or an explicit "not published" state; the book already names the missing comparison (`contract-book.tsx:114-117`).
- Contract settlement line items (price basis, shrink, drying, shortfall, fee, net) from `get_contract_settlement` (`quotes.ts:778-812`) surfaced in the receipt.
- The min-price premium and service fee computed before signing, from the published fee-band menu (`marketing-contracts.ts:57-90`, `:623-630`).
- Moisture-gate thresholds and the drying cost/time from the grain-handling profile and storage drying action (`marketing-contracts.ts:1204-1274`).
- The HTA lock state and one-shot rule on the contract card (`marketing-contracts.ts:750-762`).
- A prospective roll/cancel fee actually returned by `get_contract_terms`, as its description already promises (`quotes.ts:730-752`).

## Accessibility

- Variant cards are a radio group: arrows move, Space selects, and each card's formula is its accessible description.
- The compare slider is an arrow-key operable number input with a unit and a visible value; the compare table has a text summary matching its values.
- Prices and fees use tabular figures with units; moisture is a number beside its threshold.
- Reduced motion disables the contract-stamp animation and keeps the badge change.
- Escape closes the signing dialog with a discard guard when fields are dirty (`action-dialog.tsx:446-462`).
- At 360 px the four cards stack in one column and the compare table becomes a per-variant list (rise, fall, fee); Sign and the fee chip stay 44 px in a sticky footer.
- Axe-clean offer board and signing dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold later and that prices move both ways.
- **Likely misconception:** a forward always pays more. Each variant trades certainty, upside and protection cost differently, which the compare drawer must show.
- **First success:** compare locked versus HTA on a small quantity, sign one, deliver conforming grain and read the settled price against the variant formula.
- **Teaching order:** locked, HTA, the compare drawer, fees, the moisture gate, the shortfall buyback, and minimum-price protection.
- **Safe practice:** only locked and HTA at first with a guided compare; the compare slider is hypothetical and signs nothing.

## Usability risks

- **Signing without seeing the fee** - prevention: the fee on the offer card and repeated in the confirm; recovery: the settlement receipt lists it again.
- **Delivering wet grain and expecting the contract price** - prevention: the moisture reading against the gate before delivery; recovery: "Dry first" with cost, or "Deliver at the repriced rate".
- **Discovering a shortfall after the window closes** - prevention: remaining quantity and a shortfall warning on the card with the payable estimate; recovery: the buyback posts with an option to source grain.
- **Reading compare outcomes as promises** - prevention: the drawer is labelled hypothetical with a slider; recovery: the receipt shows the realized outcome.
- **A missing fee read as zero** - prevention: an unpublished fee says "fee not published" and blocks Sign; recovery: the offer names which variant's fee is pending.
- **A disabled variant with an invisible reason** - prevention: an unavailable variant stays visible, greyed, with the reason ("requires a delivery window"); recovery: the compare suggests a valid variant.
- **Silently signing the default forward** - prevention: the variant group is visible and defaults to the last used or Locked with its formula; recovery: the receipt names the variant that was signed.
- **Estimate dressed as settled** - prevention: gate repricing and shortfall buyback are marked "(estimate)" until the receipt posts them.

## Emotional experience and pacing

- **Before:** strategic ambition - "play the price game".
- **During:** a satisfying tension between certainty and upside while comparing.
- **After:** clarity when settlement matches the formula; a fair lesson when the market punishes the choice.
- **Peak and ending:** signing is the peak; the settlement receipt with the realized outcome is the ending. Remove regret without understanding: every line is attributed.

## Juice and feedback moments

- **Compare slider** (level 1): all four payouts shift together as the slider moves; reduced motion: a table of values; sound: none.
- **Contract stamp** (level 2): the variant badge stamps onto the contract card at signing; reduced motion: a badge swap; sound: an opt-in stamp.
- **Delivery gate** (level 1): the moisture reading lands against the threshold with the options beside it; reduced motion: same; sound: none.
- **Settlement receipt** (level 3): price basis, fee and shortfall lines reveal down to net; reduced motion: the full receipt; sound: none.

## Open questions

- Are four variants teachable at once, or should minimum price unlock after two settlement cycles?
- Does the shortfall buyback read as fair when it is first encountered?
- Is a floor's cost clearer as a fee or as capped upside in the compare?

## Acceptance criteria

- [ ] All four variants are visible with a plain-language formula before signing.
- [ ] Fees for the chosen variant are disclosed at signing and on the receipt.
- [ ] The compare view shows outcomes if the market rises and if it falls.
- [ ] A moisture-failing delivery is repriced or rejected at the gate, with a fix option.
- [ ] A shortfall posts a real buyback payable and is visible on the contract and receipt.
- [ ] The final settled price matches the signed variant's formula.
- [ ] The player cannot set a contract price.
- [ ] The result appears in the journal and inbox and links to the contract and receipt.
- [ ] No raw tool name, variant code or JSON appears on the offer card; variants read as words with their formula.
- [ ] Quantity and slider values are bounded, unit-labelled and defaulted; an unpublished fee is shown as missing and blocks signing.
- [ ] The signing confirm shows fee, formula, shortfall penalty and rise/fall outcomes before the contract exists.
- [ ] Sign and settle each end on an in-dialog receipt, and a test names the formula: the settled price equals the signed variant's formula at the realized market values.
- [ ] The signing dialog is axe-clean, has no horizontal overflow at 360 px, and variant selection works as a keyboard radio group.

## Core dependencies (out of scope)

- Premium basis points, minimum-price fees, shortfall penalties and moisture gates are calibrated finance values.
- Futures/spot price paths and basis formation come from the market system.
- Which variants a buyer offers is catalog truth.
- Forward offers as market entities (buyer, crop, window, quoted variant prices) need engine and catalog work before an offer board can be honest.
