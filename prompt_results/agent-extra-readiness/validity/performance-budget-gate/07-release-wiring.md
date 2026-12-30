# 07 — Release wiring

## Scope

Is any performance/calibration failure part of `validityReleaseReport` or
`scripts/release.ts#runReleaseWorkflow`?

## `validityReleaseReport` / `evaluatePublicationGate`

- `validityReleaseReport` (`src/farmbench/validity/gates.ts:702`) evaluates
  V1–V9/V13 and the conditional V10–V12. There is **no performance gate id** in
  `GATE_NAMES` (`:361`) or `STRICT_RELEASE_GATE_IDS`; `evaluateValidityGates`
  never imports or calls anything from `validity/performance.ts`.
- `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:198–207`)
  computes `allowed` from `report.publishable`, verifiers, evidence
  completeness, strict profile, catalog provenance, operator evidence integrity,
  rerun and baseline gates — no performance term.
- V8 calibration **is** in `validityReleaseReport`, so calibration band defects
  do block publication through the named V8 gate.

## `scripts/release.ts#RELEASE_COMMANDS`

Relevant ordered steps (`scripts/release.ts:120–185`):

1. `calibration-report` — `bun run calibration:report -- --report-only --evidence-out dist/calibration-evidence.json`.
   **Currently throws** (exit 1) because of the flag conflict (F-02).
2. `validity-gates` — `bun run validity:gates -- --collect --base ... --calibration-evidence ... --baseline committed ...`.
3. `validity-publish` — `bun run farmbench -- publish --evidence dist/validity-evidence.json --collect-harness ...`.
4. `nightly-gate`, `reference-check`, `golden`, `cli-help`, `smoke`.

`runReleaseWorkflow` stops on the first nonzero exit (`:296–301`) and, after all
steps, requires `validityCollection.publishable === true` (`:311–316`).

## Where performance does enter release

`scripts/validity-gates.ts#runCollection` (`:604`):

- runs `runPerformanceProfile()` and `performanceProfileGate(profile, { strict: true })`
  (`:691–697`),
- runs `runPerformanceSuite()` (`:699`),
- computes
  `publishable = report.publishable && verifiersSatisfied && performanceParity.pass && performance.pass`
  (`:708–712`),
- returns exit 1 when `publishable` is false.

Because `validity-gates --collect` is step 2 of `RELEASE_COMMANDS` and
`release.ts` stops on a nonzero exit, a performance breach **does block the
release workflow** — via a generic `blockedBy: "validity-gates"`, not a named
gate. On this machine `performance.pass` is already false because of the tick
budget, so the release would stop at this step even after the calibration step
is repaired.

## Where performance does *not* enter

- `farmbench publish` (`validity-publish`) calls `evaluatePublicationGate`, which
  does not read the collection artifact's performance fields. A direct
  `farmbench publish` run with otherwise-valid evidence would not see a
  performance breach (F-03).
- `--self-check` (which also reports budgets and profile) is not in
  `RELEASE_COMMANDS`; but `--collect` duplicates both checks.
- The separate realism bench gate `scripts/bench/check-budgets.ts` (p95 × 1.25)
  is not in `RELEASE_COMMANDS` either; it is only in the broader `bun run check`
  script. There are thus two independent p95 baseline systems in the repo.

## Status

- Evidence class: `source-verified` + `runtime-probed` (reward step exit and suite pass)
- Outcome: **performance gates `--collect` and therefore the release wrapper, but
  is not a named V1–V13 gate and is invisible to `farmbench publish`; the
  release workflow is currently broken before this step.**
