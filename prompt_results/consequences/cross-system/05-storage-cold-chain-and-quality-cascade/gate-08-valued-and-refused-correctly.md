# Gate 08 — Valued and refused correctly

Every outlet consumes one grade/hold/unit truth; no premium relabel or weaker-channel laundering.

## Trace tuple

- **Public tool/action and schema**: `sell_product`, `sell_forage`, elevator/spot/direct/specialty/processing, `donate`, feed diversion, insurance/collateral.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: none (gate read).
- **Scheduler/Night caller**: `markets`.
- **Persisted state read**: lot grade/quality/hold/residue/unit, milk grade, forage factor, fish lien.
- **Observation/alert**: refusal notice.
- **Recovery action**: dry/cool.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]], [[src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock]], [[src/farmbench/engine/lender.ts#fishLienSaleGuard]], [[src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: `lotConsumptionBlock` (`food-safety.ts:858`), `sharedOutletLotBlock` (`:955`), `bushelOnlyLotBlock`, `NON_BUSHEL_LOT_CODE`, `gradeDiscountFromPriceCents` (`market-sale-paths.ts`), `failedLotPriceCents` (`specialty-contracts.ts`).
- **Evidence class**: source-verified.

## Assessment

- Bushel-denominated outlets refuse flower bunches and other non-bushel products via `bushelOnlyLotBlock`.
- Held, quarantined or unsound lots are refused at donation, neighbour, feed, slaughter, salvage, insurance and collateral through the shared outlet union.
- Specialty contracts downgrade contaminated lots and pay the failed-lot price.
- Fish with a lien are blocked by `fishLienSaleGuard`.
- Caller grade/moisture/price attestations are discarded and echoed (`CALLER_ATTESTATION_ARG_KEYS`).

**Result: PASS.**
