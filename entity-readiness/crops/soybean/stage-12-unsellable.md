# Stage 12 — Unsellable and failed output

Severe-moisture, sample-grade, failed-IP and rejected-lot paths downgrade rather than mint cash; the documented 0.8 contract fallback is unreachable for soybean because it is not a contract-gated crop.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| 18% severe-moisture gate → rejection / grade haircut | committed-artifact + source-verified | PASS | `grain-handling.json:37`; `sell_spot` severe-moisture handling (`markets-tool-sell-spot.ts`) |
| Mycotoxin/sprout suspicion → sample grade | source-verified | PASS | `mycotoxinRiskIndex` ≥ 50 → `'sample'` (`markets-tool-sell-spot.ts:381-393`); `grainGradeAfterStorageDays` sample (`crop-quality.ts:908-917`) |
| Failed IP contract → commodity − 40¢ (`failedLotPriceCents`) | source-verified | PASS | `specialty-contracts.ts#failedLotPriceCents:293-307`; `identityPreservedSettlementCents:318-337` |
| `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR=0.8` gate rejected lots | source-verified | PARTIAL | `timing-curves.ts:813-822`; only applied to `CONTRACT_GATED_CROPS` (`potato/sugar_beet/pumpkin`), soybean excluded → `contract` mode always; `crop-completion.ts:952-955` |
| Residue-test/traceability holds | source-verified | PARTIAL | `assertStateInvariants`/compliance holds exist; traceability NAV bucket has no producer (`scoring.md:19`) |
| `assertStateInvariants` prevents double sale / cash mint | source-verified | PASS | lot decrement in `sellSpotLot` (`markets.ts:654-`); invariant cash/ledger sweep (`invariants.ts:11`) |
| Specialty identity gates cannot be bypassed by caller label | source-verified | PASS | gates read persisted record only (`specialty-contracts.ts:760-815`); `record_isolation` writes state (`markets-specialty.ts:649-688`) |

## Full trace

- **Public tool/action + exact schema.** `sell_spot`, `settle_elevator`, `sell_bulk_lot`, IP settlement actions in `markets-specialty.ts`; `sample_lot`; `file_specialty_document`, `record_isolation` required alternatives (`registry.ts:301-308`). Closed schemas, dry_run for markets (`registry.ts:198-209`).
- **Registration/availability predicate.** Single registrations (`registry.ts:432-441`); livestock-only exclusion does not affect crop sales (`registry.ts:485-516`).
- **Handler.** Sale handlers resolve grade/moisture/standing from persisted lot and state; `settledLotPriceCents` caps payable at graded quote; failed IP lots priced via `failedLotPriceCents`.
- **Engine mutation.** On successful sale the lot is decremented by id; on rejection no lot/cash mutation; rejected work orders roll back (`invokeBatch`, `tools.md:17`).
- **Scheduler/Night caller.** `settleDueCollections`/buyer-default markers and compliance/inspection lottery advance Night (`finance/compliance-night.ts`, `marketing-channels.md:23`).
- **Persisted state + invariants.** Lot quantity/grade persists; `assertStateInvariants` enforces ledger cash = `finance.cashCents`, safe-integer lots, unique ids (`invariants.ts:11`).

- **Observation/alert.** Specific rejection codes (severe moisture, `DELIVERY_DEFERRED`, `MALTING_SPEC_REQUIRED`, IP gate failures) with enabling tools; no free cash mint path from a failed lot found in source.
- **Ledger/NAV settlement.** Rejected lots remain on books at grade-discounted value; no double-posting.
- **Exact source symbols.** `timing-curves.ts#contractSettlementMode:813#CONTRACT_FALLBACK_FACTOR:822`, `specialty-contracts.ts#failedLotPriceCents:293#identityPreservedSettlementCents:318#specialtyIdentityGates:760`, `crop-quality.ts#grainGradeAfterStorageDays:900`, `drying.ts#mycotoxinRiskIndex:565`, `markets.ts#sellSpotLot:654`, `invariants.ts#assertStateInvariants`.
- **Evidence class.** Source-verified; handling values committed-artifact; runtime not re-probed.

## Stage verdict

**Partially functional.** Failed lots are downgraded safely, but soybean has no defined 0.8-contract-fallback path (the advertised factor applies only to three other crops), and traceability holds remain advisory.
