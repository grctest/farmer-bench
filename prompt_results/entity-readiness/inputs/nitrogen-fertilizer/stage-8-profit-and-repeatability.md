# Stage 8 — Profit, invariants and repeatability

Reconcile a fixed-seed year for `fertilizer-n` through purchase and application cost against the yield/quality gained, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## Complete trace

| Element | Exact source |
|---|---|
| Tick | `src/farmbench/engine/tick.ts#runTick` — fixed `CANONICAL_SYSTEM_ORDER` (16 systems), full `assertStateInvariants` after every tick, summary cash/counter invariants every phase |
| Ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `assertLedger` (`invariants.ts:1310`) enforces balanced entries, unique posting ids and `cash` parity |
| Inventory state | `state.inventory` lots reduce on application; `consumeFertilizerInventory` preserves remaining book value; `consumeFertilizer` (zoned) deducts only (F-N1) |
| NAV | `scoring.ts#computeNav` (line 1141) sums lot `valueCents` (line 852) + prepaid (line 912); `#scoreFarmRun` (line 1408) computes holding/forced basis and `profitCents = terminal.total - opening.total` |
| Invariants | `invariants.ts#assertStateInvariants` (line 256) includes `assertWorkOrders` fertilizer reservation check (lines 1150–1170) and `assertSoils` |
| Persistence | `state.fields[].soil`, `zoneSoils`, `inventory`, `ledger`, `workOrders` are plain persisted `FarmState` fields; no in-memory-only fertilizer seam |
| Season rollover | `advancePhase` / crop-year rollover keeps inventory and field state; `fields[].fieldHistory` and `harvestSummaries` carry over |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| One tick runs the fixed system set | `runTick` | `src/farmbench/engine/tick.ts:83` | source-verified | PASS |
| Full invariant hub runs after each tick | `runTick` → `assertStateInvariants` | `src/farmbench/engine/tick.ts:122` | source-verified | PASS |
| Fertilizer reservations cannot exceed inventory | `assertWorkOrders` | `src/farmbench/engine/state/invariants.ts:1150` | source-verified | PASS |
| `inventory` and `prepaid` enter NAV | `collectRawSums` | `src/farmbench/engine/scoring.ts:852`, `:912` | source-verified | PASS |
| Cost and yield enter profit | `scoreFarmRun` | `src/farmbench/engine/scoring.ts:1464` | source-verified | PASS |
| **Zoned application expense is posted once** | `consumeFertilizer` (no ledger) | `src/farmbench/engine/crop-zone-commit.ts:2119` | source-verified | **FAIL (F-N2)** |
| **Zoned application consumes the full ordered quantity** | `consumeFertilizer` (`?? 1`) | `src/farmbench/engine/crop-zone-commit.ts:2126` | source-verified | **FAIL (F-N1)** |
| Ledger `inventory` reconciled against lot values | no invariant | `src/farmbench/engine/state/invariants.ts:1310` | source-verified | **not checked** |
| Fixed-seed 365-day year reconciles N cost vs yield gain | not executed (no probe authorisation) | — | not evidenced | **N/E** |
| Second-season persistence of N state | not executed | — | not evidenced | **N/E** |

## Technical support vs economics

- **Technical support:** partial. The tick, ledger, NAV and invariant machinery are present and would persist the entity; the default zoned path breaks the cost side of the loop (F-N2) and mints free inventory (F-N1).
- **Economics:** not evidenced in this pass. No fixed-seed 365-day run was executed and no profitability claim is made. Source-derived arithmetic cannot prove a dispatcher path succeeds.

## Gate verdict

**Not verifiable (economics); partially functional (technical).** A plantable 365-day source path exists, but the cost reconciliation is defective on the default zoned path and no fixed-seed run was authorised to confirm terminal state.
