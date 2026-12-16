# Stage 2: One-shot credit

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | No tool; Night/engine settlement | `src/farmbench/engine/strip-trials.ts:333` calls `settleSoilTestNitrateCredits` |
| Reachable | Field has a result-available, unsettled test | `soil-test.ts:528-578` |
| Executed | Applies `min(creditedKgHa, measuredKgHa − soil.nitrateNitrogenKgHa)` through `applyNutrientFlux` | `soil-test.ts:546-563` |
| Effective | Stamps `nitrateCreditSettlement` on the test | `soil-test.ts:565-571` |
| Observable | Stamp is persisted on the record | `lat.md/state-seams.md#Field and records` |
| Settled | No cash; soil pool only | same |
| Repeatable | A second settlement skips the stamped test | `soil-test.ts:540-545` |

## Trace and notes

- **F-01 (High):** the credit tops the soil pool up to the *measured* nitrate (`measuredKgHa − soil.nitrateNitrogenKgHa`), but the measurement was taken from that pool, so the same nitrate can be both the existing pool and the newly applied credit. The prompt's F1.
- **F-02 (Medium):** the settlement stamp is checked only inside `settleSoilTestNitrateCredits`; `soilTestNitrateCredit` itself ignores it, so a settled test still yields a credit to advice and recommendations (stage 3).
- Freshness at settlement uses `activeGrowingConditions = field.cropStand !== undefined` (`soil-test.ts:549`).

Findings: F-01, F-02.
