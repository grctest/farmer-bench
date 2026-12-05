# 75 — Mineral-and-copper-safety farmer: audit index

Overall verdict (source-traced, runtime NOT re-probed): **Partially functional**

| Axis | Result |
|---|---|
| Technical support | Partially functional — mineral balancing, copper assessment/consequence and withdrawal gating are live and state-derived, but the 100-head attribution cap still yields detail-tier-dependent sale outcomes (MN-01, still open in effect), copper can be dosed twice/thrice across the minerals/feed/Night paths (MN-02/03), and clean mineral consumption posts no ledger entry (MN-04). |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; mineral purchases, vet bills and deaths are priced in source, but no persona profit exists to check. Generic reference seeds are unprofitable (committed-artifact). |

Post-remediation notes re-checked in source: caller-forged deficiency flags are refuted as an open issue (handler derives flags from state — MN-03 stage doc, not re-reported as forgery); feed-hazard helpers have live tick/tool callers (confirmed). MN-01 update: the gate **now has** `attributionCapped` (field added), so the prompt's literal "no field" wording is stale — the remaining defect is forwarding + detail-tier divergence, detailed in findings.

## Stages
- [1 Orientation](1-orientation.md) — Partially functional
- [2 Balancing](2-balancing.md) — Partially functional
- [3 Deficiency evidence](3-deficiency-evidence.md) — Functional (source-traced), stale readout text
- [4 Copper assessment and consequence](4-copper-assessment-consequence.md) — Partially functional
- [5 Withdrawal and sale gates](5-withdrawal-sale-gates.md) — Partially functional (MN-01)
- [6 Hazard and condition interplay](6-hazard-condition-interplay.md) — Partially functional
- [7 Cost, profit, and repeatability](7-cost-profit-repeatability.md) — Not verifiable (economics)

## Findings
[findings-and-fixes.md](findings-and-fixes.md): MN-01 Medium still-open (attribution), MN-02 Medium (cross-path double dose), MN-03 Medium (Night parallel hazard penalty), MN-04 Medium (no consumption ledger), MN-05 Low (fixed +0.5 health per dose call), MN-06 Low (orientation defaults/stale basis), MN-07 Low (two copper-risk surfaces), MN-08 Low (observation copper false product + group-only withdrawal).

## Verification
[verification.md](verification.md). No tests/checks run; nothing outside this folder modified.
