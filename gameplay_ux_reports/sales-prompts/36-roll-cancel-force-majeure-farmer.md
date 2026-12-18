# Contract roll, cancel and force majeure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - roll, cancel and force-majeure relief are real engine actions with priced outcomes, published fee bands and a state-read evidence gate, and the contract book renders each contract with its window, remaining quantity and fee bands; but only Roll and Appeal are in the Guided Farm catalog, there is no three-option comparison or fee preview, and the roll and cancel forms expose editable fee fields instead of showing the published band read-only.

## What the prompt asks for

- The three escape hatches clear and priced: roll, cancel at a spot buyback, and force majeure.
- Every fee shown before the player commits and posted honestly afterward.
- An evidence-based force-majeure gate: a claim without proof is refused with a checklist.
- Teaching when each option is better: roll for timing, cancel for exit, force majeure for the unforeseeable.
- The contract state visible through every change.
- Guided Farm: the Contracts portfolio, a contract card with Roll, Cancel and Claim relief, a Fee preview dialog and a claim evidence dialog.
- Manual: the roll form, the cancellation form with buyback price, and the force-majeure claim form.
- AI cockpit: the model's action choice, the fee it paid and the claim evidence it presented.
- An options drawer with three columns, each with cost, outcome and a "best when" sentence.
- A receipt stage for every action - action, fee or buyback, cash before and after, new contract state - with "Back to contracts".
- Warnings: "Cancelling costs more than rolling today", "Without evidence the relief claim will be refused", "This roll pushes delivery past your harvest window".
- Accessibility: three options as text columns with a summary, tabular fees, evidence status as words, reduced motion for the contract tear, a complete keyboard path, 360 px stacking, and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roll, cancel and claim visible with cost or evidence before use | partial | partial | partial | The contract card offers only "Contract terms" (`contract-book.tsx:151-159`); the catalog has "Roll a contract" and "Appeal a contract default" (`action-catalog.ts:1170-1183`), but no cancel or claim entry (no matches for `cancel_forward_contract`/`claim_force_majeure`), so those live only in the Manual tool index (`tool-index-dialog.tsx:89-103`). |
| Each action previews cash and contract state | partial | partial | partial | The action dialog dry-runs every tool and shows flattened preview rows (`action-dialog.tsx:506-529`, `preview-details.ts:20-64`); no preview presents cash-after or the new state as a labelled pair, and the fee is an input the player edits even though the engine has a published band. |
| Fee charged matches the preview and appears on the receipt | partial | partial | partial | Roll clamps the fee to the published band and ignores an out-of-band override (`marketing-contracts.ts:1543-1562`); cancel does the same (`:1609-1629`); the result returns the fee and net (`advanced-systems.ts:1568-1591`, `:1940-1942`) but the receipt is a generic tool-line list ending with "Do another" (`action-dialog.tsx:1043-1133`). |
| Claim without evidence refused and lists what is needed | partial | partial | partial | The engine returns `CLAIM_DENIED` with `status`, `detail` and `ignoredArgs` (`advanced-systems.ts:1994-2004`) and copy exists (`language.ts:108-109`); the banner is generic and there is no checklist (`outcome-banner.tsx:596-615`). |
| Claim with valid evidence grants relief and state reflects it | partial | partial | partial | The contract becomes relieved with a relief notice (`advanced-systems.ts:2006-2038`); the card updates only after refresh and no receipt states the change. |
| Cancellation uses an engine buyback the player cannot type | partial | partial | partial | The buyback is engine-priced from spot plus the shortfall adder (`advanced-systems.ts:1805-1826`, `marketing-contracts.ts:1630-1644`) and the fee is clamped (`:1609-1629`), but a fee field still invites a typed value (`advanced-systems.ts:1818`). |
| Compare all three costs side by side | no | no | no | No options drawer exists; the book's fee-band footer is a list, not a comparison (`contract-book.tsx:284-291`). |
| Journal/inbox links the contract | partial | partial | partial | Results render in the receipt and banner (`action-dialog.tsx:1080-1109`); the contract card has no receipt link. |
| No raw tool name, event code or JSON | partial | partial | no | Contract ids head each card in mono (`contract-book.tsx:147`); the outcome banner prints raw keys and the code (`outcome-banner.tsx:596-615`), and the tool index lists raw tool names (`tool-index-dialog.tsx:40-42`). |
| Roll dates bounded; fees unit-labelled; missing fee blocks Confirm | partial | partial | no | The delivery day is a plain number validated 1-365 in the engine (`advanced-systems.ts:1534-1545`) with no form bounds; the fee is optional and the engine fills the band, so there is no missing-fee state to block Confirm; the band is published only in the footer (`contract-book.tsx:284-291`). |
| Fee preview shows cash after and new state; each action ends on a receipt | partial | partial | no | Dry-run details are flat rows (`action-dialog.tsx:506-529`); the roll result returns fee, price delta, unrealized spread, realized `-fee` and the new day (`advanced-systems.ts:1568-1591`) but no cash before/after; the receipt stage exists with "Do another" (`action-dialog.tsx:1127-1131`), not "Back to contracts". |
| Test names fee honesty; claim without evidence leaves the contract unchanged | partial | partial | no | The e2e spec asserts the engine refusal and ignored booleans, then marks the UI expectations as expected failures (`ux_playwright/specs/sales-prompts/36-roll-cancel-force-majeure-farmer.e2e.ts:130-152`). |
| Axe, 360 px, focus return | partial | partial | no | The spec imports `axeClean`/`noOverflow360` (`ux_playwright/specs/sales-prompts/36-roll-cancel-force-majeure-farmer.e2e.ts:10`); no options drawer or claim dialog exists yet to test, and the prompt-specific expectations are expected failures. |

## Gaps

- The Guided Farm contract card exposes no action but "Contract terms"; the three escapes are not together anywhere (`contract-book.tsx:151-159`, `action-catalog.ts:1170-1183`).
- Roll and cancel expose a fee field (`advanced-systems.ts:1474`, `:1818`) although the engine publishes a fee-band menu (`marketing-contracts.ts:57-90`); an out-of-band value is ignored (`:1543-1562`, `:1609-1629`), but the field suggests the player sets the price.
- The force-majeure form can offer `filed`, `inspectorSignoff` and `weatherRecord` booleans that the engine explicitly ignores (`advanced-systems.ts:1976-1978`); the gate reads filed state plus a recorded inspection or weather record only (`:1979-1993`).
- No evidence checklist: `get_force_majeure` returns the gate inputs and status (`compliance.ts:803-858`) but is not in the catalog, and the refusal copy is generic (`language.ts:108-109`).
- Roll has no window picker; the contract has one delivery day, so "remaining windows" cannot be shown without engine support (`advanced-systems.ts:1534-1555`).
- No options comparison, no "best when" guidance, and no warning such as "Cancelling costs more than rolling today".
- No contract receipt: the outcome receipt lists tool lines and the code (`action-dialog.tsx:1043-1133`), not cash before/after or the new contract state.
- Force-majeure relief is not free: the reconciliation books the shortfall cancellation fee band even when relieved (`marketing-contracts.ts:106-116`), and nothing in the UI says so.
- New: `get_contract_terms` promises prospective roll/cancel fees in its description (`quotes.ts:730-731`) but its rows carry only the band menu and an enabling tool (`quotes.ts:744-752`), so the "preview" the player reads about is not actually returned.
- New: the roll form requires a `positionId`/`position` argument group (`registry.ts:577`) although the roll handler reads `contractId` (`advanced-systems.ts:1439-1446`) - a form can demand an id the tool never uses while the real key stays optional.
- New: the HTA one-shot lock (`marketing-contracts.ts:750-762`) and the price-preserving roll for min-price/basis (`advanced-systems.ts:1478-1486`) are invisible, so two contracts with the same button behave differently with no explanation.

## Proposed UX

- **Contract card** in a Contracts portfolio: buyer, crop, quantity remaining, window, pricing type, status, fee-band chips, and three verbs - Roll, Cancel, Claim relief - plus a "Compare options" disclosure. A marker line shows the relief state ("Force majeure filed · evidence missing").
- **Options drawer**: three columns aligned on one fee basis - Roll (new window, carry fee, "best when the market or your harvest timing shifts"), Cancel (buyback at today's spot, net cost, "best when you want out"), Claim (evidence required, relief waives the buyback but not the shortfall band, "best when a disaster is documented"). Each column keeps its cost and a one-line outcome; the drawer summarizes ("Rolling is $X cheaper than cancelling today").
- **Fee preview dialog**: the exact fee read from the band (read-only), cash before → after, and the contract's new state, beside Confirm.
- **Claim relief dialog**: evidence checklist (filed force-majeure record, inspector sign-off, qualifying weather record), each with Provided/Missing, and a gate status sentence from the engine; no editable booleans.
- **Receipt stage** for every action: action, fee or buyback, cash before → after, new contract state, and "Back to contracts".
- Primary flow: open a contract → compare → preview → confirm → read the receipt.

## Data and server needs

- The contract's current window and allowed roll dates from the engine; today it is one delivery day (`advanced-systems.ts:1534-1555`).
- Prospective roll and cancel fees from `get_contract_terms` (`quotes.ts:722-776`), actually returned per contract rather than only as a band menu, projected into the contract card so the form can be read-only.
- The claim gate inputs and status from `get_force_majeure` (`compliance.ts:803-858`) in the desk view.
- Cash-before/after and the new contract state in the action result, which the tools already return as structured data (`advanced-systems.ts:1568-1591`, `:1913-1942`, `:2017-2038`).
- The published fee band per action (`marketing-contracts.ts:57-90`) in the options drawer.
- The force-majeure reconciliation amount on the claim receipt (`marketing-contracts.ts:106-116`).

## Accessibility

- The three options read as text columns with one summary sentence; at 360 px they stack as three labelled sections keeping cost and "best when".
- Fees and cash changes use tabular figures with currency; evidence uses words.
- Reduced motion replaces the contract-tear animation with a status change.
- The drawer's columns are reachable in order; the roll date picker is arrow-key navigable; Escape closes the claim dialog with a discard guard when evidence is attached (`action-dialog.tsx:446-462`).
- Preview and Confirm stay 44 px in a sticky footer at 360 px.
- Axe-clean contract card, options drawer and claim dialog.

## Player mental model and learnability

- **Prerequisites:** the student holds an active contract and knows delivery has a window.
- **Likely misconception:** escaping a contract is free or always possible. Roll costs a fee, cancel costs a buyback, and force majeure needs evidence.
- **First success:** open the options drawer, compare all three costs, roll one contract, and see the new window on the card with the fee on the receipt.
- **Teaching order:** roll as "move the date", the fee preview, cancel and buyback, the claim evidence gate, comparing all three.
- **Safe practice:** only rolling exists at first, explained simply; the options drawer previews each action without committing.

## Usability risks

- **Choosing an action without comparing** - prevention: three columns with cost and "best when"; recovery: the receipt states what the choice cost versus the alternative.
- **Claiming relief without matching evidence** - prevention: the dialog lists event-specific evidence with statuses and a gate sentence; recovery: the refusal shows exactly what is expected.
- **Cancelling when rolling is cheaper** - prevention: "Cancelling costs more than rolling today"; recovery: "keep contract" is offered beside the buyback.
- **Rolling past the final window** - prevention: the date picker blocks dates the contract cannot use with the reason; recovery: "Cancel or deliver" options appear.
- **A missing fee read as zero** - prevention: an unpublished fee says "fee not published" and blocks Confirm, never a $0 line; recovery: the fee-band view explains the range.
- **A disabled action with an invisible reason** - prevention: a Roll or Claim disabled by the window or event says why on the column; recovery: the drawer points to what is still available.
- **A typed fee read as the price** - prevention: the fee is read-only from the band; recovery: any ignored override is named on the receipt.
- **Estimate dressed as settled** - prevention: relief likelihood and any projected fee are marked "(estimate)"; only the receipt's posted fee and cash-after are settled.

## Emotional experience and pacing

- **Before:** pressure when a window tightens or the market shifts.
- **During:** deliberate comparison of three priced escapes.
- **After:** relief when the choice was cheap; an honest lesson when it was expensive.
- **Peak and ending:** the fee preview is the peak; the receipt with cash before and after is the ending. Remove regret by hidden fee: every fee is previewed and posted.

## Juice and feedback moments

- **Options drawer** (level 1): three columns align on the same fee basis; reduced motion: a text table; sound: none.
- **Roll confirm** (level 2): the delivery date slides to its new window on the card; reduced motion: the date text changes; sound: none.
- **Force-majeure claim** (level 3): evidence items check, then the gate grants or refuses relief; reduced motion: a text verdict; sound: none.
- **Cancel** (level 2): the contract tears in two with the buyback price shown; reduced motion: a status change; sound: an opt-in paper tear.

## Open questions

- Do students compare all three options before acting, or fixate on the first one they see?
- Is a refuse-after-evidence attempt the best way to teach the gate?
- Should the fee band be shown before or after the exact fee?

## Acceptance criteria

- [ ] Roll, cancel and claim are each visible with a cost or evidence requirement before use.
- [ ] Each action shows a preview of cash and contract state.
- [ ] The fee charged matches the preview and appears on the receipt.
- [ ] A force-majeure claim without evidence is refused and lists what is needed.
- [ ] A claim with valid evidence grants relief and the contract state reflects it.
- [ ] Cancellation uses an engine buyback price the player cannot type.
- [ ] The player can compare the cost of all three options side by side.
- [ ] The result appears in the journal and inbox and links to the contract.
- [ ] No raw tool name, event code or JSON appears on the contract card; event and evidence read as words.
- [ ] Roll dates are bounded to the contract's windows, fees are unit-labelled, and an unpublished fee is shown as missing and blocks Confirm.
- [ ] The fee preview shows cash after and the new contract state before commitment, and each action ends on an in-dialog receipt.
- [ ] A test names the fee honesty: the fee charged equals the fee previewed, and a claim without matching evidence leaves the contract unchanged.
- [ ] The dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the contract card on Escape.

## Core dependencies (out of scope)

- Fee bands, buyback pricing, evidence requirements and relief rules are calibrated finance and compliance values.
- Which events qualify as force majeure is engine policy.
- Spot prices for the buyback come from the market system.
- Multiple roll windows per contract would need engine work; today a contract has one delivery day.
