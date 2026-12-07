# Stage 1 — Policy integrity

Does the policy round-trip through encode and decode, and does status expose sum insured, coverage share and notice day?

**Result: partially functional.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Encode rejects bad ids/amounts and joins 8 colon parts | `encodeNonCropPolicy` | src/farmbench/engine/non-crop-insurance.ts:415-453 | source-verified |
| Decode requires exactly 8 parts and safe-integer fields | `decodeNonCropPolicy` | src/farmbench/engine/non-crop-insurance.ts:456-496 | source-verified |
| Find-by-id scans decoded applications | `findNonCropPolicy` | src/farmbench/engine/non-crop-insurance.ts:499-508 | source-verified |
| Asset class + rate derived from a real asset | `nonCropRateForAsset` | src/farmbench/engine/non-crop-insurance.ts:541-562 | source-verified |
| Status OK payload exposes payout, noticeMet, active, loss info | `get_non_crop_insurance` | src/farmbench/tools/registry/insurance.ts:988-1022 | source-verified |
| Status summary helper exposes sum insured, coinsurance share, penalty, renewal | `nonCropPolicyStatus` | src/farmbench/engine/non-crop-insurance.ts:845-883 | source-verified |
| `nonCropPolicyStatus` is not called by the status tool | handler reads the policy directly | src/farmbench/tools/registry/insurance.ts:912-1022 | source-verified |

## Trace notes

Encode/decode round-trip is sound and validated. The status tool does not surface the policy summary helper, so on a successful read it omits sum insured, coverage share (`coinsurancePct`), penalty factor, renewal/notice day and the coinsurance requirement; those appear only in the engine helper that nothing in the tool path calls (F68-4).
