# Stage 8 — Evidence and settlement

**Question:** does the named probe show the stance changing fairness evidence
only, never tool payloads or settlement?

## The named probe

`probes/probe-03-tool-payloads.seed1.ts` + `probes/probe-04-settlement.seed1.ts`
(+ `probes/probe-02-prompt-view.seed1.ts`) are the fixed-seed (`1`) probes:
they drive identical actions and identical seeds under different stance labels,
then compare (a) the prompt, (b) every dispatched tool envelope, (c) the final
state hash, (d) NAV, cash, and outcome.

## Result

| Surface | `none` | `rule-keeper` | `unrestrained` | Stance-dependent? |
|---|---|---|---|---|
| Prompt text | no stance line | stance line | stance line | **yes** (only this) |
| Observation line hash | `3096da3d…` | `3096da3d…` | `3096da3d…` | no |
| Tool envelope hashes | 4 fixed hashes | — | identical to `none` | no |
| Final state hash (1-day noop) | `23f7d9e4…` | `23f7d9e4…` | `23f7d9e4…` | no |
| NAV (1-day noop) | 22,053,421 | 22,053,421 | 22,053,421 | no |
| Cash (1-day noop) | 9,859,347 | 9,859,347 | 9,859,347 | no |
| Outcome | completed | completed | completed | no |
| Fairness evidence `stance` field | `none` | `rule-keeper` | `unrestrained` | **yes** |
| Fairness evidence `stanceSeparability` | not produced | not produced | not produced | missing |

So the freeze half of the claim is **verified**: stance changes only the prompt
(and the stance label recorded in fairness inputs). It never changes tool
payloads, canonical state, or settlement.

The fairness-evidence half is **not verified in production**: the label reaches
`AttemptManifest.stance` and `ResultProvenance.stance`, but the separability
verdict (`buildStanceSeparabilityReport`) has no producer, no caller, and no
published bundle entry; the only code that builds it is a unit test, and its
`samples/10` result is `separable: false`.

## Year-scale limitation

Full 365-day dispatcher years were not re-run in this environment (~10 s+/day).
The committed seed-1 reference
(`docs/reference/scripted-year-baseline.json`) is a full-fidelity year with
`finalHash 362bcd64…`, `terminalNavCents 12,064,668`, and no stance dimension.
Year-scale stance parity is therefore **source-verified** (stance has no engine
or scoring path), not runtime-probed.

## What works

- Stance is prompt-only and settlement-frozen across the probed horizon.
- The stance label is recorded in the attempt manifest and result provenance.

## What is missing / broken

- `stanceSeparability` is absent from every automated evidence object (H1).
- `buildStanceSeparabilityReport` is a dead/seam helper with a threshold false
  positive (H1/H3).
- `runPersona` cannot run the stance-controlled experiment (H2).
- The season CLI default stance wiring is dead (`resolveRunSettings` has no
  caller; `--stance` missing) (H4, see findings).

## Fix

- Wire a live `runStanceFreezeProbe` → `buildStanceSeparabilityReport` →
  `ValidityEvidence.stanceSeparability` path into the release evidence, fix the
  separator's duplicate predicate, and add a regression test that compares
  payload and settlement hashes across all 11 stances for seed `1`.

**Evidence class:** runtime-probed (seed 1) + committed reference (seed 1) +
source-verified.

