# Verification record — flower enterprise budget

## Scope performed

- Read all non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; focus docs `enterprise-economics.md`, `finance.md`, `scoring.md`, `invariants.md`, `marketing-channels.md`, `events-markets.md`, `crop-operations.md`, `crops.md`, `machinery-labor.md`, `scheduler.md`, `state-model.md`, `state-seams.md`, `finance-night.md`, `plan-prompts.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `flowers.md`.
- Source verified: `catalog/economics.ts`, `catalog/crops.ts`, `catalog/data/crops/cut_flowers.json`, `catalog/data/crops/sunflower_flowers.json`, `catalog/data/markets/markets.json`, `engine/flower-contract.ts`, `engine/flower-quality.ts`, `engine/crop-completion.ts`, `engine/crop-valuation.ts`, `engine/market-sale-paths.ts`, `engine/grade-discounts.ts`, `engine/market-system.ts`, `engine/elevator.ts`, `engine/timing-curves.ts`, `engine/labor-system.ts`, `engine/labor.ts`, `engine/equipment-acquisition.ts`, `engine/value-added-processing.ts`, `engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`, `engine/scoring-nav-helpers.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/tick.ts`, `engine/state/invariants.ts`, `tools/registry/storage.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry/quotes.ts`, `tools/registry/observability.ts`.

## Not performed

- No `bun test`, no full check chain, no live provider, no dispatcher probe, no `lat` semantic search (no key). No claim is **runtime-probed**.

## Evidence ledger

| Class | Use |
|---|---|
| S | All stage traces and FBE-01…05 |
| CA | Design-doc context for cut lifecycle, grade discounts, Night passes, NAV bases |
| R | 0 |
| H | 0 |

## Symbol status (prompt-cited)

| Symbol | Status |
|---|---|
| `cropEconomicIndicators`, `grossRevenueCentsPerAcre`, `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre`, `provenanceGaps` | `catalog/economics.ts:167,61,89,123,203` — present, crop-generic, paper indicators (S) |
| `settledLotPriceCents`, `GRADE_DISCOUNTS`, `CONTRACT_FALLBACK_FACTOR` | `market-sale-paths.ts:205,128`; `timing-curves.ts:1036` — live (S) |
| `buildSettlementTicket` | `engine/elevator.ts` — live (S) |
| `dailyLaborCycle`, `settleWorkerPay`, `ownerLaborCostCents`, `leaseMachineCostCents` | present/live, generic — not flower-wired (S/CA) |
| `processValueAddedBatch`, `advanceInfrastructureNight`, `hold_flowers` | present/live — no flower cost posting (S) |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE` | `lender.ts:661,679`; live at `market-channels.ts:593` (S) |
| `computeNav`, `computeDetailedNav`, `scoreFarmRun`, `terminalNavAssessment`, `navAssetTotalCents`, `navLiabilityTotalCents`, `terminalNavCents` | present/live (S) |
| `buildObservation`, `runTick`, `assertStateInvariants` | present/live; no flower margin in observation (S) |

## Conclusion

Technical support: **Partially functional** (the flower enterprise loop exists; its budget instrument and observation do not). Economic viability: **Not verifiable (source-only)**. The prompt's "no flower enterprise" premise is stale; FBE-01 records that with source citations. No runtime success claimed.
