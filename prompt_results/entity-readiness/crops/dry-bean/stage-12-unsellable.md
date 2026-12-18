# Stage 12 — Unsellable and failed output

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Refusal codes, disposal and enabling tools returned by sale outlets and observations. |
| Reachable | pass | A wet/sample/split/FM lot reaches the refusal branch without special state. |
| Executed | pass | `cropQualityRefusal` → `settledLotPriceCents` → `refusedSaleDisposal`. |
| Effective | pass | Refused lot pays zero; re-drying/recondition/re-grade paths exist. |
| Observable/recoverable | pass | Specific codes, persisted `refusalReason`, disposal path, no silent cash. |
| Settled/durable | pass | No cash mint; lot retained/regraded; invariants hold. |
| Repeatable/economical | pass (source) | Recovery paths reusable; guard paths fail safely. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `sell_spot`, forward/limit/feed/donation/insurance/collateral outlets, dryer/bin tools | `tools/registry/markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `storage.ts` | source-verified |
| Registration/availability | inventory + market/domain predicates | `tools/registry.ts:1054–1088` | source-verified |
| Handler | `cropQualityRefusal` for dry_bean; `settledLotPriceCents` refusal branch; `refusedSaleDisposal` | `crop-quality.ts:2309–2364`; `market-sale-paths.ts:476,526,576–604,242` | source-verified |
| Engine mutation | zero-price refusal, disposal cost posted, `refusalReason` persisted on lot | `market-sale-paths.ts#withPersistedRefusalReason:100`, `#refusedSaleDisposal:242` | source-verified |
| Scheduler/Night caller | Night regrade can clear/refresh quality state | `market-system.ts:248`; `crop-quality.ts#grainGradeAfterStorageDays:2838` | source-verified |
| Persisted state/invariants | lot refusal stamp and quality persist; double-sale guarded by income stamp | `invariants.ts:127`; `market-sale-paths.ts#strawIncomeAlreadyPosted:253` | source-verified |
| Observation/alert | `CROP_QUALITY_REFUSED`, `no_contract`, `UNSELLABLE_CROP`, enabling tools (`sign_forward_contract`, dryer) | `market-sale-paths.ts:108–163,242–247`; `observability.ts:1974–1978` | source-verified |
| Ledger/NAV settlement | refused lot pays 0; only the disposal cost is posted; NAV keeps residual lot value | `market-sale-paths.ts:593–604`; `scoring.ts:771–773` | source-verified |
| Exact symbols | `cropQualityRefusal`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `assertStateInvariants`, `refusedSaleDisposal` | `crop-quality.ts:2309,1330(drying),2838`; `timing-curves.ts:1102,1111`; `invariants.ts:127`; `market-sale-paths.ts:242` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Severe-moisture (>22%), sample on mycotoxin suspicion, splits/FM dock/refusal | `crop-quality.ts#cropQualityRefusal:2339–2363`, `#DRY_BEAN_SEVERE_MOISTURE_PCT:2244`, `#DRY_BEAN_REFUSAL_SPLITS_PCT/FM_PCT:2281–2282`; `drying.ts#mycotoxinRiskIndex:1330` | source-verified | pass |
| Spot sale at grade haircut; 0.8 fallback with no signed buyer | `market-sale-paths.ts#qualityAdjustedPriceCents:397`; `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1111`, `#CONTRACT_DISCOUNTED_CROPS.dry_bean:1062` | source-verified | pass |
| Re-drying / reconditioning path exists | `tools/registry/storage.ts#planDryerBatch:1257`, `#estimateDrying:2209`; `drying.ts#safeStorageMoisture:409` | source-verified | pass |
| Feed / salvage / donation / disposal fallback with hard stop | `market-sale-paths.ts#refusedSaleDisposal:242` (shared zero-value disposal across outlets) | source-verified | pass |
| `assertStateInvariants` prevents rejected lot becoming cash or double sale | `invariants.ts:127`; `tick.ts:117`; `market-sale-paths.ts#strawIncomeOnceKey:249`, `#withPersistedRefusalReason:100` | source-verified | pass |

## Findings / resolved
No open findings.
