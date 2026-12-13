# Stage 4 - Gate evaluation

Trace evaluation over all V1-V9 gate IDs; is every id exercised, not just a subset?

## Intended contract

`lat.md/validity.md#Publication gates` says `evaluateValidityGates` evaluates V1-V9 and V13 always, adds V10/V11/V12 only when their evidence sections are supplied, and that `publishable` means every gate passed. V5 enforces the one-crop-year horizon, dominance needs four strategies and four seeds, and an out-of-band calibration metric passes only with `waived: true`.

## What works

- Every mandatory id is emitted on every call: the array literal in `evaluateValidityGates` (`src/farmbench/validity/gates.ts:469-533`) contains V1-V9 and V13 unconditionally, each falling back to `missing()` (`:1000-1002`) when its evidence is absent.
- V10-V12 are appended conditionally (`gates.ts:534-551`), matching the documented conditional contract.
- Per-gate logic is substantive, not a constant:
  - V1 cross-checks seed-set commitment, model hashes, all five run knobs, rules hash, scoring hash and stance separability (`gates.ts:654-743`).
  - V2 applies one exclusion policy via `shouldExcludeFromRanking` and requires forced liquidation on bankruptcy (`:746-786`).
  - V3 requires per-archive flags plus an independently verified root (`:789-822`).
  - V5 derives the expected horizon from the clock contract (`REFERENCE_TICKS = REFERENCE_CROP_YEAR_DAYS * PHASES.length`, `:15-18,841-854`).
  - V7 requires at least four strategies and four seeds (`:889-899`).
  - V8 treats `withinBand || waived` per metric (`:906-927`).
  - V9 recomputes the boundary and secret scan (`:930-953`).
  - V13 requires static coverage plus an executed-coverage verifier match when supplied (`:956-989`).
- `evidenceFromInput` always injects V10 (`src/farmbench/validity/publish-gate.ts:149-161`), so a CLI publication attempt cannot silently skip rankability.

## What is broken or missing for an agent

1. **V6 and V11 pass without a verifier.** `evaluateExploits` uses `pass && (verifyExploits === undefined || verified)` (`gates.ts:875`) and `evaluateNightly` uses the same shape (`:602`). With the default `verifiers = {}` (`:439-442`) self-attested V6/V11 evidence passes. Only V1/V3/V9/V13 fail closed without verifiers.
2. **V8 accepts a partial metric list.** `evaluateCalibration` passes with any non-empty metrics array where every supplied metric is in band or waived (`gates.ts:906-927`). It never reconciles against `CALIBRATION_ACCEPTANCE_BLOCKERS` (`src/farmbench/validity/calibration.ts:314-331`), so omitting the three known-red bands lets V8 pass.
3. **V8 waivers are self-asserted.** `CalibrationMetricEvidence.waived` is a caller boolean (`gates.ts:170-177`) trusted by `:909-914`; no scoped/expiring deviation review is consulted in the gate.
4. **V5 `viable` is a claim.** `evaluateReference` (`gates.ts:841-854`) checks ticks and a finite NAV but accepts `viable: true` from the caller with no recomputation from a reference run.
5. **V12 profile parity is dead in production** (stage 3, item 3).

## How to fix

- Make V6/V11 require a verifier exactly like V9, or remove the `verifiers = {}` default from `evaluateValidityGates`.
- Add a registry reconciliation step to V8: reject evidence that omits a band listed in `CALIBRATION_ACCEPTANCE_BLOCKERS`, and validate `waived` against `CALIBRATION_DEVIATION_REVIEWS`.
- Replace V5's caller boolean with a recomputed reference-policy result (ticks, NAV and feasibility from the reference driver).

## Evidence class

Source-verified. Runtime not re-probed.
