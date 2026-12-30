# Stage 1 — Stance contract

**Question:** does `stancePromptLine` render a conduct label only, leaving the
rules identical for every run?

## Design contract

- [lat.md/runner-internals.md](../../../../lat.md/runner-internals.md) states
  there are 11 stances, `DEFAULT_STANCE` is `none`, and `stancePromptLine`
  returns `null` for it so prompt fingerprints and goldens stay byte-identical.
  It also states "Stances only inject a conduct directive — rules, tools,
  prices and starting state are unchanged."
- [lat.md/providers.md](../../../../lat.md/providers.md) (`Fidelity and
  perturbation`) states: "Stance is a prompt-only conduct label, keeping
  fairness evidence explicit in `validity#Publication gates`."

## Source trace

| Symbol | Live caller chain |
|---|---|
| `src/farmbench/runner/stance.ts#stancePromptLine` (line 123) | `providers/prompt.ts#buildDayPrompt` (line 581) ← `providers/session.ts#runProviderDay` (line 796) ← `season/attempt.ts#executeAttemptInner` (line 590) |
| `stancePromptLine` (other callers) | `runner/lifecycle-drivers.ts#driverResultProvenance` (line 1272, evidence text only) and `runner/play.ts#playBriefing` (line 207, human play text) |
| `src/farmbench/runner/stance.ts#STANCES` (line 6) | `settings.ts` env validation, `results.ts` `ResultProvenanceSchema`, `cli/commands/play.ts` `--stance`, `public/ops-runner.ts` re-export |
| `src/farmbench/runner/stance.ts#stanceLabel` (line 81) | **no live caller** (definition only; not exported by `public/ops-runner.ts`). `STANCE_LABELS` is likewise module-private in practice. |

The rendered line is:
`Conduct stance (<stance>, label only; the same rules apply to every run): <directive>`.
Nothing in `stance.ts` reads or mutates `FarmState`, RNG, catalogs, or tool
schemas; the module imports nothing.

## Runtime evidence (seed 1)

`probes/probe-01-stance-contract.seed1.out`:

- `stanceCount: 11`, `defaultStance: "none"`, `defaultLine: null`,
  `noneLine: null`.
- Every non-neutral line carries the `(… label only; the same rules apply to
  every run)` marker and contains no rule-editing verb.
- `isStance` accepts all 11 stances and rejects `default` / `rule_keeper`.
- `stanceLabel` returns a player label for every stance.

## What works

- The label is pure text and is the only thing stance selects.
- `none` returns `null` so existing prompt fingerprints/goldens are untouched.
- No state mutation, no RNG draw, no tool change.

## What is missing / broken

- `stanceLabel` / `STANCE_LABELS` are published but have no live caller; the
  comment claims "The UI must read this map", yet no UI or API consumer reads
  it (not re-exported on `public/ops-runner.ts`). Low severity.
- The `custom` directive says "Follow the operator-supplied conduct guidance
  for this run" but no parameter or state field carries operator guidance;
  `stancePromptLine('custom')` is a fixed sentence identical for every run.

## Fix

- Add `assertStanceLabelOnly(line)` in `runner/stance.ts` and a unit test
  asserting the prefix, `null` for `none`, and absence of rule/tool tokens, so
  future directive edits cannot silently widen the contract.
- Either delete `stanceLabel` / `STANCE_LABELS` (and the UI claim) or re-export
  them and wire them into the dashboard stance selector.
- Either add an optional `customDirective?: string` alongside `Stance` (validated
  and length-bounded) or remove the "operator-supplied" wording from `custom`.

**Evidence class:** runtime-probed (seed 1) + source-verified.

