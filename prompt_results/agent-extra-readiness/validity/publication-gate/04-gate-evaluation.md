# Stage 4 - Gate evaluation over all V1-V13 ids

Is every gate id exercised on a real path, or only a subset?

## What the docs promise

- `lat.md/validity.md#Publication gates` (line 9): ten gates always cover
  fairness, completion, archives, scoring, feasibility, exploits, dominance,
  calibration, security and coverage; V10-V12 are conditional.
- `lat.md/validity.md#Publication and validity` (line 77): `publishable` means
  every gate passed, and V10's floor is `MIN_RANKED_ATTEMPTS` = 5.
- `lat.md/validity.md#Nightly harness` (line 17): V11 fails closed on a blocked
  report, a failing baseline gate or zero samples, with 20,000 examples and 2
  driver samples as the release minimums.
- `lat.md/validity.md#Calibration and performance` (line 25): a band held open
  by `CALIBRATION_ACCEPTANCE_BLOCKERS` fails even when its metric claims a
  pass.

## What the code does

`src/farmbench/validity/gates.ts#evaluateValidityGates` (478-603) always emits
V1-V9 and V13, and appends V10 (576-586), V11 (587-589) and V12 (590-601) only
when their evidence exists (or, for V11/V13, when a verifier is present).

| Gate | Evidence check | Independent recompute | Exercised in release? |
| --- | --- | --- | --- |
| V1 | models agree, knobs non-null, commitment present (713-835) | seed commitment, rules, scoring, fairness (partial, see PG-04/PG-10) | yes, but unsatisfiable without `--attempts` |
| V2 | outcome/exclusion policy (837-878) | none | hand-written evidence only |
| V3 | checksum, records, saved score (881-914) | archive verifier | yes when archives supplied; release supplies none |
| V4 | six golden booleans (916-930) | none | hand-written evidence only |
| V5 | ticks = 1460, finite NAV, viable (932-946) | none | hand-written evidence only |
| V6 | passed = total, zero score-breaking (949-972) | exploit verifier | yes, but counts mismatch (PG-06) |
| V7 | >= 4 strategies, >= 4 seeds, no obvious dominance (981-999) | dominance verifier | yes |
| V8 | every band exactly once, no blockers, in band or waived (1008-1069) | none | yes, always red (PG-05) |
| V9 | boundary clean, no secrets (1072-1095) | security verifier | yes |
| V10 | count >= 5 and recomputed count matches (625-642) | board count (tautological, PG-11) | yes via `--board`; release supplies none |
| V11 | not blocked, baselinePass, samples > 0 (644-668) | nightly verifier | **never**: no nightly section in release evidence |
| V12 | disclosure gate + optional profile parity (670-710) | profile parity only, optional | **never**: no disclosure section anywhere |
| V13 | static coverage and executed coverage match (1098-1129) | static + executed coverage | executed verifier null in collection (PG-02) |

## What works

- All ten mandatory ids are emitted on every call; a missing section becomes a
  failing `missing()` result, not a skipped gate
  (`#missing`, 1139-1142).
- V8 requires exactly one metric per `CALIBRATION_BANDS` id and rejects
  unknown and duplicated ids (1008-1021).
- V7 rejects the trivial 2x2 sweep (981-999).
- V13 derives static coverage from the live exploit and metamorphic suites
  (`src/farmbench/validity/evidence.ts#collectCoverageEvidence`, 223-235)
  instead of a hard-coded bit, and requires executed coverage to agree with it
  (1108-1122).
- V6 fails on any confirmed score-breaking bot (949-972).

## What is broken or missing for an AI agent

### PG-05 (High) - V8 can never pass while the acceptance-blocker registry is non-empty

`src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`
(312-331) registers three open blockers (`market-analyst-accuracy`,
`market-analyst-bias`, `waterlogging-onset`), and all three are real
`CALIBRATION_BANDS` (580, 1025, 1038). `#evaluateCalibration` builds
`openBlockers` and adds every supplied metric whose id is in it to `blocked`
(1023-1032) regardless of `withinBand` or `waived`; because V8 also requires
every band to be present (1015-1018), any complete metric set necessarily
includes the blocked bands and fails. `calibration:report --evidence-out`
emits all bands (`scripts/calibration-report.ts`, 1306-1314), so the release's
V8 section is guaranteed red.

- Chain: `scripts/release.ts#RELEASE_COMMANDS` -> `bun run calibration:report`
  -> `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` ->
  `src/farmbench/validity/gates.ts#evaluateCalibration`.
- Fix: either resolve/close the three blockers (needs operator data) or make
  the blocker registry able to block only when the metric is missing or
  out-of-band, with a dated, scoped waiver that the gate records - and stop
  presenting the release path as one that can pass while they are open.

### PG-06 (High) - Collection's V6 evidence includes the engine probes but its verifier does not, so V6 always mismatches

`scripts/validity-gates.ts#runCollection` (654-663) builds
`exploits = staticExploits + engineExploits` (18 exploit bots + 4 engine
probes = 22) and puts it in the evidence. The production verifier for V6 is
`collectExploitSuiteEvidence()` (`production-verifiers.ts`, 122, 150), which is
the 18 static bots plus the 5 advanced-systems checks = 23
(`src/farmbench/validity/exploits.ts#collectExploitSuiteEvidence`, 1153-1173;
`#ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS`, 957-963; `#EXPLOIT_BOT_IDS`, 148-167).
`#evaluateExploits` requires `recomputed.total === suite.total` and
`recomputed.passed === suite.passed` (`gates.ts`, 958-965), so V6 fails.

- Chain: `scripts/validity-gates.ts#runCollection` -> `#collectEngineExploitEvidence`
  (`src/farmbench/validity/engine-exploits.ts`, 45-179) and
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  -> `src/farmbench/validity/gates.ts#evaluateExploits`.
- Fix: make the evidence and verifier use the same probe set - either add the
  engine probes to `collectExploitSuiteEvidence` or keep them out of the V6
  evidence and let V13's `engineExploitsComplete` carry them (the docs already
  describe engine probes as V13 executed coverage).

### PG-11 (Medium) - V10's "independent" verifier is the same board value as the evidence

`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` reads the
board once (`rankedCountFromBoard`, 186-191), injects it as evidence
(`evidenceFromInput`: `input.rankedAttemptCount ?? rankedAttemptCount ?? 0`,
172-183) and as the verifier (`verifyRankedAttemptCount: () => rankedAttemptCount ?? null`,
87-90). When the evidence file does not carry its own count, the gate compares
the board value with itself. A one-line file
`{"entries":[{"runCount":5}]}` passes V10 with no runs behind it
(`#readRankedAttemptCount`, 194-209).

- Fix: verify the board file against persisted run result records (load the
  season records and count rankable runs per model), not against a number in
  the same JSON.

### PG-19 (Medium) - V11's `baselinePass` is not the operator baseline gate

`#evaluateNightly` (`gates.ts`, 644-668) treats `baselinePass` as a boolean. In
`src/farmbench/validity/evidence.ts#collectVerifiedNightlyEvidence` (277-292)
that boolean is computed from the nightly report's own counts and failures, not
from `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate`
(210-237) or `#evaluateRecomputedBaselineReleaseGate` (245-291). The operator
baseline gate is evaluated separately in `scripts/validity-gates.ts`
(406-408) and `--collect` (632-653), outside any V gate. `lat.md/validity.md`
line 17 says V11 fails on "a failing baseline gate", which is not what the code
checks.

- Fix: feed the recomputed baseline gate result into V11 evidence (or add it
  as its own gate), and correct the doc if the nightly count check is what was
  meant.

### PG-18 (Low) - `evaluateNightly` does not enforce the published nightly minimums

`#evaluateNightly` accepts `examples > 0` and `driverSamples > 0` (648-654),
not `>= NIGHTLY_EXAMPLE_COUNT` (20,000) and `>= NIGHTLY_DRIVER_SAMPLES` (2).
The production verifier does enforce them because
`src/farmbench/validity/nightly-harness.ts#runReleaseNightlyHarness` (359-382)
throws below the minimums, but a caller-injected `harness.nightly` or a hand
written evidence section can pass V11 with a smoke sample
(`#nightlyEvidenceFrom`, 384-411, sets `baselinePass` only from counts).

- Fix: compare against `NIGHTLY_EXAMPLE_COUNT`/`NIGHTLY_DRIVER_SAMPLES` inside
  the gate as well.
