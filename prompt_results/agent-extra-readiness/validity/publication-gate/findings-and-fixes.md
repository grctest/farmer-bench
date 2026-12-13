# Findings and fixes - publication gate

All findings are **source-verified** (static trace with live-caller chains). No runtime probe was run, so no finding claims runtime behaviour.

Summary: 0 Critical, 3 High, 5 Medium, 5 Low.

## High

### PG-01 - V6 always fails on the release collection path (engine probes added to evidence, verifier recomputes only the static suite)

- **Where:** `scripts/validity-gates.ts#runCollection` (`:637-645` builds `exploits = staticExploits + engineExploits`; `:647-661` passes it into `collectAutomatedValidityEvidence`) -> `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:92` `exploits = collectExploitSuiteEvidence()`, `:110` `verifyExploits: () => exploits`) -> `src/farmbench/validity/gates.ts#evaluateExploits` (`:857-882`, requires `recomputed.total === suite.total`).
- **Why:** `collectEngineExploitEvidence` returns four engine probes (`src/farmbench/validity/engine-exploits.ts:48,179`), so the V6 evidence total is `static + 4`. The verifier recomputes only the static suite, so `verified` is false and V6 fails. `productionVerifiersSatisfied` repeats the equality check (`production-verifiers.ts:199-214`). The `validity-gates` release step therefore always exits 1.
- **Fix:** either include `collectEngineExploitEvidence()` in the production verifier (make the verifier async-aware), or keep engine probes in a separate additive evidence field instead of adding them to the V6 totals.
- **Positive regression scenario:** a unit test builds the `--collect` evidence, runs `validityReleaseReport` with production verifiers, and expects V6 to pass when every probe holds.
- **Negative regression scenario:** force one engine probe to `marginHeld:false`; V6 must fail.

### PG-02 - V1 can never bind the rules hash on the release collection path

- **Where:** `scripts/validity-gates.ts#normalizeEvidenceBase` (`:473-476` maps only `committedSeedSetHash` and `models` from `v1`) -> `scripts/validity-gates.ts#productionInputFromArgs` (`:494-515`, never sets `rulesHash`) -> `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:78-81,106`, `recomputeCommittedRulesHash` returns null) -> `src/farmbench/validity/gates.ts#evaluateFairness` (`:710-716`, `rulesBound` requires a non-null recomputed rules hash equal to `committedRulesHash`).
- **Why:** the release workflow runs `validity:gates --collect --base ... --calibration-evidence ... --baseline committed` (`scripts/release.ts:140-157`) with no `--rules-hash`. The base normalizer also discards `committedRulesHash`, unlike `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (`:297-308`). V1 is mandatory (`gates.ts:287-298`), so the release validity step cannot pass.
- **Fix:** preserve `committedRulesHash`/`committedScoringHash` in `normalizeEvidenceBase` and pass an operator rules hash (or derive it from the sealed season manifest) into `productionInputFromArgs`.
- **Positive regression scenario:** a base file with `v1.committedRulesHash` equal to the manifest rules hash passes V1 under `--collect`.
- **Negative regression scenario:** a tampered rules hash fails V1.

### PG-03 - V3 archive verifier is unsatisfiable in the release workflow

- **Where:** `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:75-77,100-105`, `verifyArchive` only knows `archiveDirectories`) -> `src/farmbench/validity/gates.ts#evaluateArchives` (`:789-822`, undefined/null verifier fails every archive) <- `scripts/release.ts#RELEASE_COMMANDS` (`:140-157`, no `--archive-dir`).
- **Why:** archive directories reach the verifier only via repeated `--archive-dir <runId>=<dir>` (`src/farmbench/validity/publish-gate.ts:194-202`; `scripts/validity-gates.ts:494-510`). The release command passes none, so V3 (mandatory) always fails even when the evidence lists valid archives.
- **Fix:** add an `--archive-dir` mapping to the release validity step, or derive verifier directories from the `--archive` entries used to collect V3 evidence.
- **Positive regression scenario:** a verified archive directory passes V3 under the release command shape.
- **Negative regression scenario:** a missing directory keeps V3 failing.

## Medium

### PG-04 - V8 passes on a partial metric list; acceptance blockers are advisory only

- **Where:** `src/farmbench/validity/gates.ts#evaluateCalibration` (`:906-927`) <- `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (`:521-562`) <- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:95,118-121`, blockers surfaced but never consulted in `allowed`) -> `src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS` (`:314-331`, three deliberately red bands).
- **Why:** any non-empty metrics array whose entries are in band or waived passes V8. The three open blockers (`market-analyst-accuracy`, `market-analyst-bias`, `waterlogging-onset`) can be omitted from the evidence without affecting V8 or `allowed`.
- **Fix:** reconcile supplied metrics against `CALIBRATION_ACCEPTANCE_BLOCKERS` inside V8 (or before `allowed`) and fail when a registered blocker is unobserved.
- **Positive regression scenario:** evidence omitting `waterlogging-onset` fails V8.
- **Negative regression scenario:** evidence including all bands passes.

### PG-05 - Strict publication profile has no live caller

- **Where:** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:47-51` profile parameter, `:72-75` strict check) <- `src/farmbench/cli.ts:276-279` (two-argument call). `src/farmbench/validity/gates.ts#isStrictReleaseProfile` (`:318-322`) is referenced only by `publish-gate.ts` and the public barrel.
- **Why:** no caller passes `'strict'`, so V10-V12 are never required together on a real path; grep of the repository finds no `--strict` flag, script or test invocation.
- **Fix:** add `--strict` to `runCli` and thread the profile through, or delete the dead profile parameter and its docs.
- **Positive regression scenario:** `farmbench validity --strict` refuses evidence missing V11/V12.
- **Negative regression scenario:** default profile still publishes with V11/V12 absent.

### PG-06 - `publish` never emits an artifact, even when allowed

- **Where:** `src/farmbench/cli.ts:287-299` (hardcodes `emitted: false` and the dry-run note).
- **Why:** an agent that receives `allowed: true` has no published artifact, leaderboard row or file. `lat.md/cli-and-operations.md:15` documents this as a dry run, so it is a known limitation rather than a surprise, but it means publication has no settlement effect.
- **Fix:** implement a real publication sink, or rename the command to `publish-check` and state in help that publication is decision-only.
- **Positive regression scenario:** an allowed decision writes exactly one leaderboard/season entry.
- **Negative regression scenario:** a refused decision writes nothing.

### PG-07 - V6 and V11 pass without any verifier

- **Where:** `src/farmbench/validity/gates.ts#evaluateExploits` (`:875`), `#evaluateNightly` (`:602`), default `verifiers = {}` (`:439-442`).
- **Why:** with no verifier the expressions short-circuit to true, so self-attested V6/V11 evidence passes; V1/V3/V9/V13 do not have this behaviour.
- **Fix:** require a verifier for V6/V11 (V9 shape) or remove the default verifiers argument.
- **Positive regression scenario:** `validityReleaseReport(cleanEvidence, {})` fails V6 and V11.
- **Negative regression scenario:** production verifiers pass both.

### PG-08 - V5 `viable` and NAV are caller claims

- **Where:** `src/farmbench/validity/gates.ts#evaluateReference` (`:841-854`) <- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (`:134-136` maps `referencePolicy` straight through).
- **Why:** ticks are checked against the clock contract, but `viable: true` and a finite NAV are accepted from the evidence author; no reference run is recomputed. V5 is mandatory.
- **Fix:** recompute the reference policy (ticks, NAV, feasibility) in a verifier rather than trusting the evidence row.
- **Positive regression scenario:** an infeasible reference run fails V5 despite `viable: true`.
- **Negative regression scenario:** a real feasible reference year passes.

## Low

### PG-09 - V12 profile-parity verifier is never supplied in production

- **Where:** `src/farmbench/validity/gates.ts#ValidityVerifiers` (`:107,124`) <- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:98-113`, no `verifyProfileParity`).
- **Why:** a `disclosure.profile` section always fails V12 with "verifier missing" (`gates.ts:634-645`); without it, parity is never checked.
- **Fix:** wire a real baseline-vs-renamed canonical hash verifier, or reject `disclosure.profile` in production evidence.
- **Positive regression scenario:** a renamed-profile mismatch fails V12.
- **Negative regression scenario:** identical canonical hashes pass.

### PG-10 - `GATE_NAMES` is private although docs call it authoritative

- **Where:** `src/farmbench/validity/gates.ts:270` (`const GATE_NAMES`) vs `lat.md/validity.md:9` and the public barrel `src/farmbench/public/ops-validity.ts` (no export).
- **Why:** external consumers can import `ValidityGateId` but not the id-to-name map.
- **Fix:** export `GATE_NAMES` (or a catalog accessor) and add it to `ops-validity.ts`.
- **Positive regression scenario:** `import { GATE_NAMES } from '.../ops-validity'` type-checks.
- **Negative regression scenario:** no new runtime dependency on private internals.

### PG-11 - `--board` is effectively mandatory but documented as optional

- **Where:** `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (`:149-161`, injects `v10.rankedAttemptCount: 0` when absent) <- `src/farmbench/cli.ts:45-46` (board shown as optional).
- **Why:** V10 fails at 0 attempts, so publication always fails without a board; an agent following the help text hits an unexplained V10 failure.
- **Fix:** require `--board` explicitly in the CLI parser, or default V10 to absent when no board is supplied and document the conditional gate.
- **Positive regression scenario:** no board refuses with a V10-specific message.
- **Negative regression scenario:** a five-run board passes V10.

### PG-12 - Every `farmbench validity` invocation runs the full nightly harness

- **Where:** `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:93-96` `collectVerifiedNightlyEvidence`) -> `src/farmbench/validity/nightly-harness.ts#runReleaseNightlyHarness` (`:359-382`, defaults `NIGHTLY_EXAMPLE_COUNT = 20_000`, `:66`) plus executed coverage (`production-verifiers.ts:91-93`).
- **Why:** even a malformed or tiny evidence file pays the 20k-example harness and full executed exploit/metamorphic coverage before the report is computed; this is expensive for an agent loop.
- **Fix:** evaluate the cheap gates first and only run the nightly verifier when V11 evidence exists (or behind an opt-in flag).
- **Positive regression scenario:** a V11-free evidence file does not execute the nightly harness.
- **Negative regression scenario:** V11 evidence still triggers it.

### PG-13 - Inconsistent refusal exit codes and undocumented accepted flags

- **Where:** `src/farmbench/cli.ts:285` (validity exits 1, publish exits 2) and `src/farmbench/validity/publish-gate.ts:206-218,252-263` (`--secret`, `--public-payload`, `--season-seed-salt` accepted) vs `src/farmbench/cli.ts:45-46` (not documented).
- **Why:** an agent scripting the CLI must special-case the command name to interpret a refusal, and cannot discover the security-scan flags from help.
- **Fix:** use one refusal exit code (or document the difference), and list the accepted flags in `HELP`.
- **Positive regression scenario:** both commands return the documented code.
- **Negative regression scenario:** success still returns 0.
