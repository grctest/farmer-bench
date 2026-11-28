# Stage 9 — Profit, invariants and repeatability

States what source arithmetic can and cannot establish for the four-line season.

| Claim | Evidence | Class |
|---|---|---|
| Source-derived cost stack | capital `capitalCents` (`postharvest.ts:36-92`), labour `POSTHARVEST_LABOUR_CENTS_PER_MINUTE=30` (`:162`), energy `energyCentsPerKg` (`:450`), trim `trimLossPct` (`:455`), premium `valuePremiumPct` (`:461-464`) | source-verified |
| Sale side | register price (`value-added-processing.ts:195-203`) + grade-adjusted quote (`market-sale-paths.ts:205-290`) | source-verified |
| Persistence across tick | `processedKg` pruned to ≤3 day keys (`:262-289`); `gradedSpoiled` survives Night; structures counted once in `computeNav` | source-verified |
| Second season | line state is stored on `extendedSystems.postharvest.lines` and structures persist; no per-year reset of lines | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher probe authorized; PH-01 means NAV includes an unposted premium | not verified |

**Trace (source-only):** build line → process lots across days → `advancePostharvestNight` → sell via `sell_direct` → `computeNav`. Technical support is partial (PH-01/02/03); economic viability is **not verifiable** and cannot be inferred from a reference script or one seed.
**Verdict:** NOT VERIFIABLE.
