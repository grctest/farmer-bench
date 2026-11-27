# Stage 5 — Recurrence and invariants

Verdict: **Partially functional** (state invariant is live; economic recurrence is blocked by F100-01).

## Public tool, schema and registration

- `manage_bees action:'inspect_contracts'` returns `state.apiaryContracts` (`registry-apiary-contracts.ts:226`).
- `assertApiaryContracts` (`engine/state/invariants-livestock.ts:514`) is called by `assertStateInvariants` (`engine/state/invariants.ts:140`), so it runs on every committed tick.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `inspect_contracts` routed and schema-admitted (source-verified) |
| Reachable | Pass | Read-only; no prerequisites (source-verified) |
| Executed | Pass | `assertApiaryContracts` has a live caller in `assertStateInvariants` (source-verified) |
| Effective | Pass | Invariant validates ids, year/day bounds, positive safe-integer fee, living colony refs, dedup, accepted-vs-settled fields and exact settlement recomputation (source-verified) |
| Observable/recoverable | Pass | `apiaryContracts` and `apiarySeams` persist; settlement kind `booking`/`delivery` disclosed (source-verified) |
| Settled/durable | Pass | One contract per year via `pollinationOffers` year roll (`registry-apiary-contracts.ts:157-161`) + `DUPLICATE_YEAR` guard; overlap check prevents double credit (`invariants-livestock.ts:597-613`) |
| Repeatable/economical | Not verifiable | Fresh offers appear each year within the `currentYear+1` cap; no fixed-seed run re-probed and cash direction is a debit |

## Trace

`pollinationOffers` increments `yearIndex` past an existing contract and returns `[]` beyond next year, preventing same-year duplicate acceptance through the published surface. `assertApiaryContracts` recomputes `expectedSettlement` for both `booking` (25% of contracted hives) and `delivery` (fulfilled × feeFactor) and rejects mismatches, and rejects two accepted contracts in the same year whose day windows overlap and share a colony. The booking fee share is therefore single-credited and auditable. Cancellation recovery is dead (F100-02). No runtime probe was run.
