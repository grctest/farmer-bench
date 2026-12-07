# Gate 02 — Immediate and stateful

The first effect changes a persisted field that a buyer gate reads.

| Condition | Persisted field | Gate reader | Evidence |
|---|---|---|---|
| Heat damage | `heatDamageApplied`, `grade: heat_damaged` | `lotQualityPricingInputs` (`overheated`) | source-verified `state/storage-state.ts:142-152`, `market-sale-paths.ts:224` |
| Refusal | `refusalReason` | `cropQualityRefusal` / persisted refusal | source-verified `market-sale-paths.ts:550-577` |
| Hold | `lotHoldUntilTick` | `lotConsumptionBlock` | source-verified `food-safety.ts:467,556` |
| Residue | `residueTestResult` | food-safety invariant + block | source-verified `state/storage-state.ts:181-187` |
| Standing | counterparty standing / reputation | `getBuyerStanding` | source-verified `buyer-standing.ts:100-120` |
| Lien | lien marker on asset/lot | `fishLienSaleGuard` | source-verified `lender.ts:834` |

Caller labels cannot set these: sale tools normalize and ignore attested args
(`tool-validation.ts#callerAttestationIgnoredArgs`). Verdict: **pass** (source-verified).
