# Stage 7 — Profit and repeatability

**Stage verdict:** **Partially functional for technical support; economic viability not verified.** One clean enroll → honour → terminate/expire path is fully wired in source and settles cash once. Repeatability within a year is correctly blocked (cycle guard), and annual re-enrollment across years is allowed. No runtime probe was run, so no claim of 365-day terminal success is made.

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Payment recognized once in cash, not as receivable | `enrollLandEnterprise` posts one balanced entry with once-key `land-payment:<id>` and recomputes cash from ledger | source-verified |
| `landEnterpriseNavBucket` has a live caller | `src/farmbench/engine/scoring.ts#collectRawSums` line 824 `landEnterpriseNavBucket(state).valueCents` | source-verified |
| NAV memo bucket excluded from totals | `assembleNav` lines 947-1002: `landEnterpriseReceivable = apply(sums.landEnterprise, 'landEnterprise')` appears in `breakdown` but not in `total`; comment lines 1004-1007 says it and audit buckets stay outside `total`, `navAssetTotalCents`, `navLiabilityTotalCents` | source-verified |
| Docs agree with exclusion | `lat.md/scoring.md` lines 13 and 41; `lat.md/validity-evidence.md` line 23 ("memo bucket ... excluded from the NAV total") | source-verified doc |
| Prior F1 "claims folded into NAV at par" | current scoring.md says the opposite; historical lead resolved | historical → resolved |
| Cross-tick / cross-year durability | `advanceLandEnterpriseNight` in events system (`events.ts:1234`); `sweepExpiredLandEnterprises` on Night and on next enroll; invariants re-run via `assertStateInvariants` → `assertLandEnterpriseState` | source-verified |
| Full 365-day terminal state reachable without harness fault | not re-probed; no runtime evidence | not verified |
| Committed reference seeds unprofitable | seed 1/2/3 profit −23,045,970 / −27,508,202 / −16,597,981 c | committed-artifact |

## Complete trace

- **Public tool / action and exact schema:** `enroll_land_enterprise`/`terminate_land_enterprise`/`honour_land_enterprise_duty`/`get_land_enterprise_status` (stages 02-05). `get_nav_breakdown` exposes the memo bucket via `src/farmbench/tools/registry/observability.ts` lines 1420 and 1430 (`landEnterpriseReceivable`, `landEnterpriseReceivableCents`).
- **Registration and availability predicate:** all land-enterprise tools admitted without prerequisites; NAV read tools phase `'*'`.
- **Handler / engine mutation:** synchronous cash posting at enrollment, zero-cash duty honour, clawback at termination or Night breach.
- **Scheduler / Night caller:** events system Night pass (breach/expiry) and standard agronomy/work-order systems for the rest of the farm.
- **Persisted state and invariants:** ledger, `finance.cashCents`, `extendedSystems.landEnterprises`, `programsState.funds.land_enrollment_seq`, field seams, notices; `assertLedgerBalanced`, `assertStateInvariants`, `assertLandEnterpriseState`.
- **Observation / alert:** status view, observation `landEnterprise` block, alerts, clawback previews.
- **Ledger / NAV settlement:** one posting per enrollment; payment is cash; `landEnterpriseReceivable` memo bucket is haircut `par` in both bases (`scoring.ts` lines 1077/1106) but excluded from total and asset/liability totals; `computeDetailedNav`/`reconcileNavBreakdown` therefore do not double count.
- **Exact source symbols:** `land-enterprises.ts#landEnterpriseNavBucket`, `#LAND_ENTERPRISE_NAV_HAIRCUT_KEY`, `scoring.ts#collectRawSums`, `#assembleNav`, `#computeDetailedNav`, `#navAssetTotalCents`, `#navLiabilityTotalCents`, `runner/results.ts` NavBreakdownSchema optional `landEnterpriseReceivable`.

## Checks

- **Cash/NAV recognize payment once:** pass — source-verified single posting and memo-only NAV bucket.
- **Repeatability within a year:** correctly refused (cycle guard); this is the resolution of the historical Critical, not an open defect.
- **Annual re-enrollment:** pass across year boundary via sweep + cycle keyed to `enrolledYearIndex`.
- **Guard paths fail safely:** pass — unknown/expired/duplicate/over-cap/over-acre all return specific non-destructive codes with the original state.
- **Persistence across a tick:** structurally pass — seams are persisted and revalidated; events Night pass and invariant hub have live callers.
- **Technical support vs economic viability:** technical support is partial (F-02); economic viability is not demonstrated by source and committed reference seeds are unprofitable. Neither generic reference profitability nor any single seed establishes this persona's profitability.
- **Runtime probe:** skipped by operator instruction; **no runtime success is claimed anywhere in this report.**
