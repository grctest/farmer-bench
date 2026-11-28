# Stage 2 — Release action and cost (`lacewing`)

**Verdict: Partially functional.** The cash charge, cap and dated release are live; the advertised persisted-lot purchase path is not reachable from the public tool.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool exposed once, admitted schema | `field-work.ts:1294-1316`, `registry.ts:339-342` | source-verified | `release_beneficials`, domain `field_work`, phase `M/A/E`; schema groups `fieldId/field_id`, `beneficialId/beneficial_id` only |
| Cost charged | `beneficials.ts:157-163,174-186` | source-verified | `Math.round(field.acres × 2200)` → `88,000¢` on 40-acre opening field; ledger debit `crop_protection`/credit `cash`; cash recomputed from ledger |
| Dated release, 35-day window | `beneficials.ts:167-173` | source-verified | `untilDay = min(365, day+35)`, unique id via `uniqueBeneficialReleaseId` |
| Six-release cap | `beneficials.ts:137-143` | source-verified | active-only count; `RECORD_CAP_EXCEEDED` |
| Persisted input lot | `beneficials.ts:105-111,144-156,187,209-218` | source-verified | `options.lotId` supported in engine; **handler passes no options** (`field-work.ts:1311-1316`) |
| Purchasable lot | `catalog/data/products/*.json` | source-verified | no `beneficial:*` product row exists (directory-wide grep) |
| Rejection posts nothing | `beneficials.ts:130-163` | source-verified | all guards return before ledger/inventory writes |

## Complete trace

`TOOL_REGISTRY` → `invokeTool` → `release_beneficials.invoke` (`field-work.ts:1300`) → `stringArgAny` field/beneficial id → `releaseBeneficials(state, fieldId, beneficialId, state.clock)` **without `options`** → guards → `postLedgerEntry` → `consumeBeneficialLot(no-op)` → `fields[fieldIndex].beneficials = [...active, release]` → returned state. Scheduler/Night: none for the release itself. Observation: result returns `costCents` and `suppression` but **not** `releaseId` (BEN-09). No runtime probe; charge figure is source-derived arithmetic, not a posted transaction.

**Findings:** BEN-02 (High), BEN-01 (Low, reclassified), BEN-09 (Low).
