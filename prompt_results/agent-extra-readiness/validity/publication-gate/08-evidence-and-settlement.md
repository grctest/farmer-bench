# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that publication is gated, or is the gate cosmetic?

## Gate is not cosmetic

- The publication decision is observable: `farmbench publish`/`farmbench validity` exit 1 with `allowed: false` and a `reason` naming the failing ids ([cli.ts:307](/workspace/farmer-bench/src/farmbench/cli.ts:307)).
- Downstream settlement is gated: `season/cli.ts` writes `validity.json` and refuses to call `writeLeaderboardStrict` when `release.publishable` is false ([season/cli.ts:384](/workspace/farmer-bench/src/farmbench/season/cli.ts:384)); `scripts/release.ts` refuses to write `dist/release.json` ([release.ts:471](/workspace/farmer-bench/scripts/release.ts:471)).
- `evaluatePublicationGate` also ANDs `productionVerifiersSatisfied` and `validityEvidenceComplete`, so a self-reported pass cannot bypass a null verifier ([publish-gate.ts:198](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:198)).

## Fixed-seed 365-day evidence

- The committed reference artifact [docs/reference/scripted-year-baseline.json](/workspace/farmer-bench/docs/reference/scripted-year-baseline.json) is a fixed-seed 365-day run (four phases × 365 days = 1460 ticks). Seed 1: opening `35,110,638`, terminal `12,064,668`, profit `-23,045,970` cents, harvested lots `0`, final hash `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- `scripts/check-reference-year.ts` recomputes the artifact and compares its hashes; V5 `evaluateReference` consumes the same committed artifact through `verifyReference` ([gates.ts:1049](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1049)).
- Live attempt to reproduce a seed-1 365-day year inside this audit did not finish: `farmbench run --seed 1 --driver scripted_farm_year` was terminated by the 240 s wall-clock budget on both `dispatcher` and `direct` paths, and a coarse-grid (`cellM: 10`) run was still running after ~35 minutes. The evidence class for a live 365-day reproduction is therefore "timed out", not "passed".

## Live seed-1 dispatcher evidence (bounded)

To confirm the public tool surface and clock are real at seed 1:

```json
{
  "seed": "1",
  "stateMutation": {
    "start": {"ticks": 0, "day": 1},
    "end": {"ticks": 4, "day": 2},
    "advances": 3,
    "codes": ["OK", "OK", "OK", "PHASE_NOT_ALLOWED"]
  },
  "runNavCents": {"navCents": 22053421, "navBasis": "holding"}
}
```

Three `end_phase` calls through the dispatcher advanced a full four-phase day; the state and NAV are real. This shows the loop the gates grade is executable; it does not show a full profitable or publishable year.

## Assessment

The gate is real and fail-closed, but in the current tree it cannot be driven to an approved publication:

- V8 is permanently red (three open blockers).
- The release pipeline fails before the validity step (`calibration-report` flag conflict).
- The `validity-gates --collect` verdict can never be publishable (no V10 verifier).
- `farmbench season` cannot pass V1/V11/V13 (no attempts/harness wiring).

## Fixes

- Fix the release step flags and wire V10 so the gate's green path is reachable.
- Provide a fast, bounded seed-1 evidence path (e.g. reuse committed reference artifact / smaller smoke horizon) so an agent can exercise publication gating without a multi-minute 365-day run.

## Status

- Evidence class: `source-verified` + `runtime-probed` (bounded seed-1 dispatcher; full year timed out)
- Outcome: gate is live and gating, but no publishable path exists today

