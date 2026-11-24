# Stage 1 — Orientation (v4)

**Improved (HW-7 partial).** `get_herd_status` now exposes `conditionScore`, `bcsTrend`, housing grade/welfare points, drench resistance/last product, reserves and actionable alerts (`tools/registry/foundation.ts:223-318`); its description names these views (`:91`).

**Still broken.** `avgWeightKg` and fridge temperature/excursions are absent before a weigh, and `buildObservation` does not publish them either. An agent cannot see what a muster would learn about weight or cold-chain state until after booking a session. **Fix:** add estimated weight and fridge summary to both reads. Source-verified, runtime not re-probed.
