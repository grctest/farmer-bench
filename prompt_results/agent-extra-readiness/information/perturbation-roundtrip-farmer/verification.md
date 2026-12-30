# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Evidence classes

- **Runtime-probed** — fixed-seed `--seed 1` probes executed from this
  workspace:
  - `probes/probe-01-roundtrip-provider-day.seed1.ts` — full provider-day
    round trip for `baseline` vs `renamed`.
  - `probes/probe-02-tool-list-reversibility.seed1.ts` — 520-tool
    reversibility, prompt purity and translation exactness.
  - `probes/probe-03-prompt-surface.seed1.ts` — renamed prompt surface and
    truncation-marker inspection.
  - `probes/probe-04-profile-parity-gate.seed1.ts` — V12 profile-parity gate
    behavior with missing/valid/mismatched verifiers.
- **Source-verified** — live caller chains and symbol paths for
  `applyPromptPerturbation`, `perturbedToolList`, `translatePerturbedCall`,
  `ValidityVerifiers`, `runProviderDay`, `runRunCommand`,
  `createProductionVerifiers`, `memoizeVerifiers`, `buildDayPrompt`,
  `renderCoreToolSignatures`, `providerToolsForSession`, `invokeTool` and
  `invokeToolCore`.
- **Reference-artifact-verified** — `docs/reference/scripted-year-baseline.json`
  is a committed baseline seed-1 scripted year; it has no renamed counterpart.

## Environment limitation (year-scale)

A live 365-day dispatcher year is impractical in this environment: each
simulated day costs roughly 10–20 seconds, and an attempted `run --seed 1
--perturbation baseline` noop year did not complete after 150 seconds. Per the
task note, the audit uses shorter fixed-seed `--seed 1` probes plus the
committed seed-1 reference artifact for year-scale context. The committed
artifact is baseline-only and therefore cannot establish cross-profile parity;
it is cited only as the available year-scale reference:

- seed 1: `finalHash 362bcd64b3167235…`, `terminalNavCents 12,064,668`,
  `harvestedCropLots 0`.

No live model provider was invoked (no operator authorization).

## Probe results summary

| Probe | Key result |
|---|---|
| `probe-01-roundtrip-provider-day.seed1.out` | baseline and renamed both `completed`; final state hash `289a9b45862a7895…`; NAV `22,051,821`; cash `9,859,266`; work-order count `1`; all read-tool hashes equal; `containsV2: false`; `toolCallTranslations: []` (M1) |
| `probe-02-tool-list-reversibility.seed1.out` | 520 tools, `nonReversible: []`, `collisions: []`, `suffixInCanonical: []`; `buildDayPromptStateUnchanged: true`; translation exact with nested args and `callId`; `canonicalMentions` shows canonical names visible in renamed prompt |
| `probe-03-prompt-surface.seed1.out` | `corruptedMoreMarker: true` (`store_grain (+320 more in native schemas)_v2`); `plant_field_canonical_in_core: true`; `plant_field_renamed_in_core: false` |
| `probe-04-profile-parity-gate.seed1.out` | missing verifier → `profileParity=verifier missing`; supplied verifier receives `[null, null]`; mismatch hashes with equality checker → `pass: true` |

## Source symbol anchors

| Anchor | File / line | Live caller(s) |
|---|---|---|
| `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` | 222–258 | `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 693), `play.ts` (line 318) |
| `src/farmbench/runner/perturbation.ts#perturbedToolList` | 141–147 | `applyPromptPerturbation`; `playToolNames` (line 132) |
| `src/farmbench/runner/perturbation.ts#translatePerturbedCall` | 178–199 | `runProviderDay` (session.ts line 1127); `submitPlayCalls` (play.ts line 223) |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | 511–… | `runProviderDay` (session.ts line 792); `playBriefing` (play.ts line 318) |
| `src/farmbench/providers/prompt.ts#renderCoreToolSignatures` | 1002–1043 | `buildDayPrompt` (line 671) |
| `src/farmbench/providers/prompt.ts#providerToolsForSession` | 1118–1137 | `runProviderDay` (session.ts line 772) |
| `src/farmbench/providers/session.ts#runProviderDay` | 726–… | `executeAttempt` (attempt.ts line 590) → `orchestrateSeason` → season/`run --driver ai` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | 961 | `invokeBatch` (session.ts) and `play` |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | 1124 | `invokeTool` (dispatcher.ts) |
| `src/farmbench/validity/gates.ts#ValidityVerifiers` | 145–160 | `evaluateValidityGates` (line 568) |
| `src/farmbench/validity/gates.ts#evaluateDisclosure` | 771–809 | `evaluateValidityGates` (line 683) |
| `src/farmbench/validity/gates.ts#memoizeVerifiers` | 545–562 | `evaluateValidityGates` |
| `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` | 120–260 | release/season publication |
| `src/farmbench/cli/commands/run.ts#runRunCommand` | 179–380 | `src/farmbench/cli.ts` |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Fidelity and perturbation` | yes (lines 59–65) |
| `lat.md/validity.md#Independent verifiers` | yes (line 71) |
| `lat.md/runner-internals.md#Session snapshots and perturbation` | yes (lines 39–45) |
| `lat.md/validity.md#Publication and validity` | yes (line 79) |

## Report-directory hygiene

The prior placeholder report files in this directory were overwritten with the
complete report. No `prior/` directory existed here. New fixed-seed probe
scripts and outputs were written under `probes/`; `src/`, `tests/`, catalogs,
config and `lat.md/` were not modified.
