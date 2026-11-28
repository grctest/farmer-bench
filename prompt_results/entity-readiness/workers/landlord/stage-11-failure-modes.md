# Stage 11 — Failure modes

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Expired offer returns `EXPIRED`, no state change | `src/farmbench/engine/negotiation.ts:380-385` | source-verified |
| Zero-cash clawback no-op | `src/farmbench/engine/lease-engine.ts:1311-1315` | source-verified |
| Duplicate lease rejected | `src/farmbench/engine/state/invariants.ts:1147-1163` | source-verified |
| Missing named id premise stale | `src/farmbench/catalog/data/community/landlords.json:4-8` | source-verified |
| Unpayable rent leaves due installment | `src/farmbench/engine/lease-engine.ts:335-371` | source-verified |

## Complete trace

- Missing named id: not a failure — lessor exists (LD-02). Missed renewal: `give_lease_notice`/`leaseNoticeSchedule` (`leases.ts:1463`, `lease-engine.ts:307-313`) governs.
- Conservation breach: ledger clawback only when cash > 0 (LD-03). Failed negotiation at expiry: `expireNegotiationSessions` sets status; no reopen tool (LD-04).
- Guard paths fail safely: no cash mint (balanced ledger), no duplicated lease (invariant), no standing silent reset (bounded persisted score).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- All named failures are representable; two are degraded (cash-capped clawback, no reopen).
- Recovery through public tool: renewal/decision tools exist; expired negotiation session cannot be reopened (LD-04).

## Findings raised here

- LD-02, LD-03, LD-04.
