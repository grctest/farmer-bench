# Gate 06 — Observable and actionable (ornamental sunflower)

Field status, flower budget views, hold rejections, cooler/frost alerts, and grade observations disclose cause, severity, ids, deadline, and the enabling tool in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Per-cut budget margin, cull share, and enabling tools published | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`; `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Registration/availability | Hold rejections name the reason and the enabling tool | `src/farmbench/tools/registry/storage.ts#holdFlowers` (reason + `enablingTool: hold_flowers`); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Handler | Missing-cooler cut pauses with a named code and enabling tool | `src/farmbench/engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`; `src/farmbench/engine/crop-completion.ts` (`enablingTool: hold_flowers`) |
| Engine mutation | Full-cooler and unserviceable-cooler alerts carry occupancy and codes | `src/farmbench/engine/observe-alerts.ts` (`COOLER_FULL_CODE` with held/capacity bunches; `COOLING_REQUIRED_CODE`) |
| Scheduler/Night caller | Alert-to-tool map resolves cooler and flower ids to `hold_flowers` | `src/farmbench/engine/observe-alerts.ts` (`FLOWER_COOLER_READOUT`, `flower_cooler:` prefix routing) |
| Persisted state | Lot readouts expose grade, vase life, holding setpoints, and cooler link | `src/farmbench/tools/registry/observability.ts` (flower lot readout with `flowerEnablingTools`) |
| Observation/alert | Frost gate advisories available for the tender-annual bloom entry | `src/farmbench/engine/weather.ts#frostHarvestGate`; `src/farmbench/tools/registry/info-advice.ts` (frost gate advice) |
| Recovery action | Refusal carries the outlet that can still take the lot | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`QUALITY_REFUSED` with `enablingTool: sell_direct`) |
| Buyer/disposal gate | Grade cascade visible before sale via persisted sale grade | `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`; `src/farmbench/engine/flower-quality.ts#flowerLotGrade` |
| Ledger/NAV settlement | Enterprise budget reconciles ledger-settled revenue against posted costs | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |

Verdict: Pass

Evidence class: source-verified.
