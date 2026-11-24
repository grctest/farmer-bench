# Stage 1 — Orientation (v4)

**Works.** `get_welfare_report` is live and exposes score, band, `meetsMinimumStandard` and `premiumMultiplier` (`src/farmbench/tools/registry/animal-care.ts:525`, report shape at `engine/livestock-welfare.ts:151-164`). Component maxima and `WELFARE_MINIMUM_STANDARD = 50` are defined at `engine/livestock-welfare.ts:17-23,90-149`. Care ages and neglect flags remain readable via `get_herd_status`.

**Still broken (WP-07).** `buildObservation` publishes `HerdCareObservation` due reasons (`engine/observe.ts:312`) but no welfare score/band/premium/eligibility; the only disease field in observation views is `quarantined` (`observe-views.ts:1605`). An agent that does not call `get_welfare_report` cannot see where it stands against the premium floor.

**Fix.** Add welfare score/band/multiplier/eligibility to `HerdCareObservation`; include low-health and reserve-empty herds that have no ledger. Source-verified, runtime not re-probed.
