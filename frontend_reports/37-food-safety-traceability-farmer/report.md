# The food-safety and traceability farmer

## Verdict
Needs core work: Guided now reaches the food-safety tools through More tools and can find lot and herd ids in Records, but it still has no withdrawal/hold/lineage panel or pre-sale gate warnings, and core's open High withdrawal-lineage finding means a sale gate can miss a real withdrawal.

## Player loop
1. Read withdrawal countdowns, lineage, holds and enabling tools before any sale.
2. Treat animals with product/species/dose/route rules, vet scripts and minimum withdrawal.
3. Wait out withdrawals; keep lot lineage from field or herd to buyer.
4. Process value-added batches, inheriting withdrawal and origin identity.
5. Pass residue tests and inspection; sell through every outlet under the same gates.
6. File logs, chain audits and verification evidence; keep the farm saleable all year.

## Required actions
- Orientation: `get_food_safety_status`, `get_herd_status`, `get_observation`.
- Treatment: `manage_livestock action=treat`.
- Traceability: `process_value_added_batch`, `get_value_added_status`, `file_log_entry`.
- Sale gates: `manage_livestock action=sell`, `sell_product`, `send_to_processing`, `get_processor_queue`, finished-good sales, grain inspection.
- Evidence: `record_chain_audit`, `get_chain_audit`, `verify_field`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_food_safety_status` | Partial (More tools) | Yes (read-only) | Job only | Result is inbox text; no withdrawal/hold/lineage panel |
| `get_herd_status` | Covered | Yes | Job only | Withdrawal countdown not shown in the action dialog |
| `manage_livestock action=treat` | Covered (herd target only) | Yes | Job only | Guided dialog renders no product/dose/route inputs; no withdrawal preview or block |
| `manage_livestock action=sell` | Covered | Yes | Job only | Gate failure only appears after submission |
| `sell_product` | Covered | Yes | Job only | Same late-gate problem for milk/eggs/finished goods |
| `process_value_added_batch` | Partial (More tools) | Yes; lot/product pickers where the schema names them | Job only | No batch builder or processing queue flow |
| `get_value_added_status` | Partial (More tools) | Yes (inbox) | Job only | No status panel |
| `file_log_entry` | Partial (More tools) | Yes | Job only | No evidence workflow in Guided |
| `record_chain_audit` / `get_chain_audit` | Partial (More tools) | Yes | Job only | No audit-duties view; duty ids only pickable when records carry them |
| `verify_field` | Partial (More tools) | Yes | Job only | No verification checklist |
| `send_to_processing` / queue | Partial (More tools) | Yes | Job only | No processor queue view |

## Critical gaps
1. **No food-safety surface in Guided.** The curated catalog (`src/_astro/src/game/action-catalog.ts:42-338`) has no food-safety chore; `get_food_safety_status`, processing, logs, audits and verification are only auto-generated specialist entries opened through More tools (`action-catalog.ts:624-640`).
2. **Treatments are target-only in Guided.** The treat chore fixes `action=treat` and `herd_id`, and `deriveInputs` renders only missing required keys plus declared extras (`action-catalog.ts:544-561`); `manage_livestock` declares no required treat fields, so the dialog offers no product, dose, route or withdrawal preview.
3. **Sale gates fail late.** A held or withdrawal-blocked animal/product only reveals the block when the sale call is submitted; there is no pre-sale badge on the herd or product row, only a manual preview (`action-dialog.tsx:130-147`).
4. **Lot lineage is still not a view.** `TurnContext.inventory` remains aggregated by product+unit (`src/_elysia/app/src/sessions/observation.ts:113-148`). Records now lists individual lot ids and `lotId` inputs get a picker (`entity-options.ts:69-97`), but there is no lineage or provenance display.
5. **No processing or evidence workflow.** Value-added batches, processing queues, chain audits and log entries are isolated More tools forms with no flow connecting them.
6. **Status is read-only inbox text.** Even with More tools, the player must call the tool, read the inbox and remember withdrawal/hold state; nothing is pinned beside the herd or product it affects.
7. **The AI cockpit is generic.** It cannot be configured as the saleability persona or intervened with (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Food safety** card to Guided: per herd/lot withdrawal countdown, active holds, traceability completeness and residue-test risk, with the next enabling action.
2. In the treat dialog, render product/species label rules, dose/route constraints, vet-script requirements and the resulting withdrawal before confirming; declare them as required inputs or add them as `extraInputs`.
3. Put a red/amber sale badge on every herd and product row; clicking it explains the gate and the recovery action.
4. Add a **Processing** flow: choose source lots (with lineage), preview outputs, then sell finished goods with inherited withdrawal.
5. Add an **Evidence** panel: log entries, chain-audit duties with status, verification checks, and missing-record warnings.
6. Turn Records rows into form actions ("Use in form") instead of copy-only (`records-dialog.tsx:94-103`), and map lot, treatment, audit-duty and processing-line ids to their exact schema keys.

## Priority
P1 - High. The persona is defined by gates, and the UI still hides every gate until it fires; H-37-1 also means the gate itself can miss lineage.

## Acceptance script
1. Start a fixed-seed 365-day farm with livestock and a crop.
2. Guided: open Food safety and verify withdrawal/hold/lineage status per herd and lot.
3. Treat an animal; verify the dialog shows withdrawal days and the herd badge turns to "in withdrawal".
4. Attempt to sell during withdrawal; verify the sale action is disabled with an explanation before submission.
5. Wait out the withdrawal, sell, and verify cash/inventory post once.
6. Process a batch from a treated lot; verify the finished good inherits the withdrawal and cannot be sold early.
7. File a log entry, complete a chain audit duty and run verification; verify each appears in the evidence panel.
8. Manual: confirm record-backed lot and herd pickers exist, and check whether audit-duty ids appear in Records.
9. AI: launch a generic run and confirm no food-safety persona configuration or live control exists.

## Core dependencies (out of scope)
- H-37-1: `matchingWithdrawalActive` species-falls back when raw-sale callers omit `sourceHerdIds`, so lineage-specific withdrawal can be missed.
- M-37-3 and L-37-4 are reported fixed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`; More tools can open them only when `availableToolsForState` admits them.

## Post-pass update
- **What changed since the first pass:** the Shop now opens from the Guided header (`GameScreen.tsx:607-613`), More tools indexes every available tool including specialist entries (`tool-index-dialog.tsx`), Records exposes the ids collected from FarmState (`records-dialog.tsx`), and record-backed form fields get entity pickers. The Shop-unreachable gap is closed and lot/herd ids no longer have to be copied from inbox prose. **The verdict did not move**: no dedicated food-safety surface was added and H-37-1 remains open.
- **What still blocks it:** *Frontend-fixable:* treat-dialog inputs and withdrawal preview, per-herd/per-lot gate badges, processing and evidence flows, a status card, and Records-to-form linking. *Core dependencies:* H-37-1 lineage-specific withdrawal matching, and whether every sale outlet consumes the same gate.
