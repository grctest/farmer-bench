# Stage 7 — Observation and alerts (collateral and lien)

Verdict: **partial** — specific codes and enabling tools are published, but `get_lender_status` exposes no per-asset pledge/lien status and the covenant days are not named deadlines. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `get_lender_status` returns base/covenants/termLoans/defaultedLoanId | source-verified | `finance.ts:1040-1080` | pass |
| `SALE_REQUIRES_LIEN_RELEASE → release_lien` | source-verified | `observe-alerts.ts:2015` | pass |
| `buildObservation` validates enabling tools | source-verified | `observe.ts:338-341` | pass |
| Per-asset pledge/lien status in a read tool | source-verified | no read tool enumerates pledge/release markers | **fail (F-16)** |
| Covenant/line days in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_lender_status`, `get_programs`, `get_observation`.
- **Registration/availability:** phase `*`.
- **Handler:** `getLenderStatusTool`, `buildObservation`, `namedDeadlines`.
- **Engine mutation:** none on the read.
- **Scheduler/Night:** night covenant checks reflected in status.
- **Persisted state/invariants:** markers in `programsState.applications` readable via `get_programs`.
- **Observation/alert:** enabling tools for rejection codes; no direct "which assets are pledged" readout.
- **Ledger/NAV:** no divergence.
- **Fix refs:** F-16, F-09.
