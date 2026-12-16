# Gate 7 — Recoverable at real cost (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- Re-seed: paid, only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Re-cut / re-condition: public work-order and storage actions; each cut lot is graded independently, and a rain-damaged bale cannot be fully restored.
- Divert/terminate: `terminate_intercrop` covers alfalfa (`COVER_TERMINATION_CROP_IDS`, `src/farmbench/tools/registry-work-orders.ts`), banking the cover N credit and residue once.
- Refused lots: shared disposal fallback.
- Stand value is capped by age and establishment cost (`perennialStandValueCents`, `src/farmbench/engine/crop-valuation.ts:70`), so recovery cannot compound NAV.

Evidence: source-verified.
