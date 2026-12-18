# Stage 11 — Failure modes

**Verdict: Partial (Medium LL-06, LL-08, LL-09, LL-10; Low LL-12).** Named failure paths mostly fail safely with specific codes and named recovery tools; four paths have a consequence or recovery gap.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All guard codes are registered tool codes/tool domain rejection codes (`tool-codes.ts`); `unknown lessor`, `expired`, `clawback`, `UNKNOWN_LEASE` observable. |
| Reachable | Pass | Guards run before any mutation in the handlers. |
| Executed | Partial | `create_lease` rejects unknown lessor without mutation; missed notice uplifts rent; breach claws back; expired negotiation is refused/reopenable; unpayable rent accrues. Negotiated-lease expiry not checked (LL-06). |
| Effective | Pass | Cash, NAV and lease state unchanged on rejection paths; consequences post when applicable. |
| Observable and recoverable | Partial | `reopen_negotiation` recovers lapsed sessions; expiry deadline names only a status tool (LL-07). |
| Settled and durable | Pass | Markers/once keys survive replay; no standing silently reset (only explicit bounded writers). |
| Repeatable and economical | Partial | Guard paths fail safely, but unenrollment erases a duty (LL-08) and two binding paths skip authority (LL-09). |

## Evidence matrix

| Named failure | Current reality | Class |
|---|---|---|
| Unknown / cosmetic lessor ID | `create_lease` rejects `UNKNOWN_LANDLORD` with unchanged state; `open_negotiation` accepts a bogus landlord id (LL-12) but settlement resolves to a catalog lessor, so no bogus lease is bound | source-verified |
| Missed renewal deadline | Day-185 renewal applies +5% uplift and a named recovery tool in `LEASE_RENEWAL` notice (`lease-engine.ts:1630-1699`) | source-verified |
| Conservation breach with clawback | `applyLeaseClawback` posts once per lease-year with cash/AP split (`lease-engine.ts:1723-1807`); but `unenroll_crp` can erase the duty (LL-08) | source-verified |
| Failed negotiation at expiry | `EXPIRED`/`REFUSED` with `note`, Night `NEGOTIATION_EXPIRED` notice, `reopen_negotiation` (re-seeds hidden reservation to block bisection) | source-verified |
| Unpayable rent call | `postUncoveredObligation` to `accounts_payable`, -4 standing once, `paymentFailureCandidate` and bankruptcy gate (`obligations-night.ts:426-497`) | source-verified |
| Accepted lease past expiry | Not guarded at `settle_negotiated_lease` (LL-06) | source-verified |
| Declared-but-ignored args | `parcelId`/`landlordId` on `settle_negotiated_lease` not echoed (LL-10) | source-verified |

## Complete trace

- **Public tool/action and schema:** all landlord tools; guard codes `UNKNOWN_LANDLORD`, `UNKNOWN_LEASE`, `EXPIRED`, `SESSION_NOT_LAPSED`, `NOT_ACCEPTABLE`, `VALIDATION_ERROR`, `UNAUTHORIZED_BINDING`, `LEASE_CLARITY_BREACH`.
- **Registration/availability predicate:** as prior stages; guards execute inside handlers before state replacement.
- **Handler:** early returns with the original `state` object on rejection (`expect(result.state).toBe(state)` in committed LAND regressions).
- **Engine mutation:** none on rejection; bounded, once-keyed mutations on success.
- **Scheduler/Night caller:** expiry and breach sweeps.
- **Persisted state and invariants:** bounded reputation, once keys, markers.
- **Observation/alert:** specific codes + `enablingTool` on most rejections; the expiry deadline hint is the exception (LL-07).
- **Ledger/NAV settlement:** no money mint on guards; `postUncoveredObligation` books real payables.
- **Exact source symbols:** `leaseIdentityConflict`, `applyLeaseClawback`, `expireNegotiationSession`, `reopenNegotiationSession`, `postUncoveredObligation`, `withoutConservationRestriction`.

## Open findings

LL-06, LL-08, LL-09, LL-10 (Medium); LL-12 (Low).

Runtime behavior was not re-probed; guard-path conclusions are source-verified.
