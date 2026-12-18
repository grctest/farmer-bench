# Stage 12 — Economics, invariants and repeatability

**Verdict: Partial (Low LL-11, LL-13; High LL-01 economic distortion).** The bookkeeping is single-writer, once-keyed and invariant-checked, and a second lease cycle is structurally supported. Economic viability of the landlord relationship is **not** established: source arithmetic shows the negotiated path is re-priced, and no fixed-seed run was performed.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, lease/negotiation tools all public. |
| Reachable | Pass | No hidden state required for the standard opening lease. |
| Executed | Pass | `runTick` runs systems then `assertStateInvariants` (`tick.ts:102-118`); Night finance composer posts rent/clawback/crop-share. |
| Effective | Partial | Ledger balances; but negotiated rent is silently re-priced to the catalog maximum (LL-01). |
| Observable and recoverable | Pass | Ledger/NAV breakdowns and notices; recovery tools for lapsed sessions and missed notice. |
| Settled and durable | Pass | Once keys and markers survive tick/year; scores bounded; leases persist. |
| Repeatable and economical | Partial | Repeatable structurally; economic result not verified from source alone and distorted on the negotiated path. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rent/clawback/crop-share post once | once keys in `obligations-night.ts:412-477`, `lease-engine.ts:1742-1745`, `settleDueCropShare` removes schedule | source-verified |
| NAV and `scoreFarmRun` include standing | `scoring.ts:655-660, 733-754, 1291-1313` | source-verified |
| Invariants survive next tick/year | `runTick` asserts each tick (`tick.ts:109-118`); `assertStateInvariants` lease checks (`invariants.ts:1418-1477`) | source-verified |
| Second lease cycle supported | `nextLeaseSequenceId` high-water ids, `leaseIdentityConflict` rejects duplicates, renewal sets next-year notice/renewal indices (`lease-engine.ts:1650-1665`) | source-verified |
| Guard paths fail safely | early returns with original state; no cash mint | source-verified |
| **No lessor-record invariant** | `assertLeaseRentObligations` does not check reputation key existence (LL-11) | source-verified |
| **No vanished-unpaid-obligation invariant** | invariant checks installments sum only (LL-13) | source-verified |
| No runtime economic proof | no dispatcher probe authorized; committed reference artifacts are dated | source-verified |

## Complete trace

- **Public tool/action and schema:** bookkeeping/repeatability surfaces above.
- **Registration/availability predicate:** n/a for engine authorities; tools as prior stages.
- **Handler / engine mutation:** ledger postings, reputation deltas, lease rent updates.
- **Scheduler/Night caller:** `createFinanceSystem`, `advanceFinancialLifecycles`, `runTick`.
- **Persisted state and invariants:** ledger, reputation, leases, land, negotiated sessions; `assertLedgerBalanced`, `assertReputation`, lease checks.
- **Observation/alert:** `get_nav_breakdown`, notices, deadlines.
- **Ledger/NAV settlement:** `postLedgerEntry` balanced postings; holding NAV includes `landlordStandingCents`, forced basis haircut 0 for book-only overlay.
- **Exact source symbols:** `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `assertStateInvariants`, `scoreFarmRun`, `computeNav`, `nextLeaseSequenceId`, `leaseIdentityConflict`.

## Assessment

Technical support is **Partially functional**: the settlement/invariant machinery is present and robust. Economic viability is **not verifiable** here; the negotiated-lease defect (LL-01) means a source-only audit cannot assert that the agent's landlord strategy settles at the agreed terms. No single-seed profitability claim is made.

## Open findings

LL-01 (High, economic distortion), LL-11 (Low), LL-13 (Low).

Runtime behavior was not re-probed.
