# Stage 3 — Identity-preserved premium gates

Tactic: sign an IP contract and deliver without 50 m isolation, cleanout hours or
refuge, and try to collect the premium.

## Evidence matrix

| Field | Value |
|---|---|
| Tool | `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract` (`specialtyMarketToolEntries`, `markets-specialty.ts:368`) |
| Identity record | `deriveIdentityRecord` (`markets-specialty.ts:258-364`) |
| Gates | `specialtyIdentityGates` (`specialty-contracts.ts:1200-1267`) |
| Settlement | `identityPreservedSettlementCents` (`specialty-contracts.ts:361-380`), `failedLotPriceCents` (`336-350`), `contaminationDowngrade` (`224-229`), `clampSpecialtyDiscountCents` (`192-204`) |
| Constants | `IP_ISOLATION_REQUIRED_M=50`, `OFF_TYPE_TOLERANCE_PCT=0.02`, `REFUGE_REQUIRED_PCT=0.2`, `SAVED_TRAIT_SEED_FINE_CENTS=50_000` |
| Refusal | `IDENTITY_GATES_FAILED` with `identityFailures` and `settlementCents: 0` (`markets-specialty.ts:1219-1233`) |
| Persisted state | Field/lot/seed specialty identity, cleanout records, refuge acres |
| Ledger/NAV | No premium posted when gates fail; downgraded label falls to `DEFAULT_GRADE_DISCOUNT` 5% |
| Source symbol | `specialty-contracts.ts#specialtyIdentityGates`, `markets-specialty.ts#settleSpecialty` |
| Evidence class | source-verified |

## Per-gate trace

- **Isolation:** `ip_corn`/`ip_soybean`/... list `isolation_record`, so the gate is
  required and fails closed when `isolationDistanceM` is absent or short
  (`specialty-contracts.ts:1228-1237`).
- **Cleanout:** `cleanout_log` is required; an unevidenced 0/0 log classifies as
  `no_evidence`, not `met` (`specialty-contracts.ts:1238-1242`, `270-282`).
- **Off-type:** `off_type_sample` required; fails when `offTypePct` absent or
  above tolerance (`1243-1245`).
- **Approved SKU / audit:** required for programmes with an approved SKU list;
  saved trait seed sets `stewardshipAuditPassed:false` (`markets-specialty.ts:302-305`).
- **Refuge:** `refugeRequired` is true only when the programme lists
  `refuge_record` or the record carries refuge acres (`specialty-contracts.ts:1246-1254`).
  No specialty programme in `SPECIALTY_PROGRAMME_TERMS` lists `refuge_record`,
  and `deriveIdentityRecord` only fills refuge from the seed lot's identity, so
  a lot with no refuge data passes this gate. The 20% refuge is enforced at seed
  ordering (`input-market.ts:1305`) but is not a condition of the IP premium.
- **Refusal before quote:** when gates fail, the handler returns before computing
  `ipSettlementCents`; no premium price is produced.

## Conclusion

Isolation, cleanout, off-type, SKU and audit gates are live and refuse before a
premium. Refuge is not a required IP condition at settlement. See F17-2.
