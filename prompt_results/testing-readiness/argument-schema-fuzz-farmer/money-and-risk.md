# Money and risk tool arguments

Domain coverage: `finance` (48), `insurance` (8), `programs` (5), `leases` (15),
`options` (3) — **79 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/finance.ts`,
`.../finance-credit.ts`, `.../finance-tax.ts`, `.../finance-filings.ts`,
`.../insurance.ts`, `.../programs.ts`, `.../leases.ts`,
`.../advanced-systems.ts`; `runtime-probed` with seed `1`, no provider.

Relevant docs: `lat.md/tool-catalog.md#Money and risk`,
`lat.md/tool-domains.md#Schema fallbacks`,
`lat.md/error-model.md#Validation boundaries`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `create_lease {}` | `VALIDATION_ERROR` | `rejected` | Required `parcelId`/`parcel_id` alternative |
| `request_credit {}` | `VALIDATION_ERROR` | `rejected` | Required `amountCents`/`amount` |
| `refinance_loan {}` | `VALIDATION_ERROR` | `rejected` | Required `loanId`/`loan_id` |
| `buy_land {}` | `VALIDATION_ERROR` | `rejected` | Required `parcelId`/`parcel_id` |
| `enroll_insurance {crop: "corn", dry_run: true}` | `VALIDATION_ERROR` | `rejected` | `/dry_run` not supported in `insurance` domain |
| `settle_crop_share {lease_id: "L-NOPE", quantity: 10}` | `VALIDATION_ERROR` | `rejected` | `quantity` injection (`quantityKg`) breaks a valid snake alias (F-02) |
| `create_lease {parcel_id: "P1", NaN: 1}` | boundary `ok` | — | Bogus inventory key accepted on generated schema (F-07) |
| `create_lease {parcel_id: "P1", MIXED_FIELD_USE_ZONE_TOOL: true}` | boundary `ok` | — | Same F-07 |

## Schema notes

- Required alternatives (`open_option`, `settle_option`, `roll_forward_contract`,
  `borrow_operating_line`, `request_credit`, `refinance_loan`, `buy_land`,
  `create_lease`, `lease_pasture`, `bid_on_land_auction`, `settle_crop_share`,
  `request_rent_renegotiation`, `give_lease_notice`, `terminate_lease`) all reject
  empty calls with `VALIDATION_ERROR` and name the alternatives.
- Finance and option tools combine hand-written schemas with
  `withDeclaredRequiredArgs`; their provider/validation parity for required fields
  is intact.
- `enroll_insurance` sits outside `DRY_RUN_DOMAINS`; `dry_run: true` is rejected
  as expected.
- Generated lease tools inherit the broad domain validation table, which omits
  `COMMON_TOOL_ARG_KEYS`; provider-advertised keys such as `event` and
  `scheduledDay` are rejected at dispatch (F-01).
- `quantity`/`quantityKg` alias normalization adds a key absent from the closed
  validation schema, explaining the `settle_crop_share` rejection.

## References

- `lat.md/tool-catalog.md#Finance and credit`
- `lat.md/tool-catalog.md#Tax and filings`
- `lat.md/tool-catalog.md#Insurance, leases, and programs`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries`
- `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
- `src/farmbench/tools/registry.ts#withDeclaredRequiredArgs`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/tools/input-schema-fallbacks.json`