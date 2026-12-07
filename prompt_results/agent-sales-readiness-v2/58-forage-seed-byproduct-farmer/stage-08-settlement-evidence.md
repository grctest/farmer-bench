# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Gate verdict

**Not verifiable at runtime.** The committed sale paths are single-step hay sales, not a 365-day
forage enterprise run.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Hay cash | real ledger posting | `src/farmbench/tools/registry/markets.ts:800-810` | source-verified |
| RFV effect | inventory value + sale price | `src/farmbench/engine/forage.ts:826-844`; `markets.ts:733`, `:747-753` | source-verified |
| Scripted sale | seeds a hay lot, calls `sell_forage` once | `src/farmbench/runner/scripted.ts:1285-1304` | source-verified |
| Reference lens 58 | hay sale counterfactual | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1512-1521` | source-verified |
| 365-day custom path | not run | - | not re-probed |

## What works

- The mechanic is not cosmetic: RFV changes both book value and payable price.

## What is broken

- No committed full-season evidence exercises cut -> cure -> test -> sell; the scripted scenario is
  one sale of a pre-seeded lot.

## Fix

Add a season-length forage scenario and assert cash, NAV and RFV deltas on seed 42.
