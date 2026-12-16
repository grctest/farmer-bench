# Stage 1 - Policy integrity

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` (411), `#decodeNonCropPolicy` (452), `src/farmbench/tools/registry/insurance.ts` policy status path.

## What works

A policy is encoded into one delimited application string and decoded back into a typed record (policy id, sum insured, carried cents, rate, deductible, renewal day). `decodeNonCropPolicy` returns `null` for a malformed entry instead of throwing or returning a default policy, and every consumer (`nonCropCoverageForAgritourism`, premium settlement, claim tools) filters nulls. The status read exposes sum insured, carried/required value, coverage share and notice day.

## What is broken

The policy is persisted as an encoded string inside the shared `programsState.applications` list rather than a typed state seam, so any other writer that appends a colon-delimited marker shares the same namespace and a future field addition risks a silent decode-null (policy disappears).

## Fix

Persist non-crop policies as a typed collection (or version the codec with an explicit prefix check) and add an invariant that every non-crop application decodes.
