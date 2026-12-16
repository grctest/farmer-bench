# Findings and fixes

## MN-01 — Medium — Copper attribution cap leaves tier-dependent sale gates and no persisted group withdrawal
- **Owner:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (781), `#COPPER_DOSING_PER_HEAD_CAP` (100, line 105), `#copperAttributionDisclosure`; gate consumers `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Evidence (source-verified):** only `min(head, 100)` animals are stamped. Above the cap, `attributionCapped` and `attributionDisclosure` publish a clamped group withdrawal, but `CopperPoisoningOutcome.treatment` is documented as present only without individuals, so with individual detail no herd-level treatment/withdrawal record exists for the gate to read. The gate therefore sees per-head stamps at cohort/individual tiers and herd-level decay at herd tier.
- **Impact:** a large flock can have a weaker sale block than its actual exposure, and the published group withdrawal is advisory only.
- **Fix:** whenever `capped` is true, write one herd-level group treatment record with the full 28-day withdrawal (and reuse the existing once key), make `livestockSaleGate` treat it as a herd-wide block, and keep per-head stamps as attribution detail. Return the same `attributionCapped` code at every tier.
- **Positive regression:** 150-head sheep flock dosed with `mineral-mix` → every live/product outlet is blocked at herd, cohort and individual detail for 28 days; after that all clear.
- **Negative regression:** 40-head flock → per-head stamps only, no group record, no cap flag.

## Resolved / not reproduced (re-verified)
- Caller-forged deficiency flags: `setMineralDeficiencies` validates against a published set and `mineralStatus`/`mineralBalanceReport` derive from persisted flags.
- Hazard helpers have live callers: `feedHazardTrigger` (via `feedHazard`), `assessFeedHazard` (feed handler), `feedHazardHealthFactor` (Night tick).
