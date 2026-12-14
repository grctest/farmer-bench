# Contract roll, cancel and force majeure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - roll, cancel and force-majeure claim are all real engine tools with published fees and evidence gates, but the dashboard exposes them as separate generic forms: there is no options drawer, no fee preview, no buyback price before committing and no evidence checklist.

## What the prompt asks for

- Roll, cancel at a spot buyback and force majeure presented as three priced escape hatches.
- Every fee shown before commitment and posted honestly on the receipt afterward.
- A force-majeure gate that is evidence-based: a claim without proof is refused with a checklist.
- Teaching when each option is better: roll for timing, cancel for exit, force majeure for the unforeseeable.
- The contract state kept visible through every change.
- An options drawer with three columns (Roll, Cancel, Claim), each with cost, outcome and a "best when" sentence.
- A fee preview: exact fee, cash after and the contract's new state.
- A force-majeure dialog: event selector, evidence checklist (weather record, field photo, loss report) and gate status.
- A receipt: action, fee, cash before/after and contract state.
- Warnings when cancelling costs more than rolling, when evidence is missing, and when a roll pushes delivery past harvest.
- An AI cockpit view of the model's action choice, fee paid and evidence presented.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Three options side by side | no | no | no | No options drawer; each tool is its own entry |
| Roll action | partial | partial | no | `contract-options` quick action (`action-catalog.ts:776-781`) opens `roll_forward_contract` (`advanced-systems.ts:1310-1315`) as a schema form |
| Cancel action with buyback | no | partial | no | `cancel_forward_contract` exists (`advanced-systems.ts:1656-1664`) but is only a specialist entry with a generic form (`action-catalog.ts:1250-1264`) |
| Claim relief action | no | partial | no | `claim_force_majeure` (`advanced-systems.ts:1827-1832`) and `file_force_majeure` (`compliance.ts:863-869`) are specialist entries only |
| Claim status and evidence | no | partial | no | `get_force_majeure` returns `granted`, `status`, `detail`, `filed`, `zeroTicks`, `windowTicks`, `inspectorSignoff`, `weatherRecord` (`compliance.ts:804-861`); no panel renders it |
| Fee band visible | partial | partial | no | `contracts.feeBands` rows (`market-depth.tsx:562-569`) from `contractFeeBandMenu` (`marketing-contracts.ts:57-90`) |
| Exact fee preview before commit | no | no | no | `get_contract_terms` computes prospective roll/cancel fees per contract (`quotes.ts:722-776`) but is a raw tool result |
| Contract state after the action | no | partial | no | Settlement desk selected-contract facts (`settlement-desk.tsx:486-517`) refresh only after the fact |
| Receipt with fee and cash before/after | no | partial | no | Inbox text and `details` (`protocol.ts:1179-1189`); roll result reports the captured spread as unrealized (`advanced-systems.ts:1315`) |
| Warning: cancel costs more than roll | no | no | no | No comparison is computed in the UI |
| AI action choice and evidence | no | no | partial | `AIScreen.tsx` logs and the decision trace show the tool call and error code (`decision-trace-panel.tsx:107-158`) |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- No options drawer exists. The three actions are separate tool entries with no shared comparison, so the player never sees the costs together.
- The exact roll fee and cancel buyback are engine-computed (`get_contract_terms`, `quotes.ts:744-753`; `contractCancelOutcome`, `advanced-systems.ts:1696-1710`) but no preview dialog shows fee, cash after and the new contract state before commit.
- The fee band is an unlabeled list of `kind - $/bu` rows with no "this is your fee" tie to the chosen action.
- Force majeure is split across three tools (`get_force_majeure`, `file_force_majeure`, `claim_force_majeure`) with no single dialog, no event selector and no checklist. Evidence is validated from state, not from typed booleans (`advanced-systems.ts:1841-1868`).
- The roll's price outcome is opaque: the contract is re-priced at the delivery-day quote and the captured spread is reported as unrealized (`advanced-systems.ts:1315`), but the form does not show either number.
- The cancel buyback price is engine-set and the player cannot type it, which is correct, but the UI does not say so.
- No warning compares cancel versus roll, and no calendar blocks a roll past the final window.
- No receipt panel; the outcome lands in the inbox.
- The AI cockpit does not summarize the action choice, fee or evidence.

## Proposed UX

- **Options drawer (contract card > Options).** Three columns on one fee basis: `Roll - move the delivery window`, `Cancel - exit at the buyback`, `Claim relief - force majeure`. Each shows cost or evidence requirement, the resulting state and a `Best when` sentence (`Roll when you still have grain and the market moved; cancel when you want out; claim when the loss was not yours`).
- **Fee preview dialog.** `Roll fee $320 - cash $18,200 -> $17,880 - delivery day 210 -> 230 - contract price $5.02 -> $5.09 (unrealized)`. A footer repeats `The price and fee are set by the engine`.
- **Force-majeure dialog.** Event selector, evidence checklist with met/unmet chips (`Weather record`, `Field photo`, `Loss report`), the gate status line and `File record` then `Claim relief` as separate steps.
- **Contract card.** Buyer, crop, quantity, delivery window, pricing type and status, with `Roll`, `Cancel` and `Claim` buttons and a `best option today` badge derived from the three costs.
- **Receipt.** `Rolled day 210 -> 230. Fee $320. Cash $18,200 -> $17,880. Captured spread +$0.07/bu unrealized.` or the cancel equivalent with buyback legs.
- **Warnings.** `Cancelling costs $410 more than rolling today`, `Without evidence the relief claim will be refused`, `This roll pushes delivery past your harvest window`.
- **Primary flow:** contract card -> Options -> compare three columns -> preview -> confirm -> receipt -> updated card.

## Data and server needs

- Add a contract-options projection per contract: roll fee, new window, repriced contract price, captured spread, cancel buyback price and net, claim status (`filed`, `zeroTicks`, `windowTicks`, `inspectorSignoff`, `weatherRecord`, `granted`), and `enablingTool` for each.
- Surface the published fee band beside the exact fee (`marketing-contracts.ts:57-90`).
- Expose the claim evidence requirements as structured checklist items with met/unmet state, from the same `forceMajeureClaimStatus` source the engine uses (`quotes.ts:754-763`, `compliance.ts:817-845`).
- Return structured receipts into `InboxEntryView.details` with `feeCents`, `cashBeforeCents`, `cashAfterCents`, `contractStateBefore/After`.
- Add a roll calendar limit from the contract's final window.
- Redaction: keep fee calibration internals hidden; publish the applied fee and buyback.

## Accessibility

- Three options are text columns with a summary sentence, not colour-coded cards alone.
- Fees and cash changes are tabular with a currency unit; before/after values carry a sign.
- Evidence status uses words (`met`, `missing`), not icons alone.
- Keyboard path: Contracts > card > Options > action > preview > confirm; the drawer traps focus and returns it to the card.
- Reduced motion disables the contract-tear and date-slide animations; the state change is text.
- Mode labels stay visible: `Guided Farm` on the drawer, `Manual` + `Human` on the forms, `AI` on the cockpit trace.

## Player mental model and learnability

- **Prerequisites:** the student holds an active contract and knows delivery has a window.
- **Likely misconception:** escaping a contract is free or always possible. A roll costs a fee and moves the price, a cancel costs a buyback, and force majeure needs evidence.
- **First success:** open the options drawer, compare all three costs, roll one contract and see the new window and fee on the receipt.
- **Teaching order:** roll as "move the date" -> fee preview -> cancel and buyback -> the claim evidence gate -> comparing all three.
- **Safe practice:** only rolling exists at first, explained simply; the options drawer previews each action without committing, and a sandbox contract can be rolled freely.

## Usability risks

- **Choosing an action without comparing** - prevention: the drawer shows three columns with cost and a `best when` sentence; recovery: the receipt states what the choice cost versus the alternative.
- **Claiming relief without matching evidence** - prevention: the dialog lists event-specific evidence and a gate status; recovery: a refusal names what is expected and links to the filing step.
- **Cancelling when rolling is cheaper** - prevention: the `Cancelling costs more than rolling today` warning; recovery: `Keep contract` sits beside the buyback.
- **Rolling past the final window** - prevention: the calendar blocks dates past the contract's end; recovery: `Cancel or deliver` options are shown.
- **Trust risk: a fee appearing only after the fact** - prevention: the exact fee is in the preview and matches the receipt; recovery: the receipt itemizes every leg and the band explains the range.

## Emotional experience and pacing

- **Before:** pressure when a window tightens or the market shifts.
- **During:** deliberate comparison of three priced escapes.
- **After:** relief when the choice was cheap; an honest lesson when it was expensive.
- **Peak and ending:** the fee preview is the peak; the receipt with cash before and after is the ending. Remove regret by hidden fee: every fee is previewed and every leg is posted.

## Juice and feedback moments

- **Options drawer** (level 1): the three columns align on the same fee basis as the contract is chosen; reduced motion: a text table; sound: none.
- **Roll confirm** (level 2): the delivery date slides to its new window on the contract card; reduced motion: date text change; sound: none.
- **Force-majeure claim** (level 2; level 3 on the first granted claim): evidence items check, then the gate grants or refuses relief; reduced motion: text verdict; sound: none.
- **Cancel** (level 2): the contract card tears with the buyback price shown; reduced motion: status change; sound: a paper tear, opt-in.

## Open questions

- Do students compare all three options before acting, or fixate on the first one they see?
- Is a refuse-after-evidence attempt the best way to teach the gate?
- Should the fee band be shown before or after the exact fee?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Roll, cancel and claim are each visible with a cost or evidence requirement before use.
- [ ] Each action shows a preview of cash and contract state.
- [ ] The fee charged matches the preview and appears on the receipt.
- [ ] A force-majeure claim without evidence is refused and lists what is needed.
- [ ] A claim with valid evidence grants relief and the contract state reflects it.
- [ ] Cancellation uses an engine buyback price the player cannot type.
- [ ] The player can compare the cost of all three options side by side.

## Core dependencies (out of scope)

- Fee bands, buyback pricing, evidence requirements and relief rules are calibrated finance and compliance values.
- Which events qualify as force majeure is engine policy.
- Spot prices for the buyback come from the market system.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No options drawer exists. The three actions are separate tool entries with no shared comparison, so the player never sees the costs together.
  - The exact roll fee and cancel buyback are engine-computed (`get_contract_terms`, `quotes.ts:744-753`; `contractCancelOutcome`, `advanced-systems.ts:1696-1710`) but no preview dialog shows fee, cash after and the new contract state before commit.
  - The fee band is an unlabeled list of `kind - $/bu` rows with no "this is your fee" tie to the chosen action.
  - Force majeure is split across three tools (`get_force_majeure`, `file_force_majeure`, `claim_force_majeure`) with no single dialog, no event selector and no checklist. Evidence is validated from state, not from typed booleans (`advanced-systems.ts:1841-1868`).
  - The roll's price outcome is opaque: the contract is re-priced at the delivery-day quote and the captured spread is reported as unrealized (`advanced-systems.ts:1315`), but the form does not show either number.
  - The cancel buyback price is engine-set and the player cannot type it, which is correct, but the UI does not say so.
  - No warning compares cancel versus roll, and no calendar blocks a roll past the final window.
  - No receipt panel; the outcome lands in the inbox.
  - The AI cockpit does not summarize the action choice, fee or evidence.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
