# Gate 8 - Valued and refused correctly (soybean)

**Verdict: Pass with one premium gap.** Every outlet consumes the same
persisted grade/moisture truth, and a caller label cannot upgrade a lot. The
IP premium, however, is not conditioned on that truth.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_grain` spot/elevator/contract, specialty programme sale, donation, feed diversion. |
| Registration and availability predicate | `TOOL_REGISTRY`; `tools/registry/markets-specialty.ts` programme/unit/grade gates (:1100-1180). |
| Handler | `engine/market-sale-paths.ts#settledLotPriceCents` (:474); `engine/elevator.ts#buildSettlementTicket` (:929); `markets-specialty.ts` IP branch (:1320-1400). |
| Engine mutation | Lot quantity consumed; cash/receivables posted; no lot mutation can raise grade. |
| Scheduler/Night caller | Sale tool; Night limit orders use the same pricing helper. |
| Persisted state | Lot grade, moisture, donRisk, bruise, germination, refusalReason, specialtyIdentity, programmeId. |
| Observation/alert | Refusal reason and disposal data returned with the sale result; `effectiveGradeForLot` in `drying.ts` (:1370+). |
| Recovery action | Dry, recondition, divert to feed, sell at sample. |
| Buyer/disposal gate | `cropQualityRefusal`; `GRADE_DISCOUNTS` (`grade-discounts.ts` :21-51, `sample` 0.15, `US No. 2` 0.02, `feed` 0.12); `identityPreservedSettlementCents` (:358) and `failedLotPriceCents` (:344). |
| Ledger/NAV settlement | `postLedgerEntry`; ticket lines `gross`, `moisture_shrink`, `grade_discount`, `mycotoxin_dockage`, `bin_mixing_dockage`. |
| Exact source symbols | `market-sale-paths.ts#settledLotPriceCents` (:474-560); `elevator.ts#buildSettlementTicket` (:929); `drying.ts#effectiveGradeForLot`; `specialty-contracts.ts#specialtyIdentityGates` (:1194), `#identityPreservedSettlementCents` (:358); `timing-curves.ts#contractSettlementMode` (:1102), `#ipBackedContractFactor` (:1125). |
| Evidence class | source-verified. Runtime not re-probed. |

## Truth consumption

- A lot-carried DON, bruise, germination, severe-moisture or refusal truth
  overrides the caller grade in `settledLotPriceCents` (:477-549); sample
  grade is 15% off.
- Commodity soybean is not in `CONTRACT_DISCOUNTED_CROPS`, so its settlement
  mode is `contract` with factor 1; an IP/high-oleic programme lot without a
  signed contract takes the 0.8 fallback (`ipBackedContractFactor`).
- The ticket shows shrink and each dockage as a negative line, so a wet lot's
  moisture shrink is visible rather than hidden in the price.

## Gap (SB-M2)

`passedSpec` at the specialty sale is `specialtyIdentityGates(...).allMet`,
which checks paperwork only (SKU, isolation, cleanout, off-type, refuge,
audit). A lot that was downgraded to `sample` by storage mould or wetness
still receives the IP premium on top of the sample commodity price. The
premium should require the realized grade/moisture to remain in band.
