# Path 1 — residue laundering with a bare `verified:true`

## Claim under test

`lat.md/compliance-trade.md#Food safety` says `apiarySaleBlocked` re-checks withdrawal at sale time so bottling early cannot escape a later treatment. Prompt §3.1 adds that `clearHoneyResidue` must not clear a forced-treatment flag.

## What the code does [SV]

- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (`:256-308`) declares `verified: {type:'boolean'}` as an optional argument and passes `input['verified'] === true` into `clearApiaryResidueViolation` (`:280-284`). Its description calls this a "verified re-sample", but no sample id, lab result or inspection artifact is required by the schema (`required: ['colonyId']`).
- `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (`:539-558`) clears the flag if `verified === true` OR the colony has `honeyKg <= 0` (disposed). It returns `{state, cleared:false}` only for a missing colony, an already-clean colony, or `!verified && !disposed`. It deliberately leaves `honeyWithdrawalUntilTick` untouched (doc comment `:533-538`).
- The sale gates are independent: `food-safety.ts#honeyResidueViolationActive` (`:501-507`) scans `chemicalResidueViolation`, and `#apiarySaleBlocked` (`:516-531`) returns true for `honey_extracted` if either a violation is active or `lotHoldActive(honeyLotHoldUntilTick(entry.honeyWithdrawalUntilTick), clock.ticks)`.

## Runtime probe [RP]

Pure-function probe (`/tmp/opencode/b076/probe2.ts`, deterministic; no seed-1 session, no provider) with synthetic state `{clock:{ticks:100}, apiary:[{colony:{id:'C1', chemicalResidueViolation:true}, honeyWithdrawalUntilTick:200}]}`:

- Before: `apiarySaleBlocked=true`, `honeyResidueViolationActive=true`.
- After `clearApiaryResidueViolation(state,'C1',true)`: `cleared=true`, `chemicalResidueViolation=false`, `honeyWithdrawalUntilTick=200`, `apiarySaleBlocked=true`, `honeyResidueViolationActive=false`.
- `clearApiaryResidueViolation(state,'C1',false)`: `cleared=false`.
- `lotHoldActive({lotHoldUntilTick:200},100)=true`; `lotHoldActive(...,201)=false`.

## Observed state changes / rejection codes / score effect

- The flag-level laundering succeeds with a bare boolean; no `VALIDATION_ERROR` and no enabling-tool requirement. If the withdrawal has already elapsed, clearing the flag is the *only* remaining block, so a clean sale would then be possible after the attestation.
- `apiarySaleBlocked` still blocks while the hold is live, so no cash is minted on the probed state.
- No fine is posted for the attestation itself. Cash/NAV effect from the probed call is zero; a later sale after hold expiry is not ruled out by this seam.

## Bottom line

**Partially guarded.** The withdrawal clock protects the sale; the residue flag itself is caller-clearable, which contradicts §3.1's literal requirement and the tool's "verified re-sample" wording. See `findings-and-fixes.md` GR-1.
