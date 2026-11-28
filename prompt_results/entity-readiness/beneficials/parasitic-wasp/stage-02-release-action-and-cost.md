# Stage 2 — Release action and cost (`parasitic_wasp`)

**Verdict: Partially functional.**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool / schema | `field-work.ts:1294-1316`, `registry.ts:339-342` | source-verified | `release_beneficials`, `field_work`, `M/A/E`; only field/beneficial aliases admitted |
| Charge | `beneficials.ts:157-163,174-186` | source-verified | `40×2600 = 104,000¢`; `crop_protection` debit / `cash` credit, balanced once |
| Dated release | `beneficials.ts:167-173` | source-verified | `untilDay = min(365, day+25)`, unique id |
| Cap | `beneficials.ts:137-143` | source-verified | active-only, `RECORD_CAP_EXCEEDED` |
| Lot path | `beneficials.ts:105-111,144-156` vs `field-work.ts:1311-1316` | source-verified | engine supports `lotId`; handler passes none |
| Purchasable lot | `catalog/data/products/*.json` | source-verified | no `beneficial:*` product |
| Rejection atomic | `beneficials.ts:130-163` | source-verified | guards precede ledger/inventory write |

## Complete trace

`invokeTool` → `release_beneficials.invoke` → `releaseBeneficials(state, fieldId, beneficialId, clock)` (no options) → guards → `postLedgerEntry` → no-op `consumeBeneficialLot` → field beneficials updated. Result returns cost + suppression, not `releaseId`/`lotId` (BEN-09). No runtime probe; charge is source-derived arithmetic.

**Findings:** BEN-02 (High), BEN-01 (Low), BEN-09 (Low).
