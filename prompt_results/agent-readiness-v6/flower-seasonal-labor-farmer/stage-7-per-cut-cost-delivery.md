# Stage 7 — Per-cut cost and delivery commitments

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: combine cut counts with `hiringCostCents`, wage bands, onboarding hours, and `directCapacityRemaining`/`get_market_standing`; each cut carries a real labour charge, florist delivery windows bind standing, and a short crew produces an actionable alert rather than a silent miss.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | harvest, standing, market tools | source-verified |
| Reachable | Yes | flower harvest at flowering (`flowerHarvestReady`, `src/farmbench/engine/flower-contract.ts:130`) | source-verified |
| Executed | Yes | `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:1368`) posts cut labour | source-verified |
| Effective | Partially | labour charge is real but **not** skill-scaled (`1591-1626`; see the stage-4 correction), and no delivery slot is bound to a crew | source-verified |
| Observable/recoverable | Partially | delivery slots and priced shortfall exist in the florist programme terms, but no crew-linked miss alert | source-verified |
| Settled/durable | Yes | `directCapacityRemaining` (`src/farmbench/engine/direct-channels.ts:115`) and `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:148`) settle deliveries | source-verified |
| Repeatable/economical | Yes | each cut posts separately | source-verified |

## Stage trace

- Tool/action: harvest, standing duty, direct sale, specialty delivery.
- Handler: `applyFlowerHarvestCompletion`; `setStandingDuty`; direct-channel settlement.
- Engine mutation: cut labour ledger (`Flower cut labour (<order>)`, `crop-completion.ts:1612`), inventory lot, buyer standing.
- Scheduler/Night: `runScheduler`; hand-harvest requirement `handHarvestLabourRequirementForCrop` (`src/farmbench/engine/scheduler/capacity.ts:201`).
- Persisted state/invariants: labour/payroll, standing duties.
- Observation/alert: `crewPayRampProjection`; `domainObservationAlerts`.
- Ledger/NAV: labour debit / cash credit (`crop-completion.ts:1609-1625`).

## Findings

- **FL-02 (Medium):** there is no flower-specific cutting task or per-stem/per-bunch labour rate. The cut labour uses the generic provisional hand-harvest rate for the crop (`handHarvestLabourRequirementForCrop`), so per-cut cost is not tied to a named cutting crew or a stem rate. The charge is real (SL-04 resolved) but the cost basis is provisional and generic.
- **FL-01** also applies here: with `setStandingDuty` limited to care tasks (`workforce.ts:310`), a florist delivery window cannot bind a crew, so a short crew cannot produce a crew-linked delivery-miss alert.

**Result: partially functional.**
