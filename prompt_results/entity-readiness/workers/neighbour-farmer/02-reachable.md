# Stage 1-2 — Reachability of the neighbour relationship (Reachable gate)

Gate: **Reachable** — `availableToolsForState`, phase locks, capacity, inventory, cash and enabling tools let an agent reach the relationship without hidden state or caller-forged values.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Phase availability | `trade_with_neighbour`, `share_equipment`, `return_equipment`, `donate`, `file_complaint`, `respond_to_complaint` = `M/A/E`; `get_community`, `get_reputation`, `get_drift_risk` = `*` | No phase dead-end inside play phases; reflection only exposes memory/reflect/end_day | `source-verified` |
| State predicates | none of the neighbour tools declare `available`/`prerequisite` beyond phase | Always offered when the phase matches (community is a core domain) | `source-verified` |
| Discovery of the id | `get_community` returns `neighbours[].id`; `get_reputation` with `neighbour:` prefix returns the detail row | Reachable without catalog access | `source-verified` |
| Cash prerequisite (buy) | `finance.cashCents < totalCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | Actionable | `source-verified` |
| Inventory prerequisite (sell) | lot matched by `productId` with `quantity >= qty`; else `INSUFFICIENT_INVENTORY` | Actionable | `source-verified` |
| Safety prerequisite (sell/donate) | `neighbourSaleBlock` → specific codes (`RESIDUE_HOLD_ACTIVE`, `WITHDRAWAL_ACTIVE`, `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE`, `UNSOUND_LOT`) with `enablingTool` | Actionable | `source-verified` |
| Equipment prerequisite | machine must exist in the farm fleet; machine already on loan → `MACHINE_ON_LOAN` | A deliberate asymmetry: there is no way to borrow a *neighbour* machine (source machine is always the farm's own) | `source-verified` |
| Donation prerequisite | `donationPreconditions`: kind must be in `DONATION_COUNTERPARTY_KINDS` (`food_bank`, `town`), `actingAs` must be `ORG_OWNER_ID` or a supervisor, phase in `morning/afternoon/evening`, daily cap 1,000 units, transfer-id replay guard | `neighbour-hansen` (kind `farm`) is unreachable from `donate` — `INVALID_COUNTERPARTY` (NF-05) | `source-verified` |
| Standing prerequisite | none on trade/lend/return; `file_complaint` requires a valid neighbour id and kind | Reachable, but no gate (NF-04) | `source-verified` |
| Hidden state | none: every gate is derived from persisted state or catalog; standing, complaints and loans are in `FarmState` | — | `source-verified` |

## Trace

`availableToolsForState(state, phase)` → `toolsForPhase(phase)` (phase index in `tools/registry.ts`) → tool is admitted (not placeholder, `agentSafe !== false`) → no neighbour-specific state predicate → the full community surface is offered in morning/afternoon/evening. `get_community` resolves the id without catalog reads.

## Reachable verdict

Reachable for identity, standing, pricing, trade, complaint and lend paths. **Not reachable** for the two advertised neighbour duties: employee-style "borrow a neighbour machine" (no source machine / capacity) and "donate to the neighbour" (kind allowlist excludes farms). Neither requires hidden state; both are absent product surface.

