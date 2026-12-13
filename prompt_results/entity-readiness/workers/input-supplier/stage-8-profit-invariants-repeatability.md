# Stage 8 - Profit, invariants and repeatability

Question: reconcile a fixed-seed year of supplier interactions through price/term changes and reputation movement, repeat a second season to prove standing persists, and report technical support and economics separately.

## Verdict

**Technical support: Partially functional** (NEW-01). **Economic result: Not verifiable from source alone.** No runtime was authorized, so no seed-level profit claim is made.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Standing enters NAV | None: `reputation.ts` header line 7; no supplier bucket in `scoring.ts#environmentalQualityBreakdown` | source-verified | Deliberately excluded |
| Cash settlement | `placeInputOrder` prepays (ledger `prepaid_expenses`/`cash`), delivery moves prepaid to `inventory`, sale/use prices the lot | source-verified | Balanced |
| Price effect | `reputationServiceFeeMultiplier`: 0.95 at 100 vs 1.0 at 50 vs 1.05 at 0 | source-verified | Real, bounded |
| Availability effect | `inputAvailability`: 1.0 at 100 vs 0.9 at 50 vs 0.8 at 0 of requested | source-verified | Real, bounded |
| Persistence across tick | `FarmState.reputation` spread into every new state; no reset in `tick.ts`/`clock.ts`/`facade.ts`/`finance-system.ts` (grep-verified) | source-verified | Pass |
| Persistence across year boundary | No year-boundary reset of `reputation` anywhere in source | source-verified | Pass |
| Persistence across a second season | Nothing clears counterparties; a new season starts from carried state | source-verified | Pass (structural) |
| Invariant coverage | `invariants-community.ts#assertReputation` (195-228) plus reload round trip (`invariants-standing-reload.ts`) | source-verified | Pass |
| Idempotent settlement | `input_supplier_settled:` and `input_supplier_cancelled:` markers | source-verified | Pass |
| Determinism | No RNG or wall clock in `adjustReputation`; seeded supplier strike/shock draws are stream-addressed (`input-market.ts:704-726`) | source-verified | Pass |
| Guard paths fail safely | `STOCK_OUT`, `UNKNOWN_ID`, `VALIDATION_ERROR` return unchanged state | source-verified | Pass |
| Fixed-seed 365-day terminal run | Cannot be established without executing the harness | not re-probed | Not verified |
| Economic materiality of the mint | Source arithmetic: net +1 per large non-seed order/cancel cycle, to the 100 cap → ~5% cheaper inputs and ~11% more fillable units | source-verified arithmetic, not a run | Exploitable in principle |

## Trace

A supplier-touching year reconciles as: `order_input` charges cash (prepaid) and credits standing; delivery converts prepaid to inventory; the applied input earns or loses margin at the field; the score is carried in state and observed. Every cash movement is a balanced ledger entry and every standing movement is a bounded integer write, so no path mints cash or NAV. Standing is not valued into NAV; it changes input prices and fill quantities.

Repeatability is structural: no reset exists at phase, year or season creation, and both settlement and cancellation are marker-guarded. The place-then-cancel cycle is repeatable by design of the bug: each new order id earns a fresh credit while the refund restores cash, so a second season starts from an inflated score.

Economics cannot be settled from source alone. The source proves the direction and bound (higher standing is cheaper and better-filled), not the realized profit; a fixed-seed dispatcher run would be required.

## Findings

- **NEW-01 (High)** - repeatable standing mint. See [findings-and-fixes.md](./findings-and-fixes.md#new-01).
