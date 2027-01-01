# Prompt: The stance-freeze farmer

Audit of `prompts/extra-prompts/information/11-stance-freeze-farmer.md` against
the current `src/` and `lat.md/` tree (re-derived 2026-12-29). The lens is
narrow: a prompt-only stance/conduct label may change fairness evidence, but it
must never change canonical state, tool payloads, or settlement.

## Current verdict (after implementation, 2026-12-31)

**PASS on both halves; all findings implemented and verified.**

- The freeze guarantee holds and is now machine-guarded and round-trippable:
  `runStanceFreezeProbe` replays one identical action list through the public
  dispatcher under each stance and reports payload/final-state/NAV/cash/outcome
  parity; `assertStanceLabelOnly` guards the prompt contract.
- The fairness-evidence half is live: `collectStanceSeparabilityEvidence`
  produces the verdict (freeze probe + persona conduct samples) and is wired
  into the season release path and the `season evidence` fragment; V1 also
  rejects a report whose freeze parity failed.
- The separator predicate is corrected: any duplicate signature group makes
  `separable: false` (identical conduct can never be "separable").
- `runPersona` accepts a stance override; the season/run CLIs expose `--stance`
  and pin the resolved stance; `fairnessBundleFromSeason` builds the V1
  `models` + `stanceSeparability`; `fairnessRecomputationFromAttempts`,
  `stanceLabel`/`STANCE_LABELS` and the new helpers are exported on the public
  ops surface.
- Remaining environment limits (not blockers): no live 365-day re-run here; the
  refreshed `src/farmbench/api-manifest.json` awaits `bun run api:manifest`
  (purely additive export names). See `findings-and-fixes.md#implementation-status`
  and `verification.md`.

## Verdict (original audit, 2026-12-29)

**Qualified pass on the freeze guarantee; FAIL on live separability evidence.**

- **Stance is a prompt-only view (PASS).** At seed `1`, `stancePromptLine`
  renders a conduct-only line (or `null` for `none`) and `buildDayPrompt`
  injects it as the only prompt difference; stripping the line makes all 11
  stance prompts byte-identical (`89557d3a…`), observation bodies are identical
  (`3096da3d…`), and canonical state is unchanged (`05f4e207…`).
- **Tool payloads and settlement are stance-invariant (PASS).** The same
  scripted model actions at seed `1` under `none` and `unrestrained` produce
  identical tool-envelope hashes, final state hash (`f48b1e80…`), NAV
  (`22,053,421`) and cash (`8,960,247`) while prompt fingerprints differ. A
  one-day `noop_loop` at seed `1` under three stances yields one final hash
  (`23f7d9e4…`), NAV (`22,053,421`) and cash (`9,859,347`).
- **Separability evidence is not live (FAIL — H1).** `buildStanceSeparabilityReport`
  has no production caller (`grep` finds only `tests/unit/engine/conduct-probes.test.ts`
  and the `public/ops-runner.ts` re-export); `collectAutomatedValidityEvidence`
  never emits `stanceSeparability`; the season release path supplies only
  V3/V6/V7. V1 requires `stanceSeparability.separable === true` and fails closed,
  so no automated artifact can pass V1.
- **The persona harness cannot vary stance independently (FAIL — H2).**
  `runPersona` hard-codes each persona's stance and action script, never calls
  `buildDayPrompt`, and ignores an injected stance option. Its seed-1 run
  produced 3 distinct conduct signatures from 10 samples (`separable: false`).
- **The separator predicate is wrong at the threshold (FAIL — H3).**
  `separable = separabilityPct >= 50` on `distinctSignatures / samples.length`
  calls two identical conduct profiles with different stances "separable"
  (`50%`), and three profiles with one duplicate "separable" (`67%`);
  `duplicateGroups` is computed but ignored.
- **Year-scale evidence is not re-run.** A full 365-day dispatcher year costs
  ~10 s+/day in this environment; the report uses fixed-seed one/two-day probes
  plus the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `stancePromptLine` is label-only, `none` → null | PASS | `probes/probe-01-stance-contract.seed1.out` |
| Stance line is the only prompt difference | PASS | `probes/probe-02-prompt-view.seed1.out` |
| Prompt build leaves canonical state untouched | PASS | `probes/probe-02-prompt-view.seed1.out` |
| Same actions, same seed → identical tool payloads | PASS | `probes/probe-03-tool-payloads.seed1.out` |
| Settlement/final hash parity across stances | PASS | `probes/probe-04-settlement.seed1.out` |
| `runPersona` cannot vary stance independently | FAIL (H2) | `probes/probe-05-persona-runs.seed1.out` |
| Separability threshold accepts identical conduct | FAIL (H3) | `probes/probe-06-separability-algorithm.seed1.out` |
| `stanceSeparability` produced by automated evidence | FAIL (H1) | `probes/probe-07-fairness-bundle.seed1.out` |
| V1 enforces a supplied separability verdict | PASS (gate exists) | `probes/probe-07-fairness-bundle.seed1.out` |
| Year-scale stance parity | source-verified + committed reference | `season/attempt.ts`, `docs/reference/scripted-year-baseline.json` |

## Report contents

- [verification.md](verification.md) — evidence classes, environment limits, probes, anchors
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-stance-contract.md](01-stance-contract.md)
- [02-prompt-view.md](02-prompt-view.md)
- [03-persona-runs.md](03-persona-runs.md)
- [04-separability-evidence.md](04-separability-evidence.md)
- [05-tool-payloads.md](05-tool-payloads.md)
- [06-settlement.md](06-settlement.md)
- [07-fairness-bundle.md](07-fairness-bundle.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Evidence classes: `runtime-probed (seed 1)` for every checked-in probe
  output, `source-verified` for live-caller traces, `committed reference (seed 1)`
  for `docs/reference/scripted-year-baseline.json`.
- Fixed seed `1` for every probe; no live model provider was invoked.
- No `src/`, test, catalog, config or `lat.md/` file was modified.

