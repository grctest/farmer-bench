# Stage 12 — Unsellable and failed output

The 0.8 no-buyer fallback, sample downgrade and no-double-sale invariants are live; a graded lot cannot be sold twice and a rejected work order does not mint a lot. There is no dedicated potato cull/feed diversion tool and the contract gate is not re-checked at sale.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `contractSettlementMode` 0.8 fallback when no buyer | source-verified | PASS | `timing-curves.ts:810-822`; `crop-completion.ts:952-955,1141` (value factor 0.8) |
| Bruise/blight downgrade to US No.2/sample | source-verified | PASS | `crop-quality.ts#potatoCureOutcome:117-122`, `#potatoBlightTimingAdjustment:817-835`; `crop-completion.ts:1067-1069,1168-1181` |
| Rot past holding window degrades grade/quantity | source-verified | PASS | `crop-quality.ts#advanceStoredCropQuality:465-511`; `#rootHoldingAlerts:216-241` |
| Specialty buyer rejection path | source-verified | PARTIAL | `markets-specialty.ts` settlement gates; no potato program so no potato-specific rejection terms |
| Hard stop vs cash mint; no double sale | source-verified | PASS | `sellSpotLot:654` decrements/removes lot; `state/invariants.ts:807,892-975` unique ids/safe quantities; `settledLotPriceCents:153-181` caps price |
| `assertStateInvariants` prevents rejected lot becoming cash | source-verified | PASS | `state/invariants.ts#assertStateInvariants:89`; ledger balance guard `ledger.ts#assertLedgerBalanced`; dispatcher rollback `invokeBatch:1557` |
| Diversion to feed/cull | source-verified | FAIL (no potato tool) | `feed` grade exists in `GRADE_DISCOUNTS:31` but no potato cull/feed diversion tool; generic `sell_spot`/`feed` fallback only |

## Full trace

- **Public tool/action + exact schema.** `sell_spot`, `sell_direct`, `settle_specialty_contract`, `manage_storage`, `store_root_crop`, `get_storage_status`. No `cull_lot`/`divert_feed` tool for potato.
- **Registration/availability predicate.** Unique registrations; `sell_spot` rejects caller price (`CALLER_PRICING_IGNORED`) and invalid lot; specialty settlement requires a real lot (`markets-specialty.ts:767`).
- **Handler.** `sellSpotLot:654` validates lot/quantity and posts sale; specialty/channel handlers gate on identity records; rejected work orders thrown before lot minting and rolled back by `invokeBatch:1557`.
- **Engine mutation.** Fallback 0.8 baked into lot `valueCents` at harvest (`crop-completion.ts:1141`); grade persists; nightly rot reduces quantity and regrades; sale decrements/removes lot.
- **Scheduler/Night caller.** Market Night pass (`market-system.ts`) delivers/ages lots; agronomy Night pass ages storability; sale settlement posts ledger.
- **Persisted state + invariants.** Lot id/quantity/grade/storage clock, ledger balance, contract status; invariants validate unique ids, safe non-negative quantities, storage compatibility, contract delivered/shortfall bounds (`state/invariants.ts:1085-1148`).
- **Observation/alert.** `get_storage_status` and `rootHoldingAlerts` (enabling `sell_spot`) warn of over-held lots; `observe-views.ts` exposes sale enabling tools.
- **Ledger/NAV settlement.** Sale posts cash + crop_sales once; rot posts storage debit; no cash mint from unsellable lots; NAV counts cash and remaining inventory value.
- **Exact source symbols.** `engine/timing-curves.ts#contractSettlementMode#CONTRACT_FALLBACK_FACTOR`, `engine/market-sale-paths.ts#settledLotPriceCents#GRADE_DISCOUNTS`, `engine/crop-quality.ts#advanceStoredCropQuality#rootHoldingAlerts`, `engine/markets.ts#sellSpotLot`, `engine/state/invariants.ts#assertStateInvariants`, `runner/dispatcher.ts#invokeBatch`, `engine/ledger.ts#assertLedgerBalanced`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective/Settled PASS for the core fallback/no-mint guarantees. Observable PASS. Repeatable PARTIAL (no feed/cull diversion). F-01/F-02 touch this stage; no separate finding.

## Stage verdict

**Partially functional.** Failure paths fail safe without minting cash or double-selling; the potato-specific cull/feed diversion and buyer rejection programme are absent.
