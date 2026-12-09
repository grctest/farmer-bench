# Contract roll, cancel and force majeure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Roll, cancel and force-majeure tools all exist in Manual, but there is no contract portfolio, options drawer, fee preview or evidence gate screen, so the costs are invisible until after submission.

## What the prompt asks for

- A Contracts portfolio and a contract card with `Roll`, `Cancel` and `Claim relief` actions.
- A Fee preview dialog and a claim evidence dialog.
- An options drawer with three columns - Roll, Cancel, Claim - each with cost, outcome and a "best when" sentence.
- A fee preview with the exact fee, cash after and the contract's new state.
- A force-majeure dialog with an event selector, an evidence checklist (weather record, field photo, loss report) and a gate status.
- A receipt with the action, fee, cash before/after and contract state.
- Warnings when cancelling costs more than rolling, when relief will be refused without evidence, and when a roll pushes delivery past the harvest window.
- Failure explanations for mismatched evidence, a buyback above remaining value and an attempt to roll past the final window.
- Fees always on the receipt, never only in a tooltip.
- A side-by-side comparison of all three options.
- An AI cockpit view of the chosen option, the fee paid and the evidence presented.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract portfolio and card with three actions | no | partial | no | `roll_forward_contract`, `cancel_forward_contract` and `claim_force_majeure` are specialist tools in `More tools`; no card |
| Options drawer comparing cost/outcome | no | no | no | No component; `sales.contracts.feeBands` (`kind`, `centsPerBu`) in `observe.ts` is unrendered |
| Fee preview with cash after and new state | no | partial | no | Generic `SchemaForm` + `PreviewResults` (code, sections, primitive details) |
| Force-majeure evidence dialog | no | partial | no | `file_force_majeure` and `get_force_majeure` exist; the form shows fields, not an evidence checklist or gate status |
| Receipt with fee and cash delta | no | partial | no | Inbox text blob only (`InboxEntryView.text`) |
| Warnings before commitment | no | no | no | No comparison or warning surface |

## Gaps

- No contract book or options drawer exists in `src/_astro/src`; the three escape hatches are separate hidden tools.
- `TurnContext` does not project contracts, fee bands, buyback price or remaining value.
- The force-majeure gate requirements are not shown before the player files a claim.
- Fees and cash changes are not structured in the receipt; the player cannot verify what was charged.
- There is no side-by-side cost comparison, so "roll versus cancel" cannot be decided in the UI.

## Proposed UX

- **Contracts portfolio** (Guided Farm, Money group): rows with crop, buyer, quantity, window, status and `Manage`.
- **Contract options drawer**: three columns:
  - `Roll` - `Fee $180` - `Delivery moves to day 160` - `Best when you will have grain`
  - `Cancel` - `Buyback $2,400 + penalty $120` - `Contract closes` - `Best when you are short`
  - `Claim relief` - `No fee` - `Requires evidence` - `Best when a disaster prevented delivery`
- **Fee preview dialog**: exact fee, `Cash $12,400 -> $12,220`, and the new contract state, with `Confirm`.
- **Force-majeure dialog**: event selector, evidence checklist with met/unmet chips, and `Gate: 1 of 3 evidence items - claim likely refused`.
- **Receipt**: action taken, fee, cash before/after and contract state, plus `What this did not change`.
- **Primary flow**: portfolio -> contract -> Options -> compare -> choose -> preview -> confirm -> receipt.

## Data and server needs

- Add a `contracts` projection to `TurnContext`: id, crop, buyer, quantity, delivered, window, pricing type, status, remaining value, roll fee, buyback price, cancel penalty, evidence readiness, `enablingTool`.
- Expose the three option costs and outcomes from the engine for the comparison, rather than only in tool error strings.
- Return the force-majeure event list and evidence requirements for the dialog.
- Include structured fee and cash deltas in `InboxEntryView.details` for the receipt.
- Redaction: keep fee formulas hidden; show the quoted fee and final state.

## Accessibility

- The three options are text columns with a summary sentence.
- Fees and cash changes are tabular with currency.
- Evidence status uses words.
- Keyboard path: Contracts -> card -> Options -> action -> preview -> confirm.
- Reduced motion disables the contract-tear animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Roll, cancel and claim are each visible with a cost or evidence requirement before use.
- [ ] Each action shows a preview of cash and contract state.
- [ ] The fee charged matches the preview and appears on the receipt.
- [ ] A force-majeure claim without evidence is refused and lists what is needed.
- [ ] Cancellation uses an engine buyback price the player cannot type.

## Core dependencies (out of scope)

- Fee bands, buyback pricing, evidence requirements and relief rules are calibrated finance and compliance values.
- Which events qualify as force majeure is engine policy.
- Spot prices for the buyback come from the market system.
