# Stage 12 — Unsellable and failed output

Verdict: **Partially functional (source-verified).** Refusal matrix and disposal paths exist, but a NO_CONTRACT pumpkin refusal is not persisted and not disposable until a buyer is signed (H-01).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `sell_spot`/`sell_direct`/`sell_channels`/`sell_specialty` refusal codes, `dispose_expired_finished_good`, `donate`, forced-sale disposal |
| Reachable | PASS | refusal returns without state change; disposal requires a quarantined/condemned lot |
| Executed | PASS | `settledLotPriceCents` refusal matrix; `crop-quality.ts#cropQualityRefusal`; `food-safety.ts#disposeRefusedLot` |
| Effective | PARTIAL | a refused lot never becomes cash and cannot be sold twice; a NO_CONTRACT refusal has no persisted `refusalReason`, so `disposeRefusedLot` returns `LOT_NOT_REFUSED`; recovery is to sign a forward contract |
| Observable | PASS | refusal includes `code`, `reason`, `enablingTool` (`sign_forward_contract`) and `disposal` descriptor (`LOT_REFUSED`, disposal cost) |
| Settled | PASS | refusal path pays 0 and leaves state untouched (no mint) |
| Repeatable | PASS | expired or refused lots settle once |

## Complete trace

- Refusal matrix: `crop-quality.ts#cropQualityRefusal` (stone bruise, severe moisture, DON/sample, persisted refusal); `market-sale-paths.ts#settledLotPriceCents` (lines 752-790) adds `contractSaleMode === 'no_contract'` → `noContractRefusal` (code `NO_CONTRACT`, `enablingTool: sign_forward_contract`).
- Disposal: `food-safety.ts#lotGradeHoldQuarantineBlock` + `disposeRefusedLot` (once-only losses/cash disposal cost); `market-channels.ts#disposeRefusedLotForForcedSale`; `community.ts#disposeRefusedLotForDonation`; `value-added-processing.ts#disposeRefusedLotForProcessing`.
- **H-01 side effect:** `withPersistedRefusalReason` (`market-sale-paths.ts:103`) has no caller, so no refusal reason is persisted on the lot; `disposeRefusedLot` requires a quarantine/grade-hold block and will return `LOT_NOT_REFUSED` for a plain NO_CONTRACT lot. The only recovery is to sign a forward contract (then the lot still carries the 0.8× harvest value).
- Refusal does not mint: the sell tools return `{ state: preAuditState, code, data }`; no ledger entry.
- Failed output at harvest: rejected harvest completion throws before mutating; refused harvest rolls back.

## Outstanding

- **H-01** (persistence/recovery).
