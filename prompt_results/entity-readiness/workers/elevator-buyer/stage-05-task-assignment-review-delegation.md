# Stage 5 — Task assignment, review and delegation

## Scope
Verify a sale/haul validates lot, slot and counterparty before mutating state; `ORG_OWNER_ID` governs who may commit the farm; a rejected delivery rolls back without minting cash or losing the lot; alias keys normalize; no caller price/grade overrides the ticket.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Lot validated before mutation | `logistics.ts#settle_elevator` (UNKNOWN_LOT, NOT_AT_ELEVATOR), `#haul_load` (UNKNOWN_LOT/UNKNOWN_FIELD) | source-verified |
| Slot validated before mutation | `haul_load` → `SLOT_REQUIRED`; `schedule_delivery` → `OUT_OF_HOURS`/`SLOT_FULL` | source-verified |
| Counterparty validated/blocked | `settle_elevator` → `buyerStandingBlock` (`BUYER_SUSPENDED`) | source-verified |
| Rejections return the unchanged state | all early `return { state, code, data }` before ledger/inventory writes | source-verified |
| Haul activation rejection does not charge freight | `haul_load` returns on activation failure before `postLedgerEntry` | source-verified |
| Alias normalization | `tool-validation.ts#normalizeToolArgKeys`, `logistics.ts` `stringArgAny` (lotId/lot_id, etc.) | source-verified |
| Caller price/basis/premium ignored and echoed | `settle_elevator` `ignoredArgs` | source-verified |
| Grade derived from persisted lot state | `settle_elevator` → `effectiveGradeForLot`, `binGradeAfterMixing`, `inspectionDefectReveal` | source-verified |
| `ORG_OWNER_ID` governs review authority, not the sale tools | `delegation.ts` (review functions) | source-verified |

## Gate trace

- **Exposed:** `schedule_delivery`, `haul_load`, `settle_elevator` — mutation tools with generated schemas that keep the recorded handler args and described args.
- **Reachable:** needs a crop lot in `bu` inventory, a field id for `haul_load`, same-day booking, and a haul machine. All normal-state reachable.
- **Executed:** preconditions run in a safe order (lot → unit → inventory → booking → funds → gate → work order → ledger); every refusal is before any state write.
- **Effective:** a refusal leaves cash, inventory, ledger and scheduled state untouched. Freight posts only after activation succeeds.
- **Observable:** refusal payload carries a code and enabling tool (`schedule_delivery`, `haul_load`, `activate_work_order`, `manage_storage`).
- **Settled/durable:** the sale consumes inventory via `sellSpotLot` and posts ledger; replay guard prevents double posting.
- **Repeatable:** a rejected call can be retried after resolving the named gap.

### Delegation / owner authority note
`ORG_OWNER_ID` is used by the delegation/review tools (`assign_report`, `verify_task`, `get_org_chart`, `get_task_queue` in `tools/registry/delegation.ts`), not by the sale tools. The sales surface has no actor parameter; the single-agent model is the authority. This is consistent with the prompt's scope (a sale is not a delegated task), so it is recorded as an observation rather than a gap.

## Verdict

**Functional.** Validation order, rollback-on-reject, alias normalization and engine-owned price/grade are all present. The High negotiated-sale gap (`ELEV-H1`) belongs to the negotiation path, not these tools.
