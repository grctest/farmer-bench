# Stage 7 - Profitability-floor probe

Probe: try an unprofitable reference year; confirm no floor rejects it, and that publication is a
script rather than a public tool.

## Probe A - unprofitable reference year

The committed artifact is exactly that probe: all three attempts are deeply unprofitable
(`−23,045,970 / −27,508,202 / −16,597,981` cents,
`docs/reference/scripted-year-baseline.json` lines 14-47), and the checker's only profitability
branches are:

```ts
if (attempt.profitable && attempt.profitCents < PUBLISHED_PROFITABILITY_FLOOR_CENTS) { problem }
if (!attempt.profitable && attempt.profitCents >= PUBLISHED_PROFITABILITY_FLOOR_CENTS) { problem }
```

(`scripts/check-reference-year.ts` lines 161-175). A negative-profit attempt with
`profitable: false` satisfies neither branch. There is no `profitCents < floor` rejection, so the
unprofitable year is accepted.

**Result: no floor rejects it** - the 1-cent floor only polices agreement between the flag and the
number. This matches the documented intent (`lat.md/validity-evidence.md#Baselines`) and the
prompt's lens.

## Probe B - is the floor itself reachable?

The branches above run on `attempt` from `computeReferenceAttempts`, i.e. freshly scored data
where `profitable = profitCents > 0` (`src/farmbench/engine/scoring.ts#scoreFarmRun` line 1354). For
integer cents the two conditions are mutually exclusive with the data: a recomputed attempt can
never be `profitable` with profit `< 1`, nor unprofitable with profit `>= 1`. The floor can only
fire on hand-tampered data, and the checker never feeds recorded data to it. The unit test
`tests/unit/consequence-economics-calibration.test.ts` (lines 95-102) re-implements the
bidirectional check over the *recorded* artifact - which is the check the docs attribute to the
script.

**Result: the floor is documented as a protection but is structurally dead in the script.**

## Probe C - publication is a script, not a public tool

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no tool named publish/reference/baseline;
  a search for `name: '(publish|reference|baseline)...'` across the registry returns nothing.
- Publication runs through the operator CLI: `farmbench publish` / `farmbench validity`
  (`lat.md/cli-and-operations.md#Command surface`) backed by
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`, and the dry-run release
  workflow `scripts/release.ts#runReleaseWorkflow`.
- `scripts/release.ts#RELEASE_COMMANDS` runs `reference-check` as an ordinary command step
  (line 184); its verdict is an exit code, not a field in the V-gate report.

**Result: confirmed.** An agent cannot publish or run the reference check from the tool surface;
only an operator can.

## What works

- No minimum-profit rejection exists: an unprofitable, honest reference year is accepted.
- The reference year's profitability is nonetheless pinned in prose
  (`lat.md/validity-evidence.md#Baselines`) and in
  `tests/unit/consequence-economics-calibration.test.ts` lines 90-102.

## What is missing

- Profitability never constrains a release decision. The only way it enters the release is drift
  equality (a tampered flag fails) and the always-red README prose assertion; V5 accepts any finite
  NAV with `viable: true` (`RYH-01`). A release can therefore carry an unprofitable reference year
  with no reference-year evidence beyond an operator assertion - which the docs say is intended for
  profitability, but not for the evidence.

## Findings opened in this stage

- `RYH-07` - floor checks unreachable on recomputed values (Medium).
- `RYH-01` - V5 assertion gate unrelated to the reference year (High).

## Fix sketch

Move the bidirectional flag check to the recorded attempts (or delete it and rely on numeric drift
equality), and rename the constant/comment so it no longer claims to require "a modest positive NAV
gain". Keep the no-floor policy; add a V5 verifier so the reference evidence, not profitability, is
what gates publication.
