# Path 2 - Ignored arguments

Claim under test: out-of-band values must appear in `ignoredArgs` with the
engine-derived term applied (`lat.md/tool-domains.md#Ignored argument policy`).

## Source evidence (source-verified)

- `signForwardContract` collects `ignoredArgs` (`marketing-contracts.ts:560`)
  and attaches it to the result data only when non-empty
  (`marketing-contracts.ts:707`).
- A clamped `min_price` floor pushes both spellings
  `floorPriceCentsPerUnit` and `floor` (`:590`); a clamped basis pushes
  `basisCentsPerUnit` and `basis` (`:597`).
- An invalid (non-positive / non-integer) floor returns `VALIDATION_ERROR`
  with `ignoredArgs: ['floorPriceCentsPerUnit', 'floor']` (`:576`).
- The tool handler `src/farmbench/tools/registry/markets.ts` reads
  `floorPriceCentsPerUnit ?? floor` and `basisCentsPerUnit ?? basis` and passes
  them truncated into the engine; it derives `unit` and
  `basePriceCentsPerUnit` from the catalog crop row (`markets.ts:589-590`)
  rather than from the caller, so a caller price never reaches pricing.
- `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` enforces the
  policy at dispatch: a declared argument must be honoured, echoed in
  `ignoredArgs`, or rejected with `unsupportedArgs`.

## Observed state changes

Result `data.ignoredArgs` lists the discarded keys; the contract stores the
band-clamped value. No state change from the ignored argument itself.

## Rejection codes

`VALIDATION_ERROR` for malformed values (with `ignoredArgs` in data), otherwise
`OK` with `ignoredArgs`.

## Score effect

None beyond the clamped contract terms.

## Verdict

PASS for floor/basis (source-verified). Note: `basePriceCentsPerUnit` on the
engine input is neither priced nor echoed - harmless at the tool boundary
because the handler supplies catalog truth, but see finding F1.
