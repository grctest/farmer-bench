# Stage 6: Observation and alerts

**Verdict: PARTIAL.** Milltown and the donation rules are visible through `get_community`, and complaint alerts name the response tool, but the observation tail exposes only the average community band plus a possibly stale reputation graph.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Status tool discloses town | PASS | `get_community` per-neighbour record (`src/farmbench/engine/community.ts:549-565`) |
| Donation rules disclosed | PASS | `donationRules.kinds` and `townMaxDistanceKm` (`src/farmbench/engine/community.ts:534-537`) |
| Intake window disclosed | PASS | `intake.dailyCapUnits/remainingUnits/resetDay` (`:539-547`) |
| Observation tail per-neighbour band | PARTIAL (corrected) | `communityObservationBlock` returns only average/band/chain/counts (`:1239-1266`), wired at `src/farmbench/engine/observe-views.ts:1619`; the same tail already lists per-neighbour `standing` (`:1626-1638`, band missing); reputation list is score/band only (`:3699-3708`) |
| Alert names next tool | PASS | `communityAlerts` → `respond_to_complaint` (`src/farmbench/engine/community.ts:1471-1502`) |

## Trace

- Public tools: `get_community`, `get_reputation`, `get_drift_risk`, observation tail.
- Handler: `communityReport` (`src/farmbench/engine/community.ts:476-567`); `communityObservationBlock` (`:1239-1266`).
- Engine mutation: none.
- Persisted state: as stage 5.
- Observation / alert: as matrix.
- Ledger / NAV: none.

## Note

See NT-04 and NT-01.
