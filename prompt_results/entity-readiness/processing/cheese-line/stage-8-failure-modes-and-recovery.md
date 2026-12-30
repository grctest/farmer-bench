# Stage 8 — Failure modes and recovery

## Question

Enumerate insufficient raw lot, the six-line cap, a caller-supplied price, a stale lot, a
blocked lien sale and a duplicate batch; verify each rejection is specific, non-destructive
and recoverable without minting cash or lots.

## Evidence matrix

| Failure | Refusal code and source | State effect | Recovery / next tool | Evidence |
|---|---|---|---|---|
| Insufficient / missing raw lot | `UNKNOWN_ID` (missing line or lot), `INVALID_QUANTITY` (`quantity <= 0` or an output ≤ 0) — `value-added-processing.ts:949`, `:961` | unchanged; no ledger, no batch | supply or collect a raw kg milk lot; a short lot is simply consumed in part with `remainingCapacityKg` reported | source-verified |
| Six-line cap | `RECORD_CAP_EXCEEDED` (`:801`) | unchanged; built before ledger | decommission a line (`decommission_processing_line`) and `sell_structure` | source-verified |
| 24 live-batch cap | `RECORD_CAP_EXCEEDED` (`:1089`) | unchanged | sell or dispose live finished batches | source-verified |
| Duplicate build of the same kind | `ALREADY_INSTALLED` (`:798`) | unchanged | use the existing line (`get_value_added_status`) | source-verified |
| Caller-supplied price / grade | Not a rejection: echoed in `ignoredArgs` (`value-added-processing.ts` tool handler; `market-channels.ts:963`; `markets.ts:1418`); `REJECTED_PRICE_ARG_KEYS` includes price shapes | unchanged price; settlement prices from the register | remove the key; the response tells the caller it was ignored | source-verified |
| Stale (expired) finished lot | `EXPIRED_PRODUCT` from `finishedGoodSaleGate` at `sell_direct` (`market-channels.ts:916`) and `sell_product` (`markets.ts:248`) | sale refused before any inventory/cash move; lot remains in inventory | `dispose_expired_finished_good` (once-keyed, writes off remaining value + 2,500¢) | source-verified |
| Stale graded raw lot into processing | `EXPIRED_PRODUCT` at intake (`value-added-processing.ts:955`) | unchanged; refuses before any mutation | `dispose_expired_finished_good` for the graded lot | source-verified |
| Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` at processing intake (`:985`), `sell_direct` (`market-channels.ts:806`), `sell_product` (`markets.ts:181`), and disposal (`:1420`) | unchanged | release the lien through the lender tool named by `lienSaleStatusForLot` | source-verified |
| Duplicate batch on retry | **No persisted batch idempotency key.** Dispatcher `idempotencyKey` includes `session.roundsUsed` when no `callId` is given, so a retry in a later round re-executes | a second batch can be minted from the remaining raw lot (bounded by inventory and the 120 kg/day capacity; no money mint) | caller must pass a stable `callId`; otherwise check `get_value_added_status` before retrying | source-verified (F-01) |
| Wrong input product | `UNKNOWN_PRODUCT` (`:1029`) | unchanged | collect `milk` with `manage_livestock` (`unit: 'kg'`) | source-verified |
| Withdrawal / residue / quarantine / unsound | `WITHDRAWAL_BLOCKED`, `RESIDUE_HOLD_ACTIVE`, the `lotGradeHoldQuarantineBlock` code, `UNSOUND_LOT` (`:968`–`:1057`) | unchanged | wait out the withdrawal / resolve the hold | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (`:804`, `:1160`) | unchanged | borrow or sell down inventory | source-verified |
| Direct sale spans two lots | Generic `INVALID_SALE` (caught `RangeError` from `sellSpotLot`, `market-channels.ts:1491`) | sale refused; no mutation | sell each lot separately or name a `lotId`; result lacks a specific code/available total | source-verified (F-04) |
| Bad lot id in a refusal probe | Handler validates the line **before** any refused-lot disposal (`tools/registry/value-added-processing.ts:128`) | unchanged | correct the line id | source-verified |

## Trace

- Every refusal returns the original `state` except the one explicit refusal exit
  (`QUALITY_REFUSED` for a culled perennial/flower lot, which remains only reachable after a
  valid line id).
- The dispatcher adds `cashBeforeCents` / `cashAfterCents` to failures and, when the state hash
  is unchanged, `stateHashBefore` / `navCentsBefore`, so a refusal proves it moved nothing.
- No failure path posts a ledger entry or mints an inventory lot; the only stateful failure
  exit is the costed disposal of a refused lot (losses/cash), which is a removal, not a mint.

## Status

- **Outcome: partially functional (source-verified)**.
- Most refusals are specific, non-destructive and name an enabling tool.
- Gap: duplicate-batch retry (F-01) and the generic `INVALID_SALE` on a multi-lot direct sale
  (F-04).

