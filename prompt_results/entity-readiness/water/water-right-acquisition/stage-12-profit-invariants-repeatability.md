# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day season be reconciled through right purchase, per-event volume × tariff, stage-weighted yield and every feasibility rejection, and repeated to prove expiry/drought/burst persistence and safe guards?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Partial (WRA-01) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence Matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Right expiry, drought and burst state are persisted and recomputed from state | `water-rights.ts#ensureFieldWater` (202-207), `#droughtSeverityForState` (310-319), `#burstActive` (1088-1096) | source-verified | confirmed |
| Rejections leave state untouched and name an enabling tool | stage 3 evidence | source-verified | confirmed |
| Energy at published rates is negligible (well ≈33¢/ML, surface ≈15¢/ML) | `water-rights.ts#irrigationEnergyKwh` (793-806), `#irrigationEnergyCostCents` (812-829) | source-verified arithmetic | calibration note |
| Re-purchase can reset usage mid-season | `#acquireWaterRight` (264-272) | source-verified | **WRA-02** |
| Profit is not established: no fixed-seed run | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, opening scenario, 40/120-acre field, buy one right, irrigate through a peak stage, attempt each rejection, renew before expiry, second season. Source shows state persistence and guards; no runtime evidence was produced.

## Gaps

- Runtime **not re-probed**; economics unproven; expiry is not observable (WRA-01).
