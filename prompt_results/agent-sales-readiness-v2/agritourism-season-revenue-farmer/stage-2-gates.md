# Stage 2 — Gates

Is an out-of-season event, or more than 20 heads without an encoded non-crop policy, refused?

**Result: works (with a weak policy predicate).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Out-of-season event refused | `OUT_OF_SEASON` in `hostAgritourism` | src/farmbench/engine/diversified-enterprises.ts:449-454 | source-verified |
| >20 heads requires an active non-crop policy | `nonCropCoverageForAgritourism` | src/farmbench/engine/programs.ts:1102-1122 | source-verified |
| Gate checks policy active (renewal/lapse/re-enroll) | `policyActive` in the same helper | src/farmbench/engine/programs.ts:1113-1121 | source-verified |
| Rejection names the enabling tool | `INSURANCE_REQUIRED` data | src/farmbench/engine/diversified-enterprises.ts:456-462 | source-verified |
| Per-event and per-day head/owner-hour caps enforced | `CAPACITY_EXCEEDED` | src/farmbench/engine/diversified-enterprises.ts:442-448, 480-496 | source-verified |

## Trace notes

Season, policy and capacity gates are all enforced in the engine (not caller-attested), and the insurance refusal names `enroll_non_crop_policy`. The weakness is the predicate: `nonCropCoverageForAgritourism` accepts **any** active non-crop policy on **any** asset, regardless of sum insured or whether it covers public liability. A minimal policy on a tractor therefore unlocks an arbitrarily large event. See F66-1.
