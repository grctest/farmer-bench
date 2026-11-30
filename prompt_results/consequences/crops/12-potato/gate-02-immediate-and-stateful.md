# Gate 02 — Immediate and stateful (potato)

Gate statement: the first material potato effect mutates persisted stand, blight-pressure, bruise, cure, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant/harvest mutate stand and lot | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Registration/availability predicate | Args normalized | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Commit or rollback | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Blight pressure, cure outcome, quality overlay set state | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`, `#potatoCureOutcome`, `#harvestQualityOverlay` |
| Scheduler/Night caller | Machine scope checked at configure time | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop` |
| Persisted state | Blight pressure, cure status, bruise-relevant grade persist | Stand + lot state |
| Observation/alert | Risk readout from persisted lot | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` analogue + root alerts |
| Recovery action | Replant/spray/re-cure mutate state | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Grade discount reads persisted grade | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Seed, N, fuel post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Gap | Bruise immediate grade transition has no verified potato consumer | MISSING — stone/bruise grade state transition |

Verdict: Partially functional
Evidence class: source-verified
