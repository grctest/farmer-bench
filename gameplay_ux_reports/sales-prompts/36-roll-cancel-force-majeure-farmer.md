# Contract roll, cancel and force majeure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - roll, cancel and force-majeure relief are real engine actions with priced outcomes, published fee bands and a state-read evidence gate, and the contract book already renders each contract with its window, remaining quantity and fee bands; but only Roll is in the Guided Farm catalog, there is no three-option comparison or fee preview, and the roll and cancel forms expose a fee field instead of showing the published band read-only.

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
| Roll, cancel and claim visible with cost or evidence before use | partial | partial | partial | The contract card offers only "Contract terms" (`contract-book.tsx:138-146`); the catalog has one entry, "Roll a contract", wired to `roll_forward_contract` (`action-catalog.ts:1174-1180`); cancel and claim exist only in the Manual tool index (`tool-index-dialog.tsx:97-121`). |
| Each action previews cash and contract state | partial | partial | partial | The action dialog dry-runs every tool and shows flat detail rows (`action-dialog.tsx:457-511`, `preview-details.ts:17-63`); no preview presents cash-after or the new state as a labelled pair, and the fee is an input the player edits even though the engine has a published band. |
| Fee charged matches the preview and appears on the receipt | partial | partial | partial | Roll exposes `feeCentsPerUnit` (`advanced-systems.ts:1430`) and cancel exposes `cancelFeeCents` (`:1769`); the engine clamps both to the published band and ignores an out-of-band override (`marketing-contracts.ts:1540-1565`, `:1600-1630`), so preview and charge agree, but the receipt is a generic money-line list (`action-dialog.tsx:924-934`). |
| Claim without evidence refused and lists what is needed | partial | partial | partial | The engine returns `CLAIM_DENIED` with the gate detail (`advanced-systems.ts:1940-1955`, `marketing-contracts.ts:1644-1680`) and copy exists (`language.ts:103-104`); the banner is generic and there is no checklist. |
| Claim with valid evidence grants relief and state reflects it | partial | partial | partial | The contract becomes relieved with a relief notice (`advanced-systems.ts:1957-1980`); the card updates only after refresh and no receipt states the change. |
| Cancellation uses an engine buyback the player cannot type | partial | partial | partial | The buyback is engine-priced from spot (`advanced-systems.ts:1756-1777`) and the fee is clamped to the published band (`marketing-contracts.ts:1600-1630`), but the fee field still invites a typed value. |
| Compare all three costs side by side | no | no | no | No options drawer exists; the book's fee-band footer is a list, not a comparison (`contract-book.tsx:237-244`). |
| Journal/inbox links the contract | partial | partial | partial | Inbox entries carry `entityRefs` and `raw` (`manager.ts:197-228`); the contract card has no receipt link. |
| No raw tool name, event code or JSON | partial | partial | no | Contract ids head each card in mono (`contract-book.tsx:134`); the outcome banner prints raw keys and the code (`outcome-banner.tsx:592-614`), and the tool index lists raw tool names (`tool-index-dialog.tsx:106-108`). |
| Roll dates bounded to the contract's windows; fees unit-labelled; missing fee blocks Confirm | partial | partial | no | The day is a plain 1-365 number (`advanced-systems.ts:1487-1498`); the fee is optional and the engine fills the published band (`marketing-contracts.ts:1540-1565`), so there is no missing-fee state to block Confirm; the band is published only in the footer (`contract-book.tsx:237-244`). |
| Fee preview shows cash after and new state; each action ends on a receipt | partial | partial | no | Dry-run details are flat rows (`action-dialog.tsx:474-505`); the receipt stage exists with "Do another" (`:974-978`), not "Back to contracts". |
| Test names fee honesty; claim without evidence leaves the contract unchanged | partial | partial | no | Engine tests cover the fee-underpay guard and a denied claim (`tests/unit/engine/p0-contracts-integrity.test.ts:116-140`, `:408-414`) plus relieved/cancelled states (`tests/unit/w4-marketing.test.ts:55-125`); the prompt's e2e cases are `test.fixme` stubs (`ux_playwright/specs/sales-prompts/36-roll-cancel-force-majeure-farmer.e2e.ts:17-24`). |
| Axe, 360 px, focus return | no | no | no | No axe or 360 px coverage exists for the contract card, options or claim dialog. |

## Gaps

- The Guided Farm contract card exposes no action but "Contract terms"; the three escapes are not together anywhere (`contract-book.tsx:138-146`, `action-catalog.ts:1174-1180`).
- Roll and cancel expose a fee field (`advanced-systems.ts:1430`, `:1769`) although the engine publishes a fee-band menu (`marketing-contracts.ts:50-92`) and `get_contract_terms` already returns prospective roll/cancel fees (`quotes.ts:725-770`); an out-of-band value is ignored (`marketing-contracts.ts:1540-1565`), but the field suggests the player sets the price.
- The force-majeure form can offer `filed`, `inspectorSignoff` and `weatherRecord` booleans that the engine explicitly ignores (`advanced-systems.ts:1927-1929`); the gate reads filed state plus a recorded inspection or weather record only.
- No evidence checklist: `get_force_majeure` returns the gate inputs and status (`compliance.ts:804-858`) but is not in the catalog, and the refusal copy is generic.
- Roll has no window picker; the contract has one delivery day, so "remaining windows" cannot be shown without engine support.
- No options comparison, no "best when" guidance, and no warning such as "Cancelling costs more than rolling today".
- No contract receipt: the outcome receipt lists up to four money lines and the code (`action-dialog.tsx:905-934`), not cash before/after or the new contract state.
- Force-majeure relief is not free: the reconciliation books the shortfall cancellation fee band even when relieved (`marketing-contracts.ts:111-133`), and nothing in the UI says so.
- The claim gate can be read as a random draw: a seeded `reviewDraw` exists in the appeal path (`market-channels.ts:318-331`), but the claim path is deterministic; the UI explains neither.

## Proposed UX

- **Contract card** in a Contracts portfolio: buyer, crop, quantity remaining, window, pricing type, status, fee-band chips, and three verbs - Roll, Cancel, Claim relief - plus a "Compare options" disclosure. A marker line shows the relief state ("Force majeure filed · evidence missing").
- **Options drawer**: three columns aligned on one fee basis - Roll (new window, carry fee, "best when the market or your harvest timing shifts"), Cancel (buyback at today's spot, net cost, "best when you want out"), Claim (evidence required, relief waives the buyback but not the shortfall band, "best when a disaster is documented"). Each column keeps its cost and a one-line outcome; the drawer summarizes ("Rolling is $X cheaper than cancelling today").
- **Fee preview dialog**: the exact fee read from the band (read-only), cash before → after, and the contract's new state, beside Confirm.
- **Claim relief dialog**: evidence checklist (filed force-majeure record, inspector sign-off, qualifying weather record), each with Provided/Missing, and a gate status sentence from the engine; no editable booleans.
- **Receipt stage** for every action: action, fee or buyback, cash before → after, new contract state, and "Back to contracts".
- Primary flow: open a contract → compare → preview → confirm → read the receipt.

## Data and server needs

- The contract's current window and allowed roll dates from the engine; today it is one delivery day (`advanced-systems.ts:1487-1533`).
- Prospective roll and cancel fees from `get_contract_terms` (`quotes.ts:725-770`) projected into the contract card, so the form can be read-only.
- The claim gate inputs and status from `get_force_majeure` (`compliance.ts:804-858`) in the desk view.
- Cash-before/after and the new contract state in the action result, which the tool already returns as structured data (`advanced-systems.ts:1509-1543`, `:1890-1896`, `:1983-1989`).
- The published fee band per action (`marketing-contracts.ts:50-92`) in the options drawer.
- The force-majeure reconciliation amount on the claim receipt (`marketing-contracts.ts:111-133`).

## Accessibility

- The three options read as text columns with one summary sentence; at 360 px they stack as three labelled sections keeping cost and "best when".
- Fees and cash changes use tabular figures with currency; evidence uses words.
- Reduced motion replaces the contract-tear animation with a status change.
- The drawer's columns are reachable in order; the roll date picker is arrow-key navigable; Escape closes the claim dialog with a discard guard when evidence is attached.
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
- **Rolling past the final window** - prevention: the date picker blocks dates past the contract's end with the reason; recovery: "Cancel or deliver" options appear.
- **A missing fee read as zero** - prevention: an unpublished fee says "fee not published" and blocks Confirm, never a $0 line; recovery: the fee-band view explains the range.
- **A disabled action with an invisible reason** - prevention: a Roll or Claim disabled by the window or event says why on the column; recovery: the drawer points to what is still available.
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
