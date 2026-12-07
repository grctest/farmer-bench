# Stage 3 — Night loss

Does `siloHeatingLossBu` debit bushels once per affected night rather than only
emitting a risk alert?

## Evidence matrix

| Capability | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Heating predicate in Night pass | Yes | `src/farmbench/engine/market-system.ts:550-558` | source-verified |
| Bushel loss computed | Yes | `market-system.ts:571-578` | source-verified |
| Quantity debited | Yes | `market-system.ts:579` | source-verified |
| Value reduced | Yes | `market-system.ts:580-597` | source-verified |
| Notice with realized loss | Yes | `market-system.ts:584-596` | source-verified |
| Once per night | Yes (single Night pass per clock) | `market-system.ts` Night loop | source-verified |
| Loss rate constant | Yes | `storage-logistics.ts:1120` | source-verified |

## Per-stage trace

- **Tool/schema:** none; Night engine.
- **Registration/availability:** market-system Night pass.
- **Handler:** `siloHeatingLossBu` (`storage-logistics.ts:1123`).
- **Engine mutation:** `lot.quantity -= heatingLossBu`, `valueCents` recomputed.
- **Scheduler/Night caller:** market-system Night.
- **Persisted state/invariants:** quantity non-negative (`Math.max(0, ...)`).
- **Observation/alert:** `SILO_HEATING` notice includes realized cents.
- **Ledger/NAV:** value falls through lot valuation.
- **Source symbol:** `siloHeatingLossBu` (`storage-logistics.ts:1123`).
- **Evidence class:** source-verified.

## Assessment

Fully functional: the loss is a real quantity debit, not a notice-only result,
and the notice's `realizedLossCents` is derived from the same bushels that were
removed.
