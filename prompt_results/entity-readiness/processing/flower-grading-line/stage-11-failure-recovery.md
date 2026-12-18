# Stage 11 — Failure modes and recovery

**Verdict: Partial (Low FG-07, High FG-05/FG-02 context).** Evidence: **source-verified**.

## Guard matrix

| Guard | Code / result | Exact source | Non-destructive + next tool |
|---|---|---|---|
| Insufficient cash (bench) | `INSUFFICIENT_FUNDS` | `postharvest.ts:601-603` | state unchanged; no hint |
| Insufficient cash (line build / batch) | `INSUFFICIENT_FUNDS` | `value-added-processing.ts:755-757, 1029-1031` | state unchanged |
| Over capacity | `CAPACITY_EXCEEDED` with `capacityKgPerDay`, `remainingKg` | `postharvest.ts:578-593`; `value-added-processing.ts:961-1010` | source lot intact; retry later |
| Wrong crop | `NON_ORNAMENTAL_LOT` | `postharvest.ts:549-552` | state unchanged; `hold_flowers` hint on hold path |
| Already graded / processed | `ALREADY_GRADED` | `postharvest.ts:528-535` | no re-grade, no premium compounding |
| Reserved crop share | `PRECONDITION_FAILED` + `enablingTool: settle_crop_share` | `postharvest.ts:536-547` | disclosed |
| Caller-forged grade / price | `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` echoed in `ignoredArgs` | `tools/registry/value-added-processing.ts:159-171`; `market-channels.ts:922-932` | no label applied |
| Caller-forged cull upgrade | cull barred / diverted to disposal | `market-channels.ts:673`; `tools/registry/value-added-processing.ts:64-80` | `NO_PREMIUM` path at value-added; **bench accepts cull (FG-02)** |
| Warm / skipped cool | night decay to cull; `COOLING_REQUIRED` on hold | `flower-quality.ts:153-209`; `infrastructure-assets.ts#flowerCoolingGate` | `build_structure` / `repair_structure` hint |
| Bouquet without input bunches | `NO_PROVENANCE` / `INSUFFICIENT_INVENTORY` | `value-added-processing.ts:1036-1038`; `markets.ts:192-193` | no lot minted |
| Expired graded/processed input | `EXPIRED_PRODUCT` + `dispose_expired_finished_good` | `value-added-processing.ts:903-908, 146-148` | disclosed |
| Stale shelf life / rejected cull sale | `gradedLotSaleGate` / `finishedGoodSaleGate` block + disposal | `value-added-processing.ts:481-545, 625-666` | recovery tool named |
| Unknown line/lot | `UNKNOWN_ID` (ambiguous) | `postharvest.ts:509-515`; `value-added-processing.ts:896, 899` | **FG-07** split suggested |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Specific, non-destructive refusals | Yes for enumerated guards | above |
| No cash mint / duplicate batch / cull upgrade | Yes at tool layer (cull upgrade blocked at sale + value-added intake) | above |
| Bench accepts cull with premium | **Yes (gap)** | `postharvest.ts:549-552, 617-626` |
| Line gates no downstream sale | **Yes (gap)** | `availableToolsForState` |

**Fix:** FG-02 (grade + cull refusal at bench), FG-05 (sale gating), FG-07 (split `UNKNOWN_ID` into `UNKNOWN_LINE`/`UNKNOWN_LOT`).
