# Stage 2 - Cull signals

Are cull class, weight/condition value, dry-off timing, SCC and lateness state-derived, and can caller labels only worsen the quote?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_livestock action=sell` plus the read-only cull quote path |
| Reachable | Pass | no phase lock on the sale action |
| Executed | Pass | `sellLivestock` -> `cullQuoteForHerd` -> `cullPriceCurve` |
| Effective | Pass | quote and settlement use the same state-derived class/lateness |
| Observable/recoverable | Pass | quote is separate from mutation so an agent can quote first |
| Settled/durable | Pass | settlement posts through the ledger |
| Repeatable | Pass | deterministic per herd state |

## Trace

- **Tool/schema:** `manage_livestock action=sell` (`head`, optional `animalIds`, `cullClass`, `monthsLate`, price keys accepted for compatibility).
- **Registration/availability:** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` claims `sell` in the core handler table.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (private) calls `cullQuoteForHerd`.
- **Engine mutation:** head/value removal via `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; proceeds posted through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Scheduler/Night caller:** cull quote is synchronous; the Night herd pass does not re-price a completed sale.
- **Persisted state/invariants:** herd head/value and movement row; `assertLivestock` validates.
- **Observation/alert:** cull-readiness is surfaced through the observation views; a rejected sale is non-destructive.
- **Ledger/NAV:** cash and livestock asset accounts post; NAV moves once through the same head/value write-down.
- **Source symbols:** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; `src/farmbench/engine/livestock-breeding.ts#cullValueCents`, `#defaultCullPriceCentsPerHead`, `#DEFAULT_CULL_WEIGHT_KG`; `src/farmbench/engine/livestock-ration.ts#cullPriceCurve`; `src/farmbench/engine/dairy-operations.ts#shouldDryOff`; `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`.
- **Evidence class:** source-verified (read at `registry-livestock.ts:2539-2574` and `:2694-2729`).

## Assessment

Fully functional at the signal layer. `cullValueCents` applies a condition factor `0.6 + (conditionScore-1)/4*0.4`, so a thin cull realizes only 60% of a prime one. Caller `priceCentsPerHead`/`priceCentsPerKg` are echoed as ignored. A caller `cullClass` is accepted only when its discount is *worse* than the state class (else it is rejected into `rejectedCullArgs`), and `monthsLate` can only be raised, never lowered. `cullClassForHerd` converts SCC from thousands of cells/mL and considers yield only during active lactation, so dry cows are not culled for zero yield.
