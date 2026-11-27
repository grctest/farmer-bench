# The malting barley settlement farmer — agentic readiness audit (v2)

This folder re-audits FarmBench from current source under one narrow lens: protein, moisture and germination specs decide contract versus feed price. The agent manages nitrogen and timing to hit spec, reads the resulting quality, claims a malting contract in spec and accepts the feed fallback out of spec, then verifies the premium and discount in posted cash. Other grains, generic corn contracts and nitrogen math itself are out of scope.

## Scope and method

- Grounded in `README.md`, `CHANGELOG.md` "Unreleased" and the non-test topic docs [[lat.md/marketing-channels#Marketing channels#Specialty contracts]], [[lat.md/crops#Crops and soil#Crop quality and rotation memory]], [[lat.md/catalog-domains#Catalog domains]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog#Tool catalog#Observation and memory]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Validity#Calibration and performance]], [[lat.md/agent-readiness]]. Excluded test/cache/plan/deferred docs.
- Traced every section-4 symbol to definition and all callers: `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:458`), `maltingContractClaimStatus` (`:416`), `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:665`), `MALTING_PREMIUM_CENTS_PER_BU`/`MALTING_FEED_DISCOUNT_CENTS_PER_BU` (`src/farmbench/engine/market-sale-paths.ts:197-198`), plus `settledLotPriceCents` (`:109`), `applyCropWorkOrderCompletion` (`crop-completion.ts:945`), `advanceStoredCropQuality` (`src/farmbench/engine/agronomy.ts:1265`) and both settlement callers (`markets-specialty.ts:1224`, `logistics.ts:1124`).
- **Runtime probe unavailable.** Three fixed-seed `bun` attempts aborted on shared-mount EIO (`error: EIO reading ".../cli/commands/<file>.ts"`) before any tool call; no result is fabricated. Findings are source-verified plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The core gap: the spec-driven price is genuinely live on the specialty and elevator paths and rejects caller marks, but `sell_spot` applies no malting premium at all, there is no seeded in-spec/out-of-spec cash counterfactual, and the committed "specialty" scenario sells generic corn.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_malting_n_guidance` exists; protein/acceptance reason absent from field/lot reads. |
| 2. Quality | [stage-2-quality.md](stage-2-quality.md) | `maltingBarleyQuality` is live at harvest, writes grade and value factor from real crop state. |
| 3. Premium constants | [stage-3-premium-constants.md](stage-3-premium-constants.md) | 150¢ premium / 40¢ feed discount reach cash on two paths, not on `sell_spot`. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Contract vs feed price is real; caller specs/discounts/prices are ignored or clamped. |
| 5. Claim status | [stage-5-claim-status.md](stage-5-claim-status.md) | Missing spec and out-of-band spec return readable rejection codes with enabling tools. |
| 6. Rotation memory | [stage-6-rotation-memory.md](stage-6-rotation-memory.md) | Quality carries forward from nitrogen/timing and nightly stored-grain aging. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Three `--seed 1` attempts EIO-blocked; no in/out-of-spec delta observed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No seeded malting artifact/counterfactual; committed scenario sells corn via `sell_spot`. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-07 with `Resolved since v1` and fix order. |

## Cross-cutting facts

- Quality chain: nitrogen/timing (`src/farmbench/engine/crop-operations.ts:261-280`) → `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:665-703`) at `src/farmbench/engine/crop-completion.ts:945` → `grade: 'malting'|'feed'` and `valueFactor` → `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-194`). [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
- Settlement chain: `MALTING_PREMIUM_CENTS_PER_BU = 150` / `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` (`market-sale-paths.ts:197-198`) → `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:458-480`) called by `src/farmbench/tools/registry/markets-specialty.ts:1224` and `src/farmbench/tools/registry/logistics.ts:1124-1138` → `postSpecialtySettlement` (`markets-specialty.ts:1367-1402`) posts cash.
- Claim gate: `maltingContractClaimStatus` (`specialty-contracts.ts:416-455`) requires protein ∈ [9,12.5], moisture ≤ 13.5, germination ≥ 95, and the live caller requires a persisted harvest report plus `lot.grade === 'malting'` and `cumulativeQuality >= 0.75` (`markets-specialty.ts:1132-1166`).
- `sell_spot` (`src/farmbench/tools/registry/markets.ts`) uses `settledLotPriceCents` with no MALTING constant, so a malting-grade lot sold there forfeits the 150¢/bu premium.
- `docs/reference/scripted-year-baseline.json:145-173` labels `specialty_ip_malting_sale` core but calls `get_malting_n_guidance` then `sell_spot` for `crop: 'corn'` (`src/farmbench/runner/scripted.ts:1089-1100`).
