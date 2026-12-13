# Gate 8 - Valued and refused correctly

Verdict: **Partially functional.** Produce grades price consistently at every outlet, but a signed specialty contract does not count as buyer coverage at harvest and a failed specialty settlement applies a per-bushel discount to a per-pound pumpkin lot, zeroing it.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `sign_specialty_contract`, `sell_product` redirect |
| Registration and availability predicate | `availableToolsForState`; raw crop redirect |
| Handler | `markets-tool-sell-spot.ts`; `markets-specialty.ts` |
| Engine mutation | lot decrement; cash posting or refusal |
| Scheduler/Night caller | none |
| Persisted state | lot removal; ledger |
| Observation/alert | quote tools |
| Recovery action | sort, re-cool, sample |
| Buyer/disposal gate | `settledLotPriceCents` -> `cropQualityRefusal`; contract-strict refusal for pumpkin; `specialtyIdentityGates` |
| Ledger/NAV settlement | `sellSpotLot`; `postSpecialtySettlement` |
| Source symbols | `market-sale-paths.ts#settledLotPriceCents`; `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (pumpkin, potato), `#CONTRACT_DISCOUNTED_CROPS`, `#contractSaleMode`; `crop-completion.ts#hasOpenContractForCrop`; `specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU`; `grade-discounts.ts#GRADE_DISCOUNTS` (`immature` 0.2, `chilled` 0.25, `rotted` 0.4) |
| Evidence class | source-verified |

## Outlet consistency

| Outlet | Result |
|---|---|
| `sell_spot` / `sell_direct` without an open forward contract | Refused: pumpkin is contract-strict (`no_contract` with `sign_forward_contract`) |
| `sell_spot` / `sell_direct` with an open forward contract | Prices the lot grade/moisture in pounds |
| `settle_specialty_contract` with a signed `fresh_pumpkin` contract and gates met | Pays commodity + 1c/lb premium |
| `settle_specialty_contract` with gates failed | `IDENTITY_GATES_FAILED` (no cash) |
| `settle_specialty_contract` with no contract/identity (programme null) | Reaches `identityPreservedSettlementCents` with `passedSpec=false`; `max(0, 4c/lb - 40c)` = 0 (P2) |
| Harvest with only a specialty contract | `contractFactor` 0.8 because `hasOpenContractForCrop` reads only forward contracts (P1) |

No caller grade label upgrades a chilled/rotted pumpkin lot at the quote layer; the persisted produce grade is consumed by `settledLotPriceCents`.
