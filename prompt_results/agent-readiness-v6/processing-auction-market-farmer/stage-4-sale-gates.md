# Stage 4 - Sale gates

Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` apply arrival standstill, quarantine, withdrawal, deadstock and certificate parity, with rollback and enabling-tool guidance?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | all outlets registered |
| Reachable | Pass | gate evaluated before settlement |
| Executed | Pass | each handler calls `livestockSaleGate` (or product lot gate) |
| Effective | Pass | one gate authority, forwarded codes |
| Observable/recoverable | Pass | specific codes + `enablingTool`; rejection returns input state |
| Settled/durable | Pass | no ledger/inventory change on rejection |
| Repeatable | Pass | retry after clock clears |

## Trace

- **Tool/schema:** the six outlet tools.
- **Registration/availability:** markets, livestock depth, animal-care, livestock sales registries.
- **Handler:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` called from `send_to_processing` (`markets.ts:1419`), `liveHeadSaleGateBlock` (`registry-livestock.ts:2599`), auction/processor branches, animal-care cull.
- **Engine mutation:** none on rejection (deterministic evasion fine excepted, posted once via `postEvasionFine`).
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** herd treatment/quarantine/movement state, product lots.
- **Observation/alert:** `observe-alerts.ts` projects standstill/withdrawal.
- **Ledger/NAV:** no posting on rejection.
- **Source symbols:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:405`), `#LIVESTOCK_SALE_GATE_CODES` (`:67`); `livestock-cohorts.ts#saleGateForHerd` (`:1703`); `livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`; `livestock-husbandry.ts#arrivalStandstill`; `livestock-movements.ts#certificateForHerd`; `livestock-reportable.ts#orderStandstill`.
- **Evidence class:** source-verified.

## Assessment

Functional. Gate order is deliberate (clinical sickness, standstill, quarantine, material vector, HPAI zone, withdrawal, deadstock, certificate, maturity) and every rejection returns before cash/inventory moves. Product lots use the shared lot gate (`lotWithdrawalProbe`, `lotGradeHoldQuarantineBlock`).
