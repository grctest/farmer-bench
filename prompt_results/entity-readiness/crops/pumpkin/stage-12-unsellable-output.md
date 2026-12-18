# Stage 12 — Unsellable and failed output

**Verdict: fully functional.** All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Contract gate failure → `NO_CONTRACT` refusal, not cash | `market-sale-paths.ts#contractSaleRefusal:118-133`, `#noContractRefusal:108-116`; `settledLotPriceCents:576-604` with `disposal: refusedSaleDisposal(...)` | source-verified |
| Bruising/immaturity refusal/dock | `crop-quality.ts#cropQualityRefusal`; `settledLotPriceCents:507-551` `resolvedGrade` + `:526-550` refusal matrix; `grade-discounts.ts` | source-verified |
| Chilling / rot past window | `crop-quality.ts#produceHoldingLoss:798-847`, `#advanceStoredCropQuality:1410-1451`; `drying.ts#effectiveGradeForLot:1458-1463` | source-verified |
| Frost-damaged in field | `crop-quality.ts#pumpkinFrostInjuryPct:2166`, `#pumpkinFrostGradeCeiling:2176`; `weather.ts#frostHarvestGate` | source-verified |
| Fallback: direct/spot sale at grade haircut, contract fallback 0.8, feed/compost diversion, hard stop | `CONTRACT_FALLBACK_FACTOR = 0.8` for authorised crops (`timing-curves.ts:1111`); **pumpkin is strict (no fallback)** (`:1069-1090`); `food-safety.ts#refusedLotDisposal:712-734`, `#disposeRefusedLot:734-801` (posted cost, `LOT_DISPOSAL_COST_CENTS = 2,500`, capped 50,000); `sell_spot`/`sell_direct` grade haircuts | source-verified |
| `mycotoxinRiskIndex` where relevant (grain, not produce) | `drying.ts#mycotoxinRiskIndex:1330` | source-verified |
| Graceful hard stop, no cash mint | `settledLotPriceCents` returns `priceCentsPerUnit: 0` + `refusal` + `disposal` (`:593-604`); `withPersistedRefusalReason:99-106` prevents caller label clearing | source-verified |
| No double sale / invariants | `assertStateInvariants` (`state/invariants.ts:127`), `assertLedgerBalanced`, once-key disposal `refused-lot-disposal:${lot.id}` (`food-safety.ts:761`) | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `sell_spot`, `sell_direct`, specialty delivery, `manage_storage`, disposal tool (`dispose_expired_finished_good` / refused-lot disposal path), `get_sales_status`, `get_field_status`. |
| **Reachable** | A refused lot remains in inventory with a persisted `refusalReason`; a recovery tool is named by the refusal's `enablingTool` (`sign_forward_contract` for `NO_CONTRACT`, `manage_bees` for pollination, `hold_produce` for holding conditions). |
| **Executed** | Every outlet calls `settledLotPriceCents`; a hard refusal returns zero payable and a `RefusedLotDisposal` descriptor; only the posted disposal path removes the lot and debits cash. |
| **Effective** | No caller can turn a rejected lot into cash by relabelling grade or supplying a price: the refusal matrix and persisted refusal reason are evaluated before settlement, and bruise/chilling truth caps the grade at every outlet. |
| **Observable / recoverable** | Specific codes (`NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`, `NON_BUSHEL_LOT`) and `disposal: { code, costCents, enablingTool }` are returned; the lot carries `refusalReason`. |
| **Settled / durable** | Disposal posts a balanced `losses`/`cash` entry once per lot id; `assertLedgerBalanced` and state invariants prevent a graded lot being sold twice or a refused lot minting cash. |
| **Repeatable** | Once-key `refused-lot-disposal:${lot.id}` makes a repeated disposal a no-op; replay cannot double-charge. |

No open finding specific to this stage. Note PU-07 concerns the *message* sent to
the agent about the fallback, not the refusal mechanism itself, which is live.
