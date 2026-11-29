# Stage 5 — Dedupe

Verifies prevented-planting and crop-loss claims share one per-event key and cannot double-pay.

| Claim | Evidence | Class |
|---|---|---|
| Per-event key | `engine/insurance-engine.ts#preventedPlantingClaimKey:339-345` builds `pp_claim:<policy>:<event>:<year>` | source-verified |
| Night consumes the scheduled item once | `settleDuePreventedPlanting:352-389` filters due items and removes each paid item from `state.scheduled` | source-verified |
| Crop loss year-stamped | `reportCropLossNotice` sets `claimYearIndex`; readiness requires equality with the settlement year (`:739`) | source-verified |
| Settled policy cannot re-report | `:690-692` throws when `policy.settledYear === yearIndex` | source-verified |
| Invariant guards payout without claim | `invariants-insurance.ts:98` requires notice+documents+claim year for `settledCents > 0` | source-verified |
| NAV reconciliation | `computeNav` reads cash from the ledger; `lat.md/scoring.md` pins cash/ledger parity | source-verified, committed-artifact |

**Trace:** claim filing → per-event key → Night scheduled payment → removal → invariant → NAV.
**Verdict:** PASS.
