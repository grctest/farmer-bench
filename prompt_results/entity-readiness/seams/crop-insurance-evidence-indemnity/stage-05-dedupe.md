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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **dedupe**, the current source is fully functional at the source-wiring level: `engine/insurance-engine.ts#indemnityCentsFromPolicy`, `engine/finance/insurance-night.ts`, `engine/events.ts#activeHazardCount/#compoundLossFactor`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
