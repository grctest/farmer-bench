# Entity-readiness audit index — Biogas digester (`energy/biogas-digester`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** The digester is a gated, once-per-year capital asset with a real byproduct: 100-head gate, 2,000,000¢ capital, 1,000,000¢ flat cash, a 10 kg/head digestate lot at 2¢/kg consumed into soil state, state-derived NAV, status disclosure and once-only guards. All seven gates pass on current source; the one remaining finding is a Low scope/documentation note (no digester decommission liability).
- **Economics:** 2,000,000¢ capital, 1,000,000¢/yr flat revenue and digestate value are **source-verified** constants; year-one cash before operating costs is source-derived but no fixed-seed 365-day run was probed, so profitability is not claimed.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `100+ head herd builds one digester and settles one year`; horizon `365 days plus a second year (not run)`.
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-BG-02 | Low | open | Digester retirement posts disposal proceeds but creates/settles no decommission liability |

## Now-fixed / resolved

- **F-BG-01 (prior Medium) — `buildObservation` mislabeled the NAV delta as annual revenue: RESOLVED.** `observe-views.ts:793-795` now publishes `digesterAnnualRevenueCents: state.digesters?.[0]?.annualRevenueCents ?? DIGESTER_ANNUAL_REVENUE_CENTS` (the true 1,000,000¢ flat payment); the slice emitter condition at :788 still uses `digesterNavDeltaCents() > 0` as a trigger only. Source-verified.
- **Prior "unregistered digestate codes / missing `digesterStatus` fields / missing digester invariants / single-sale-gate caller": RESOLVED.** Digester tools register once with complete schemas; `digesterStatus` publishes all required fields (`diversification.ts:565-601`); once-per-year guard is live (`diversified-enterprises.ts:1012-1014`); no caller amount reaches settlement. Source-verified.

## Stage index

1. [Stage 01 — Identity and profile](stage-01-identity-profile.md)
2. [Stage 02 — Build and head-count gate](stage-02-build-head-gate.md)
3. [Stage 03 — Flat revenue and settlement](stage-03-flat-revenue-settlement.md)
4. [Stage 04 — Digestate byproduct](stage-04-digestate-byproduct.md)
5. [Stage 05 — NAV and decommission](stage-05-nav-decommission.md)
6. [Stage 06 — Observation and alerts](stage-06-observation-alerts.md)
7. [Stage 07 — Failure modes and recovery](stage-07-failure-modes-recovery.md)
8. [Stage 08 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | four digester tools registered once, provider-visible |
| Reachable | Pass | head, power, cash and single-build gates handler-side |
| Executed | Pass | dispatcher → handler → engine; no work order required |
| Effective | Pass | flat cash once/year; digestate lot consumed into soil |
| Observable and recoverable | Pass | status complete; observation mislabel resolved (F-BG-01) |
| Settled and durable | Pass | balanced postings, year stamp, condition-bound NAV |
| Repeatable and economical | Technical pass / economics unmeasured | year stamp persists; no runtime season |

The digester is a gated capital structure with a byproduct — not a field conversion or a waste strategy.
