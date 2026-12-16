# Stage 8 — NAV and asset treatment (flower enterprise)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Cooler counted once | Registered infrastructure asset; `computeNav` counts `infrastructureAssetNavCents` once (prompt FBE-05 resolved) | Pass |
| Inventory counted once | Flower lots are inventory; sold bunches leave inventory in the same settlement | Pass |
| No asset + proceeds double count | The cooler is an asset; its postings are cash expenses. The budget's cooler *cost line* is a separate P&L projection, but it re-expenses the capital (FBE-C) | Partial (FBE-C) |
| Receivables | Florist settlement is same-day cash; deferred channels use the shared receivable path | Pass |
| NAV reconciliation | `computeNav`/`computeDetailedNav`, `navAssetTotalCents`/`navLiabilityTotalCents`, `terminalNavAssessment` | Pass |

Trace: `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/state/nav.ts#terminalNavCents`. No new finding beyond FBE-C.
