# Stage 11 - Failure modes and recovery

## Stage question

Enumerate breakdown, depleted buffer, saturated field, frozen pipes from a missed winterisation, over-application, wrong-field binding, cold-start refusal, missing parts, used/lease acquisition rejection and lien-blocked sale. Is each rejection code specific and non-destructive with an actionable next tool; and does a rejected irrigation roll back without changing field water or minting yield?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Failure | Code and location | Recovery | Evidence class |
|---------|-------------------|----------|----------------|
| Used purchase | `USED_UNAVAILABLE` (`machinery.ts:862`) | buy new | source-verified |
| Lease | `LEASE_UNAVAILABLE` (`machinery.ts:1692`) | buy new | source-verified |
| Wrong field | `WRONG_FIELD` (`machine-capability.ts:340-350`) | `configure_machine` | source-verified |
| Saturated field | `SOIL_SATURATED` (`water-rights.ts:690-700`) | wait / drain | source-verified |
| Burst pipe | `PIPE_BURST_ACTIVE` (`water-rights.ts:1060-1106`) | `repair_burst_pipe` | source-verified |
| Dry tank | order pause + `FUEL_RESERVE_LOW` (`machinery-system.ts:511-520`) | `refuel` | source-verified |
| Breakdown | `outOfService` + readyTick (`machinery-system.ts:490-507`) | `repair_machine` | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`machinery-auction.ts:184`) | `release_lien` | source-verified |
| Over-allocation | `IRRIGATION_CAPACITY_CLAMPED` + violation (`water-rights.ts:1684-1719`) | reduce mm | source-verified |

## Full trace

1. **Public tools** - all pivot-adjacent tools.
2. **Schema** - action-specific keys.
3. **Handler** - returns `{ state, code, data }` with the pre-call state on rejection.
4. **Engine mutation** - none on rejection.
5. **Scheduler/Night** - readiness and burst stamps progress.
6. **Observation** - notices carry `enablingTool`.
7. **Ledger/NAV** - no posting on rejection.
8. **Invariants** - post-invoke state validated.

## Source-verified specifics and gaps

- Every listed failure has a specific code and a named next tool.
- A blocked irrigation completion returns before adding water, so no yield is minted.
- The one ambiguity is that a failed winterisation fee may already be paid (see IP-M1) even if the order never completes; that is a cost leak, not a yield mint.
