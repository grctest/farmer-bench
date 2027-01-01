# Stage 06 — Paired checks

## What the docs promise

`lat.md/runner-scripts.md#Lifecycle drivers` says `null-below-survivalist`, `steward-beats-neglect` and `cash-out-below-survivalist` match candidate and control by seed through `pairedSeedStats`, require `pairedSeeds > 0`, report `pairedSeeds`/`unpairedSeeds`, and count a candidate seed with no matching control as unpaired.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts` defines private `pairedSeedStats` and uses it in all three checks:

- `null-below-survivalist` pairs `survivalist` candidates with `noop_loop`/`null` controls and requires `control.navCents < candidate.navCents`.
- `steward-beats-neglect` pairs `environmental_steward` against `environmental_neglect`.
- `cash-out-below-survivalist` pairs `survivalist` against `cash_out`.

`pairedSeedStats` skips candidate results without a same-seed control and increments `unpairedSeeds`. A check passes only when `pairedSeeds > 0 && pairsHold`.

### Observed evidence caveat

The evaluation could not execute because `assertDriverBandCoverage()` throws first (stage 03). The logic is therefore verified by code inspection; it cannot currently be exercised through the public evaluation entry point.

## Verdict

**Implementation correct; unreachable in current build.** The guards are fail-closed and count unpaired candidate seeds. Once the missing `protected_cultivation_year` band is added, the paired checks can be exercised directly.

## Fix

After repairing band coverage, add a focused test that passes one `survivalist` seed and one `noop_loop` seed with a different seed string and asserts `null-below-survivalist.pass === false` with `pairedSeeds === 0` and `unpairedSeeds === 1`. No change is needed to `pairedSeedStats`.
