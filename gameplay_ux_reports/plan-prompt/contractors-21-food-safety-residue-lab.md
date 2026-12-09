# Food-safety residue lab - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-21-food-safety-residue-lab.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Residue tests, honey clearance and the sale gates exist in the engine, and `language.ts` already explains `WITHDRAWAL_ACTIVE`, but there is no withdrawal clock, tank status, gate badge or traceability chain, so the player meets the gate only as a refused sale.

## What the prompt asks for

- See withdrawal clocks and milk-discard timers after treatment, and test before selling.
- Enforce residue and traceability gates at every sale outlet, not just one.
- Make a positive screen meaningful: milk rejected, fine posted, lot handled.
- Cover honey: an unresolved residue issue blocks apiary sales.
- Teach the cost of speed: a sale during withdrawal is refused, not silently accepted.
- Provide a treatment card, tank card, lab panel, result card, sale-gate badge, traceability chain and apiary block card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See withdrawal windows after treatment | no | partial | no | `Treat a herd` chore exists; `WITHDRAWAL_ACTIVE` is explained in `language.ts`; no clock projection |
| Milk tank status (sellable/discard/blocked) | no | no | no | No tank card or projection |
| Run a residue test | no | partial | partial | `run_residue_test` is a generic tool; Guided only via "More tools" |
| Test fee and fine lines | no | no | no | Ledger not projected; journal is code-level |
| Sale gate badge on every outlet | no | partial | no | Engine refuses the sale; the UI shows an error code in the last-turn card |
| Traceability chain | no | no | no | Lot lineage is engine-side; no animal -> lot -> sale view |
| Apiary honey block | no | no | no | `clear_honey_residue` exists; no apiary block card |
| Handle a positive screen | no | partial | no | Disposal action exists as a tool; no result card |

## Gaps

- `Guided animal card`: no treatment card with drug, date, route, withdrawal days and a milk-discard bar.
- `Market outlets`: no consistent gate badge (residue pass, lineage complete, blocked with reason and earliest legal sale date).
- `run_residue_test` form: lot/sample and test kind are raw fields; there is no "test required / not required" panel, fee or fine summary.
- No result card distinguishing negative ("Lot cleared for sale") from positive ("Milk rejected", disposal, fine).
- No traceability chain listing animal -> treatment -> lot -> sale with a gap marker.
- Apiary sales can be blocked with no card explaining the fix.
- `AIScreen`: no gate-and-clock decision line; transcript lists tool names.

## Proposed UX

Add a **Residue & withdrawal** panel on the animal and tank cards, plus a consistent sale gate.

- **Treatment card:** drug, date, route, withdrawal days and a countdown; a milk-discard bar in hours.
- **Milk tank card:** a large status word (Sellable / Discard / Blocked / Hold), the reason and the next test date.
- **Residue lab panel:** test required or not, the fee, the fine if failed or missing, a lot picker and `Run test`.
- **Result card:** Negative - "Lot cleared for sale" with the clearance expiry; Positive - "Milk rejected" with the disposal action and fine line.
- **Sale gate badge:** every outlet (grain, milk, meat, honey, market) shows the same state for the lot: residue pass, lineage complete, or blocked with a reason and earliest legal sale date.
- **Traceability chain:** animal -> treatment -> lot -> sale, with a tick or gap per link.
- **Apiary block card:** "Honey sales blocked: unresolved residue issue in Lot X" with the test or disposal path.

Primary flow: treat -> see clock -> wait -> test -> negative -> sell, or positive -> dispose -> fine -> retest.

## Data and server needs

- Add a `residue` projection to `TurnContext`: per animal/lot withdrawal window and days left, milk-discard hours, tank status, last test result and expiry, pending test, fee/fine, lineage links and apiary block state.
- Add a per-outlet `saleGate` view so all outlets read the same reason from one source.
- Expose test results and fine postings as typed fields and ledger lines (ledger is skipped by `records.ts`).
- Add `ResidueView`, `TankStatusView` and `LineageView` to `protocol.ts`; persist results and clearance expiry.
- Reuse `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, the treatment path and `sell_product`.

## Accessibility

- Withdrawal status uses words, days and a progress bar; colour is never the only cue.
- The sale gate badge is consistent across every outlet, with the same vocabulary.
- Money is dollars; days and hours are written out; lot ids are paired with product names.
- Positive-screen and block messages are announced, and the disposal dialog is focus-trapped.
- Reduced motion removes tank-fill animations; the status text remains.
- The traceability chain is a list for screen readers, not only a graphic.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can treat an animal, see the withdrawal clock, wait, test and sell a clean lot.
- [ ] The milk-discard and meat-withdrawal windows are visible before and after treatment.
- [ ] Selling during withdrawal or with a positive screen is refused, not silently accepted.
- [ ] A positive screen rejects the milk, posts the fine and offers a disposal path.
- [ ] A missing traceability link blocks the sale and names the gap.
- [ ] The apiary block prevents honey sales until resolved.
- [ ] Every sale outlet enforces the same gate.

## Core dependencies (out of scope)

- Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned; the UX presents their state and gates.
- The full veterinary treatment model is the vet's surface; this prompt only reads its records.
- Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change.
