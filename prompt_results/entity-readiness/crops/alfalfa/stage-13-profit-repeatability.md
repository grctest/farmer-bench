# Stage 13 — Profit, invariants and repeatability

Verdict: **not verifiable**. Evidence: source-verified structure, no runtime
probe.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | full tool surface exists. |
| Reachable | not verified | no dispatcher run; static reachability only. |
| Executed | not verified | no work orders dispatched in this audit. |
| Effective | partial | cost/revenue seams exist, but realised four-cut loop blocked (AF-26-01/02). |
| Observable | pass | status/observation/ledger tools exist. |
| Settled/durable | pass (structural) | `runTick` + `assertStateInvariants`, ledger, scoring wired. |
| Repeatable | blocked | default zoned path has no regrowth; decay out of horizon. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Cost inputs: seed 17.5 lb/ac, lime, P/K, crop protection, fuel, baling, freight, insurance, custom hire | `crop-completion.ts#provisionalCropSeedCostCents`, `forage.ts#baleForage` storage cost, `machinery.ts#dieselQuoteCentsPerL`, `insurance.ts`, `contractor-capacity.ts`, `finance.ts#publishedCustomWorkOffers` | source-verified |
| Four graded cuts → receivables/inventory/NAV | `harvest-summary.ts#upsertHarvestSummary`, `marketing-contracts.ts#settleDueCollections`, `scoring.ts#scoreFarmRun` | source-verified |
| 6 t/ac × 15,000¢/t is paper gross | `alfalfa.json#yield_ceiling/#base_price`; `catalog/data/crops/README.md` above-range note | committed-artifact |
| Grade, rain, bale moisture, stand age move realised figure | `alfalfaForageQuality`, `forage.ts#baleForage`, `crop-completion-harvest.ts#settledValueFactor`, `agronomy.ts:2047` | source-verified |
| Second/third season decay to 0.65 floor | `crop-quality.ts#alfalfaStandAgeFactor` (8 %/yr, floor 0.65) — arithmetic live but out of 365-day horizon and zoned path | source-verified + source-derived |
| Perennial stand persists across year boundary | whole-field `applyHarvestFieldChanges` keeps stand; zoned `harvestZone` fallow (AF-26-01) | source-verified |
| +2 % rotation quality to following crop durable | `refinedRotationQualityFactor` in `agronomy.ts:2038`; history bounded to four seasons | source-verified |
| Guard paths fail safely | `baleForage` refusals, `finalPlantingCoverage` void, `assertStateInvariants`, `runTick` post-tick check | source-verified |
| Invariants/survival across tick/phase/year | `src/farmbench/engine/tick.ts#runTick:83-120`, `state/invariants.ts#assertStateInvariants`, `core/canonical.ts`, `persistence/snapshot-storage.ts` | source-verified |
| Scoring includes assets/liabilities | `scoring.ts#computeNav`, `#computeDetailedNav`, `#reconcileNavBreakdown`, `#forcedLiquidationNav` | source-verified |
| Fixed-seed 365-day run reaches terminal state | **not executed** — runtime behaviour not re-probed | source-verified (absence of evidence) |

## Complete trace

- **Exposed/schema**: tools listed; persona seed 1 declared but not invoked.
- **Reachable/executed**: not probed; no claim of runtime success.
- **Effective (structural)**: every cost/revenue seam has a live settlement
  consumer; grade/moisture/age are state-derived and persisted.
- **Observable (structural)**: `get_nav_breakdown`, `get_financial_report`,
  `get_harvest` status, `get_observation` publish the relevant figures.
- **Settled/durable (structural)**: `runTick` validates after each system pass,
  ledger is double-entry and balanced, canonical snapshots hash state/ledger.
- **Repeatability**: blocked by AF-26-01; economic viability cannot be
  established from the scripted reference or a single unexecuted seed.
- **Findings**: AF-26-01 (Critical), AF-26-02 (High), AF-26-06 (Medium).
  Technical support and economic viability are reported separately above.
