# Stage 7 — Refusal code

Does `record_ancillary_income` refuse with `CAPACITY_EXCEEDED` and post no cash when the owner is unavailable?

## Intent (docs)

`lat.md/error-model.md`: rejected actions surface explicit codes; the prompt expects `CAPACITY_EXCEEDED` for the injured-owner probe. `lat.md/enterprise-economics.md#Ancillary income` documents `OWNER_CAPABILITY_BLOCKED` for the same case.

## Source-verified

- `tools/registry/finance.ts#record_ancillary_income:1967-1975`: for `wageOnly && !ownerAvailable`, returns `OWNER_CAPABILITY_BLOCKED` before the conflict block at `:2108-2116` that can return `CAPACITY_EXCEEDED`. **[source-verified]**
- No ledger write occurs: settlement starts at `:2229`, after both gates. **[source-verified]**
- `lat.md/enterprise-economics.md#Ancillary income:13` explicitly states "a genuinely ill, injured, retired or deceased owner gets `OWNER_CAPABILITY_BLOCKED`", so source and published docs agree; the mismatch is with the prompt's expected code (F2, Medium contract drift).

## Verdict

**Cash outcome correct; code contract differs from the prompt.** No silent success and no phantom cash. Fix by returning a single refusal code with a `reason`, or by publishing the current code in the audit expectation.
