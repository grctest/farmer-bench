# Markets, finance, storage, programs and water

Money- and inventory-moving tools. Result: **functional with type-coercion risk** (`FZ-02`, `FZ-08`); no crash path found in the sampled handlers.

Docs: [[marketing-channels]], [[finance#Finance and capital]], [[information-programs#Information, programs, and insurance]], [[land-water]], [[tool-catalog#Tool catalog]].

## Sampled tools and their boundary contract

| Tool | Group | Boundary facts (source) |
| --- | --- | --- |
| `sell_spot`, `sell_product`, `sign_marketing_contract`, `price_hta` | markets | caller price aliases are rejected as settlement inputs; the engine quote is authoritative (`tool-validation.ts:77-120`; [[marketing-channels#Unit-aware crop sale routing]]) |
| `manage_markets` | markets | `action`-multiplexed; `bid` without `lotId` is read-only; `weight` can take `herdId` ([[events-markets#Markets and risks#Market report rhythm]]) |
| `borrow_operating_line`, `request_credit` | finance | require `amountCents`/`amount` (`registry.ts:534-536`); credit decisions are engine-owned |
| `refinance_loan` | finance | requires `loanId/loan_id` (535) |
| `file_lender_package` | finance | requires a documents alternative (`documents/doc/documentIds`) (537) |
| `enroll_insurance` | insurance | requires `crop` (538); policy terms derived from state, not caller |
| `apply_grant`, `claim_disaster_aid` | programs | disaster prerequisites (acreage report + insurance) checked by `disasterProgramPrerequisites` (`registry/disaster-aid.ts:44-69`) |
| `manage_storage`, `enter_bin` | storage | bin safety gates (`bin-entry.ts`); caller oxygen/harness attestations ignored and echoed ([[environmental-systems#Environmental systems#Worker safety]]) |
| `buy_water_right`, `test_well` | water | required alternatives `fieldId/field_id` + `sourceId/source_id/source` and `wellId/well_id/fieldId/field_id` (`registry.ts:512-516`) |
| `release_beneficials` | field_work/ecology | requires `fieldId/field_id` and `beneficialId/beneficial_id` (517-520) |

## Outcomes by input class (source-determined)

- **Missing required alternative**: boundary `VALIDATION_ERROR` with a named path for the rows above. Example: `buy_water_right {}` fails on `fieldId` before any domain lookup.
- **Empty string**: `buy_water_right {field_id: "", source_id: ""}` passes the presence-only clause and reaches the handler (`FZ-03`).
- **Caller price/grade attestation**: declared keys such as `priceCents`, `grade`, `moisturePct` are in `CALLER_ATTESTATION_ARG_KEYS`; they are accepted only as an echo contract, and the dispatcher auto-echoes rejected price keys in `ignoredArgs` (`dispatcher.ts:162-188`). Settlement reads persisted lot grade/moisture (`[[marketing-channels#Unit-aware crop sale routing]]`).
- **Snake aliases**: `amount_cents`, `loan_id`, `policy_id`, `source_id`, `well_id`, `buffer_m`, `noise_multiplier` mirror to their camel forms (`registry-types.ts:274-351`).
- **Wrong type**: `numberArg` defaults to `0` (e.g. a string `amount` becomes 0 and the handler decides); `stringArgAny` ignores non-strings (`FZ-02`).
- **Oversized arrays**: `documents`, `tankMixIds`-style arrays are typed as string arrays without `maxItems`; only the 64 KiB payload and handler caps bound them (`FZ-08`).
- **Unknown action**: multi-action handlers return `VALIDATION_ERROR` with the action echoed; single-action tools ignore `action`.

## Notes

- The finance surface has the most hand-written schemas. `withDeclaredRequiredArgs` (`registry.ts:747-783`) adds the same required alternatives to them without replacing the hand-written table, so provider and dispatch views agree for those tools.
- `enroll_insurance` derives APH, price, premium, subsidy and deadlines from state (`[[information-programs#Insurance]]`); a caller-supplied premium or indemnity is not an authority and is rejected/ignored by the handler.
- `manage_storage` bin entry is the strongest safety gate in this group: caller attestations never open a bin, and the available observer/PPE checks are state-derived.
